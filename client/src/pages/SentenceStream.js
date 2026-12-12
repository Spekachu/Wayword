import React, { useState, useContext, useMemo, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AppContext } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import {
  THEMES,
  ensureLanguagesLoaded,
  getAllWordsForStream,
  getEffectiveTarget,
  getWordById,
} from '../api/fetchWords';
import {
  BLUEPRINTS,
  CEFR_ORDER,
  getBlueprintsForLevel,
  getBlueprintSteps,
  assembleSentence,
  reconcileDependentPicks,
  inflectNoun,
  searchStepWords,
} from '../utils/sentenceStreamEngine';
import {
  localizeBlueprintGrammarNote,
  localizeGrammarTag,
  localizeStreamGloss,
  STEP_LABEL_KEY_MAP,
} from '../utils/streamI18n';
import { speakText } from '../utils/speech';
import { isWordMarked, isWordDueForReview } from '../utils/srs';
import DoodleSvg, { hasDoodleContent } from '../components/DoodleSvg';
import DraftIcon from '../components/DraftIcon';
import ContentWindow from '../components/ContentWindow';
import { ActiveStepWind } from '../components/draft/DraftWindOverlays';
import StreamHeroRiver, { HERO_SENTENCES } from '../components/draft/StreamHeroRiver';
import StreamWordPill, { hasColor } from '../components/draft/StreamWordPill';
import AdaptiveFlowRow from '../components/draft/AdaptiveFlowRow';
import NotebookSheet from '../components/draft/NotebookSheet';
import {
  FaShuffle,
  FaPause,
  FaPlay,
  FaArrowRight,
  FaSliders,
  FaEye,
  FaEyeSlash,
  FaStar,
  FaXmark,
  FaMagnifyingGlass,
  FaArrowsRotate,
  FaPlus,
  FaPen,
} from 'react-icons/fa6';

const ARTICLE_TOGGLE_LABELS = {
  en: { definite: 'the', indefinite: 'a' },
  de: { definite: 'der', indefinite: 'ein' },
  fr: { definite: 'le', indefinite: 'un' },
  es: { definite: 'el', indefinite: 'un' },
  it: { definite: 'il', indefinite: 'un' },
  pt: { definite: 'o', indefinite: 'um' },
};

const LEVEL_GROUPS = [
  { id: 'a1', key: 'stream.levelGroups.a1', fallback: 'A1 · Foundations' },
  { id: 'a2', key: 'stream.levelGroups.a2', fallback: 'A2 · Everyday' },
  { id: 'b1', key: 'stream.levelGroups.b1', fallback: 'B1 · Connected' },
  { id: 'b2', key: 'stream.levelGroups.b2', fallback: 'B2+ · Nuance' },
];

/** Split an array into N roughly even rows for multi-row river display */
function splitIntoRows(items, rowCount) {
  const rows = Array.from({ length: rowCount }, () => []);
  items.forEach((item, idx) => {
    rows[idx % rowCount].push(item);
  });
  return rows.filter((r) => r.length > 0);
}

const SentenceStream = () => {
  const { t, i18n } = useTranslation();
  const {
    userLanguage,
    userLearningLanguage,
    activeContent,
    setActiveContent,
    setSelectedWord,
    setSelectedSticker,
    setSelectedSticker2,
    setSelectedHighlight,
    setShowEmojiPicker,
    setShowHighlightPicker,
    setInteractionMode,
  } = useContext(AppContext);
  const { userWordAssociations } = useAuth();
  const uiLang = i18n.language || userLanguage || 'en';

  const effectiveTarget = getEffectiveTarget(userLanguage, userLearningLanguage);

  // Practice-only state (intentionally zero localStorage writes)
  const [streamLevel, setStreamLevel] = useState('all');
  const [blueprintMode, setBlueprintMode] = useState('free_wind'); // 'auto' | blueprint.id
  const [activeBlueprintId, setActiveBlueprintId] = useState('free_wind');
  const [selectedThemes, setSelectedThemes] = useState([]);
  const [showThemeDrawer, setShowThemeDrawer] = useState(false);
  const [showMobileOptions, setShowMobileOptions] = useState(false);
  const [preferSaved, setPreferSaved] = useState(true);
  const [showGlosses, setShowGlosses] = useState(true);
  const [pausedLanes, setPausedLanes] = useState({});

  const [picks, setPicks] = useState({});
  const [extensions, setExtensions] = useState({});
  const [skippedSteps, setSkippedSteps] = useState({});
  const [editingStepIdx, setEditingStepIdx] = useState(null);
  const [seed, setSeed] = useState(1);
  const [laneSeeds, setLaneSeeds] = useState({});
  const [stepDefiniteness, setStepDefiniteness] = useState({});
  const [storyLog, setStoryLog] = useState([]);
  const [nextBlueprintRoll, setNextBlueprintRoll] = useState(0);
  const [searchStepKey, setSearchStepKey] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [langReadyTick, setLangReadyTick] = useState(0);

  // Ensure active source, target, and English (semantic anchor) chunks are loaded
  useEffect(() => {
    let cancelled = false;
    ensureLanguagesLoaded([userLanguage, effectiveTarget, 'en'])
      .then(() => {
        if (!cancelled) setLangReadyTick((n) => n + 1);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userLanguage, effectiveTarget]);

  // Close any open word inspection card when leaving the Draft page
  useEffect(() => {
    return () => {
      setActiveContent(false);
      setSelectedWord(null);
    };
  }, [setActiveContent, setSelectedWord]);

  // Reset picks when either native or target language changes (prevents stale glosses)
  useEffect(() => {
    setPicks({});
    setExtensions({});
    setSkippedSteps({});
    setStepDefiniteness({});
    setEditingStepIdx(null);
  }, [effectiveTarget, userLanguage]);

  const availableBlueprints = useMemo(() => getBlueprintsForLevel(streamLevel), [streamLevel]);
  const skipNextBlueprintResetRef = useRef(false);

  // Keep activeBlueprintId valid when CEFR level or blueprintMode changes
  useEffect(() => {
    if (skipNextBlueprintResetRef.current) {
      skipNextBlueprintResetRef.current = false;
      return;
    }
    if (blueprintMode !== 'auto') {
      setActiveBlueprintId((prev) => {
        if (prev !== blueprintMode) {
          setPicks({});
          setExtensions({});
          setSkippedSteps({});
          setStepDefiniteness({});
          setEditingStepIdx(null);
        }
        return blueprintMode;
      });
      return;
    }
    const stillValid = availableBlueprints.some((b) => b.id === activeBlueprintId);
    if (!stillValid && availableBlueprints.length > 0) {
      setActiveBlueprintId(availableBlueprints[0].id);
      setPicks({});
      setExtensions({});
      setSkippedSteps({});
      setStepDefiniteness({});
      setEditingStepIdx(null);
    }
  }, [blueprintMode, availableBlueprints, activeBlueprintId]);

  const allWords = useMemo(
    () => getAllWordsForStream(userLanguage, effectiveTarget),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userLanguage, effectiveTarget, langReadyTick]
  );

  const { savedWordIds, dueWordIds } = useMemo(() => {
    const saved = new Set();
    const due = new Set();
    for (const [idStr, assoc] of Object.entries(userWordAssociations || {})) {
      const id = Number(idStr);
      if (isWordMarked(assoc, effectiveTarget)) saved.add(id);
      if (isWordDueForReview(assoc, effectiveTarget)) due.add(id);
    }
    return { savedWordIds: saved, dueWordIds: due };
  }, [userWordAssociations, effectiveTarget]);

  const pickedThemes = useMemo(() => {
    const themes = new Set();
    for (const pick of Object.values(picks)) {
      for (const th of pick?.meta?.themes || []) themes.add(th);
    }
    return [...themes];
  }, [picks]);

  const activeBlueprint = useMemo(
    () => BLUEPRINTS.find((b) => b.id === activeBlueprintId) || BLUEPRINTS[0],
    [activeBlueprintId]
  );

  const steps = useMemo(
    () => getBlueprintSteps(activeBlueprint.id, effectiveTarget, picks, extensions),
    [activeBlueprint.id, effectiveTarget, picks, extensions]
  );

  // Determine which step is currently expanded (skip over skipped optional steps)
  const firstUnpickedIdx = useMemo(
    () => steps.findIndex((s) => !picks[s.id] && !(s.optional && skippedSteps[s.id])),
    [steps, picks, skippedSteps]
  );

  const activeStepIdx =
    editingStepIdx !== null && editingStepIdx < steps.length
      ? editingStepIdx
      : firstUnpickedIdx;

  const streamCtx = useMemo(
    () => ({
      allWords,
      cefrLevel: streamLevel,
      selectedThemes,
      pickedThemes,
      savedWordIds,
      dueWordIds,
      preferSaved,
      seed,
      laneSeeds,
      stepDefiniteness,
    }),
    [
      allWords,
      streamLevel,
      selectedThemes,
      pickedThemes,
      savedWordIds,
      dueWordIds,
      preferSaved,
      seed,
      laneSeeds,
      stepDefiniteness,
    ]
  );

  const assembled = useMemo(
    () => assembleSentence(activeBlueprint.id, effectiveTarget, picks, extensions),
    [activeBlueprint.id, effectiveTarget, picks, extensions]
  );

  // Build localized gloss line with `___` representing any unpicked slots so partial/fixed glosses are unambiguous
  const localizedFullGloss = useMemo(() => {
    const hasAnyGloss = assembled.tokens.some((tok) => !tok.placeholder && Boolean(tok.gloss));
    if (!hasAnyGloss) return '';
    return assembled.tokens
      .map((tok) => {
        if (tok.placeholder) return '___';
        if (!tok.gloss) return '';
        return localizeStreamGloss(tok.gloss, uiLang);
      })
      .filter(Boolean)
      .join(' ');
  }, [assembled.tokens, uiLang]);

  const completedJournalGloss = useMemo(
    () =>
      assembled.tokens
        .map((tok) => {
          if (tok.placeholder || !tok.gloss) return '';
          return localizeStreamGloss(tok.gloss, uiLang);
        })
        .filter(Boolean)
        .join(' '),
    [assembled.tokens, uiLang]
  );

  // Auto-read the finished sentence once when the final step is picked
  const lastSpokenRef = useRef('');
  useEffect(() => {
    if (assembled.isComplete && assembled.fullText && assembled.fullText !== lastSpokenRef.current) {
      lastSpokenRef.current = assembled.fullText;
      const timer = setTimeout(() => {
        speakText(assembled.fullText, effectiveTarget, 1.0, { playKey: 'draft:full' });
      }, 280);
      return () => clearTimeout(timer);
    }
    if (!assembled.isComplete) {
      lastSpokenRef.current = '';
    }
    return undefined;
  }, [assembled.isComplete, assembled.fullText, effectiveTarget]);

  const stepRefs = useRef({});

  const handleSelectOption = useCallback(
    (step, option) => {
      speakText(
        option.sepPrefix ? `${option.text} ${option.sepPrefix}` : option.text,
        effectiveTarget,
        1.0,
        !option.isInflected && option.wordId ? { wordId: option.wordId } : null
      );

      setPicks((prev) =>
        reconcileDependentPicks(
          { ...prev, [step.id]: option },
          step.id,
          effectiveTarget,
          stepDefiniteness
        )
      );
      setSkippedSteps((prev) => {
        if (!prev[step.id]) return prev;
        const next = { ...prev };
        delete next[step.id];
        return next;
      });
      setEditingStepIdx(null);
    },
    [effectiveTarget, stepDefiniteness]
  );

  const handleSkipStep = useCallback((e, stepId) => {
    e.stopPropagation();
    setSkippedSteps((prev) => ({ ...prev, [stepId]: true }));
    setEditingStepIdx(null);
  }, []);

  const handleToggleDefiniteness = useCallback(
    (e, step) => {
      e.stopPropagation();
      const current = stepDefiniteness[step.id] || step.defaultDefiniteness || 'definite';
      const nextMode = current === 'definite' ? 'indefinite' : 'definite';

      setStepDefiniteness((prev) => ({ ...prev, [step.id]: nextMode }));

      // If a noun is already picked for this step, re-inflect it live
      setPicks((prev) => {
        const picked = prev[step.id];
        if (!picked?.meta?.targetText) return prev;
        const role = step.getNounRole ? step.getNounRole(prev) : step.nounRole || 'nominative';
        const inf = inflectNoun(
          picked.meta.targetText,
          effectiveTarget,
          role,
          picked.meta.targetGender,
          nextMode
        );
        return {
          ...prev,
          [step.id]: {
            ...picked,
            text: inf.text,
            grammarNote: inf.note,
            isInflected: inf.isInflected,
          },
        };
      });
    },
    [stepDefiniteness, effectiveTarget]
  );

  const handleInspectWord = useCallback(
    (e, wordId) => {
      e.stopPropagation();
      if (!wordId) return;
      const fullWord = getWordById(wordId, userLanguage, effectiveTarget);
      if (!fullWord) return;
      const assoc = userWordAssociations?.[wordId];
      setSelectedSticker(assoc?.emoji || null);
      setSelectedSticker2(assoc?.emoji2 || null);
      setSelectedHighlight(assoc?.highlightColor || '#ffffff');
      setShowEmojiPicker(false);
      setShowHighlightPicker(false);
      setInteractionMode('explore');
      setSelectedWord(fullWord);
      setActiveContent(true);
    },
    [
      userLanguage,
      effectiveTarget,
      userWordAssociations,
      setSelectedSticker,
      setSelectedSticker2,
      setSelectedHighlight,
      setShowEmojiPicker,
      setShowHighlightPicker,
      setInteractionMode,
      setSelectedWord,
      setActiveContent,
    ]
  );

  // Upcoming sentence preview (ready to drift seamlessly right below a completed sentence)
  const nextBlueprint = useMemo(() => {
    if (blueprintMode !== 'auto') {
      return BLUEPRINTS.find((b) => b.id === blueprintMode) || activeBlueprint;
    }
    if (availableBlueprints.length <= 1) return activeBlueprint;
    const others = availableBlueprints.filter((b) => b.id !== activeBlueprintId);
    const idx = Math.abs(seed + nextBlueprintRoll) % others.length;
    return others[idx] || activeBlueprint;
  }, [blueprintMode, availableBlueprints, activeBlueprint, activeBlueprintId, seed, nextBlueprintRoll]);

  const nextFirstStep = useMemo(() => {
    const nextSteps = getBlueprintSteps(nextBlueprint.id, effectiveTarget, {}, {});
    return nextSteps[0] || null;
  }, [nextBlueprint.id, effectiveTarget]);

  const nextStreamCtx = useMemo(
    () => ({
      allWords,
      cefrLevel: streamLevel,
      selectedThemes,
      pickedThemes: [],
      savedWordIds,
      dueWordIds,
      preferSaved,
      seed: seed + 1,
      laneSeeds: nextFirstStep ? { [nextFirstStep.id]: laneSeeds.__next || 0 } : {},
      stepDefiniteness: {},
    }),
    [
      allWords,
      streamLevel,
      selectedThemes,
      savedWordIds,
      dueWordIds,
      preferSaved,
      seed,
      nextFirstStep,
      laneSeeds.__next,
    ]
  );

  const buildCurrentSnapshot = useCallback(
    () => ({
      id: `${Date.now()}_${Math.random()}`,
      text: assembled.fullText,
      gloss: completedJournalGloss || assembled.fullGloss,
      icon: activeBlueprint.icon,
      blueprintId: activeBlueprint.id,
      blueprintTitle: activeBlueprint.shortTitle,
      lang: effectiveTarget,
      picks,
      extensions,
      skippedSteps,
      stepDefiniteness,
    }),
    [
      assembled.fullText,
      assembled.fullGloss,
      completedJournalGloss,
      activeBlueprint.icon,
      activeBlueprint.id,
      activeBlueprint.shortTitle,
      effectiveTarget,
      picks,
      extensions,
      skippedSteps,
      stepDefiniteness,
    ]
  );

  const handleNextSentence = useCallback(
    (saveToStory = true) => {
      if (saveToStory && assembled.isComplete && assembled.fullText) {
        const snap = buildCurrentSnapshot();
        setStoryLog((prev) => [...prev.slice(-19), snap]);
      }

      if (blueprintMode === 'auto' && nextBlueprint) {
        setActiveBlueprintId(nextBlueprint.id);
      }

      setPicks({});
      setExtensions({});
      setSkippedSteps({});
      setStepDefiniteness({});
      setEditingStepIdx(null);
      setSeed((s) => s + 1);
      setLaneSeeds({});
    },
    [
      assembled.isComplete,
      assembled.fullText,
      buildCurrentSnapshot,
      blueprintMode,
      nextBlueprint,
    ]
  );

  // Seamless flow: tapping any word in the next-sentence opener river commits the finished sentence
  // onto the notebook paper above and immediately starts the next sentence with that pick!
  const handleStartNextWithOption = useCallback(
    (step, option) => {
      speakText(
        option.sepPrefix ? `${option.text} ${option.sepPrefix}` : option.text,
        effectiveTarget,
        1.0,
        !option.isInflected && option.wordId ? { wordId: option.wordId } : null
      );

      if (assembled.isComplete && assembled.fullText) {
        const snap = buildCurrentSnapshot();
        setStoryLog((prev) => [...prev.slice(-19), snap]);
      }

      setActiveBlueprintId(nextBlueprint.id);
      const initialPicks = reconcileDependentPicks(
        { [step.id]: option },
        step.id,
        effectiveTarget,
        {}
      );
      setPicks(initialPicks);
      setExtensions({});
      setSkippedSteps({});
      setStepDefiniteness({});
      setEditingStepIdx(null);
      setSeed((s) => s + 1);
      setLaneSeeds({});
    },
    [
      effectiveTarget,
      assembled.isComplete,
      assembled.fullText,
      buildCurrentSnapshot,
      nextBlueprint.id,
    ]
  );

  // Click any previous sentence line on the notebook paper to load it back into the active editor
  const handleEditStoryEntry = useCallback(
    (entryId) => {
      const target = storyLog.find((e) => e.id === entryId);
      if (!target) return;

      const currentSnap =
        assembled.isComplete && assembled.fullText ? buildCurrentSnapshot() : null;

      setStoryLog((prev) => {
        const filtered = prev.filter((e) => e.id !== entryId);
        return currentSnap ? [...filtered.slice(-19), currentSnap] : filtered;
      });

      if (target.blueprintId) {
        skipNextBlueprintResetRef.current = true;
        if (blueprintMode !== 'auto') {
          setBlueprintMode(target.blueprintId);
        }
        setActiveBlueprintId(target.blueprintId);
      }
      setPicks(target.picks || {});
      setExtensions(target.extensions || {});
      setSkippedSteps(target.skippedSteps || {});
      setStepDefiniteness(target.stepDefiniteness || {});
      setEditingStepIdx(null);
    },
    [storyLog, assembled.isComplete, assembled.fullText, buildCurrentSnapshot, blueprintMode]
  );

  const handleCycleBlueprint = useCallback(() => {
    if (!availableBlueprints.length) return;
    const curIdx = availableBlueprints.findIndex((b) => b.id === activeBlueprintId);
    const nextBp = availableBlueprints[(curIdx + 1) % availableBlueprints.length];
    if (!nextBp) return;
    setBlueprintMode(nextBp.id);
    setActiveBlueprintId(nextBp.id);
    setPicks({});
    setExtensions({});
    setSkippedSteps({});
    setStepDefiniteness({});
    setEditingStepIdx(null);
    setLaneSeeds({});
  }, [availableBlueprints, activeBlueprintId]);

  const handleShuffleLane = useCallback((stepId) => {
    setLaneSeeds((prev) => ({ ...prev, [stepId]: (prev[stepId] || 0) + 1 }));
  }, []);

  const handleCopy = useCallback((text, id = 'current') => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  }, []);

  const handleReset = useCallback(() => {
    setPicks({});
    setExtensions({});
    setSkippedSteps({});
    setStepDefiniteness({});
    setEditingStepIdx(null);
  }, []);

  const toggleTheme = (themeId) => {
    setSelectedThemes((prev) =>
      prev.includes(themeId) ? prev.filter((id) => id !== themeId) : [...prev, themeId]
    );
  };

  const toggleLanePause = (stepId) => {
    setPausedLanes((prev) => ({ ...prev, [stepId]: !prev[stepId] }));
  };

  // Auto-close step search whenever active step, blueprint, or language changes
  useEffect(() => {
    setSearchStepKey(null);
    setSearchQuery('');
  }, [activeStepIdx, activeBlueprintId, effectiveTarget]);

  const toggleStepSearch = useCallback((e, key) => {
    e.stopPropagation();
    setSearchStepKey((prev) => {
      if (prev === key) {
        setSearchQuery('');
        return null;
      }
      setSearchQuery('');
      return key;
    });
  }, []);

  const renderStepSearchPanel = (step, searchKey, picksObj, ctxObj, onPick) => {
    if (searchStepKey !== searchKey) return null;
    const trimmed = searchQuery.trim();
    const { validMatches, invalidMatches } = trimmed
      ? searchStepWords(step, trimmed, picksObj, ctxObj)
      : { validMatches: [], invalidMatches: [] };

    return (
      <div
        onClick={(e) => e.stopPropagation()}
        className="mx-3 sm:mx-4 mb-2 rounded-xl bg-slate-950/65 border border-white/15 p-2.5 space-y-2.5"
      >
        <div className="relative flex items-center">
          <FaMagnifyingGlass className="absolute left-3 text-xs text-slate-400 pointer-events-none" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t(
              'stream.searchStepPlaceholder',
              'Search a word in either language…'
            )}
            className="w-full pl-8 pr-8 py-1.5 rounded-lg bg-white/[0.07] border border-white/15 focus:border-amber-300/60 focus:outline-none text-xs sm:text-sm text-white placeholder-slate-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 p-1 text-slate-400 hover:text-white"
            >
              <FaXmark className="text-xs" />
            </button>
          )}
        </div>

        {trimmed && (
          <div className="space-y-2">
            {validMatches.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-300 font-bold">
                  ✓ {t('stream.validChoices', 'Valid choices for this step')} ({validMatches.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {validMatches.map((opt) => (
                    <StreamWordPill
                      key={`sv_${step.id}_${opt.key}`}
                      step={step}
                      option={opt}
                      assoc={opt.wordId ? userWordAssociations?.[opt.wordId] : null}
                      showGloss={showGlosses}
                      uiLang={uiLang}
                      isSelected={picksObj[step.id]?.key === opt.key}
                      onSelectOption={(s, o) => {
                        onPick(s, o);
                        setSearchStepKey(null);
                        setSearchQuery('');
                      }}
                      fadeDelayMs={0}
                    />
                  ))}
                </div>
              </div>
            )}

            {invalidMatches.length > 0 && (
              <div className="space-y-1.5 pt-1 border-t border-white/10">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber-300/85 font-bold">
                  ✕ {t('stream.notValidHere', 'In dictionary, but not valid for this step')}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {invalidMatches.map((inv) => (
                    <div
                      key={`si_${inv.wordId}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.04] border border-amber-400/25 text-xs text-slate-300"
                    >
                      <span className="font-bold text-slate-200">{inv.text}</span>
                      {showGlosses && inv.gloss && (
                        <span className="text-[11px] text-slate-400">· {inv.gloss}</span>
                      )}
                      <span className="font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-200/90">
                        {inv.reason}
                      </span>
                      {inv.wordId && (
                        <button
                          type="button"
                          onClick={(e) => handleInspectWord(e, inv.wordId)}
                          title={t('stream.inspectWord', 'Inspect word')}
                          className="p-0.5 text-slate-400 hover:text-amber-200 transition-colors"
                        >
                          <FaMagnifyingGlass className="text-[9px]" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {validMatches.length === 0 && invalidMatches.length === 0 && (
              <p className="text-xs text-slate-400 py-1">
                {t('stream.noSearchMatches', 'No matching words found.')}
              </p>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderAdaptiveStepRows = ({
    step,
    picksObj,
    ctxObj,
    isPaused,
    chosenKey,
    onPick,
    keyPrefix,
    laneSeedVal = 0,
  }) => {
    if (!step) return null;

    // 1. Structured multi-row groups (e.g. Free Wind Start With: Pronouns, When?, Questions, People, If…)
    if (step.getOptionGroups) {
      const groups = step.getOptionGroups(picksObj, ctxObj);
      return (
        <div className="flex flex-col gap-0.5">
          {groups.map((grp, gIdx) => (
            <AdaptiveFlowRow
              key={`${keyPrefix}_${step.id}_grp_${grp.id}_${laneSeedVal}`}
              rowKey={`${keyPrefix}_${step.id}_grp_${grp.id}_${laneSeedVal}`}
              items={grp.options}
              step={step}
              forceDrift={Boolean(grp.forceDrift)}
              driftRight={gIdx % 2 === 1}
              isPaused={isPaused}
              chosenKey={chosenKey}
              showGloss={showGlosses}
              uiLang={uiLang}
              userWordAssociations={userWordAssociations}
              onSelectOption={onPick}
            />
          ))}
        </div>
      );
    }

    const options = step.getOptions ? step.getOptions(picksObj, ctxObj) : [];
    const driftOptions = step.getDriftOptions ? step.getDriftOptions(picksObj, ctxObj) : [];

    // 2. Closed-class steps (Pronouns, Time, Manner, Questions, Modals, Connectors, etc.)
    //    Adaptive row: sits calmly centered if all fit (e.g. desktop), flows smoothly if overflowing!
    if (step.closedClass) {
      const driftRows =
        driftOptions.length > 14 ? splitIntoRows(driftOptions, 2) : driftOptions.length > 0 ? [driftOptions] : [];

      return (
        <div className="flex flex-col gap-0.5">
          <AdaptiveFlowRow
            key={`${keyPrefix}_${step.id}_closed_${laneSeedVal}`}
            rowKey={`${keyPrefix}_${step.id}_closed_${laneSeedVal}`}
            items={options}
            step={step}
            forceDrift={false}
            driftRight={false}
            isPaused={isPaused}
            chosenKey={chosenKey}
            showGloss={showGlosses}
            uiLang={uiLang}
            userWordAssociations={userWordAssociations}
            onSelectOption={onPick}
          />
          {driftRows.map((rowItems, rIdx) => (
            <AdaptiveFlowRow
              key={`${keyPrefix}_${step.id}_drift_${rIdx}_${laneSeedVal}`}
              rowKey={`${keyPrefix}_${step.id}_drift_${rIdx}_${laneSeedVal}`}
              items={rowItems}
              step={step}
              forceDrift={true}
              driftRight={rIdx % 2 === 1}
              isPaused={isPaused}
              chosenKey={chosenKey}
              showGloss={showGlosses}
              uiLang={uiLang}
              userWordAssociations={userWordAssociations}
              onSelectOption={onPick}
            />
          ))}
        </div>
      );
    }

    // 3. Open-class steps (Nouns, Verbs, Adjectives, Places, Recipients)
    const rowCount = options.length > 16 ? 3 : options.length > 8 ? 2 : 1;
    const rows = splitIntoRows(options, rowCount);
    return (
      <div className="flex flex-col gap-0.5">
        {rows.map((rowItems, rIdx) => (
          <AdaptiveFlowRow
            key={`${keyPrefix}_${step.id}_open_${rIdx}_${laneSeedVal}`}
            rowKey={`${keyPrefix}_${step.id}_open_${rIdx}_${laneSeedVal}`}
            items={rowItems}
            step={step}
            forceDrift={true}
            driftRight={rIdx % 2 === 1}
            isPaused={isPaused}
            chosenKey={chosenKey}
            showGloss={showGlosses}
            uiLang={uiLang}
            userWordAssociations={userWordAssociations}
            onSelectOption={onPick}
          />
        ))}
      </div>
    );
  };

  // Desktop keyboard shortcuts (Space: listen, Shift+Space: slow, Enter: next, R: fresh words)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (activeContent) return;
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === 'Space' && assembled.fullText) {
        e.preventDefault();
        speakText(assembled.fullText, effectiveTarget, e.shiftKey ? 0.72 : 1.0, {
          playKey: e.shiftKey ? 'draft:slow' : 'draft:full',
        });
      } else if (e.key === 'Enter' && assembled.isComplete) {
        e.preventDefault();
        handleNextSentence(true);
      } else if ((e.key === 'r' || e.key === 'R') && activeStepIdx >= 0 && steps[activeStepIdx]) {
        e.preventDefault();
        handleShuffleLane(steps[activeStepIdx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeContent,
    assembled.fullText,
    assembled.isComplete,
    effectiveTarget,
    handleNextSentence,
    handleShuffleLane,
    activeStepIdx,
    steps,
  ]);

  const grammarNote = localizeBlueprintGrammarNote(activeBlueprint, effectiveTarget, uiLang);
  const heroTriples = HERO_SENTENCES[effectiveTarget] || HERO_SENTENCES.de;

  const activeOptionsCount =
    (blueprintMode !== 'free_wind' ? 1 : 0) +
    (streamLevel !== 'all' ? 1 : 0) +
    selectedThemes.length;

  return (
    <div className="pwa-page celestial-backdrop min-h-dvh text-white">
      <div className="pt-[calc(env(safe-area-inset-top)+4rem)] sm:pt-20 pb-[calc(env(safe-area-inset-bottom)+5.5rem)] lg:pb-24 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-6 max-w-5xl mx-auto">
        {/* Compact 3-Row Animated Sentence Draft Preview */}
        <StreamHeroRiver triples={heroTriples} />

        {/* Ultra-Slim Draft Title Row */}
        <div className="mb-3 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2 min-w-0">
              <h1 className="text-lg sm:text-3xl font-extrabold tracking-tight text-white truncate flex items-center gap-2">
                <DraftIcon className="w-5 h-5 sm:w-7 sm:h-7 text-sky-300/90 shrink-0" />
                <span className="truncate">{t('stream.title', 'Draft')}</span>
              </h1>
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-amber-300/80 shrink-0">
                {effectiveTarget.toUpperCase()}
              </span>
            </div>

            {/* Right Controls: Saved First + Hints on desktop; compact Options toggle on mobile */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setPreferSaved((v) => !v)}
                title={t('stream.myWordsTitle')}
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors active:scale-95 ${
                  preferSaved
                    ? 'bg-amber-400/20 text-amber-100'
                    : 'bg-white/[0.06] text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <FaStar className="text-[11px]" />
                <span>{t('stream.savedFirst', 'Saved first')}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowGlosses((v) => !v)}
                title={t('stream.hintsTitle')}
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors active:scale-95 ${
                  showGlosses
                    ? 'bg-white/[0.08] text-white'
                    : 'bg-indigo-500/25 text-indigo-100'
                }`}
              >
                {showGlosses ? <FaEye className="text-[11px]" /> : <FaEyeSlash className="text-[11px]" />}
                <span>{showGlosses ? t('stream.glossesOn', 'Hints') : t('stream.blindMode', 'Challenge')}</span>
              </button>

              {/* Mobile-only compact Options trigger */}
              <button
                type="button"
                onClick={() => setShowMobileOptions((v) => !v)}
                className={`sm:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors active:scale-95 ${
                  showMobileOptions || activeOptionsCount > 0
                    ? 'bg-amber-300/20 text-amber-100'
                    : 'bg-white/[0.07] text-slate-200 hover:bg-white/12'
                }`}
              >
                <FaSliders className="text-[11px]" />
                <span>{t('stream.options')}</span>
                {activeOptionsCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-300 text-slate-950 font-mono text-[10px] font-extrabold leading-tight">
                    {activeOptionsCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Mobile-only Active Sentence Type Pill + 1-Tap Quick-Cycle (always visible outside Options) */}
          <div className="flex sm:hidden items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowMobileOptions((v) => !v)}
              className="inline-flex items-center gap-1.5 min-w-0 px-2.5 py-1.5 rounded-lg bg-white/[0.06] border border-white/10 text-xs font-semibold text-white active:scale-95 transition-all"
            >
              <span className="shrink-0">{activeBlueprint.icon}</span>
              <span className="truncate">
                {t(`stream.blueprints.${activeBlueprint.id}`, activeBlueprint.shortTitle || activeBlueprint.title)}
              </span>
              {blueprintMode === 'auto' && (
                <span className="font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-300/20 text-amber-200 shrink-0">
                  {t('stream.mixTag', 'Mix')}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleCycleBlueprint}
              title={t('stream.cycleType', 'Next sentence type')}
              aria-label={t('stream.cycleType', 'Next sentence type')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-300/15 hover:bg-amber-300/25 border border-amber-300/35 text-xs font-bold text-amber-100 active:scale-95 transition-all shrink-0"
            >
              <FaArrowsRotate className="text-[11px]" />
              <span>{t('stream.cycleShort', 'Next type')}</span>
            </button>
          </div>

          {/* Filter & Option Controls: Always open on sm+, smoothly collapsible on mobile */}
          <div
            className={`${
              showMobileOptions ? 'block' : 'hidden sm:block'
            } pt-2.5 border-t border-white/10 space-y-2.5`}
          >
            {/* Mobile-only Saved First + Hints row inside Options */}
            <div className="flex sm:hidden items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setPreferSaved((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors active:scale-95 ${
                  preferSaved
                    ? 'bg-amber-400/20 text-amber-100'
                    : 'bg-white/[0.06] text-slate-300 hover:text-white'
                }`}
              >
                <FaStar className="text-[11px]" />
                <span>{t('stream.savedFirst', 'Saved first')}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowGlosses((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors active:scale-95 ${
                  showGlosses
                    ? 'bg-white/[0.08] text-white'
                    : 'bg-indigo-500/25 text-indigo-100'
                }`}
              >
                {showGlosses ? <FaEye className="text-[11px]" /> : <FaEyeSlash className="text-[11px]" />}
                <span>{showGlosses ? t('stream.glossesOn', 'Hints') : t('stream.blindMode', 'Challenge')}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Blueprint Dropdown */}
              <select
                value={blueprintMode}
                onChange={(e) => setBlueprintMode(e.target.value)}
                aria-label={t('stream.blueprintAria')}
                className="bg-white/[0.06] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-semibold text-white focus:outline-none focus:border-amber-300/60 max-w-full sm:max-w-[260px]"
              >
                <option value="auto" className="bg-slate-950 text-white">
                  {t('stream.mixForLevel', {
                    level: streamLevel === 'all' ? t('stream.allLevels') : streamLevel.toUpperCase(),
                    count: availableBlueprints.length,
                    defaultValue: `🎲 Mix for ${streamLevel.toUpperCase()} (${availableBlueprints.length} patterns)`,
                  })}
                </option>
                {LEVEL_GROUPS.map((grp) => (
                  <optgroup key={grp.id} label={t(grp.key, grp.fallback)} className="bg-slate-950 text-slate-300">
                    {BLUEPRINTS.filter((b) => b.minLevel === grp.id).map((bp) => (
                      <option key={bp.id} value={bp.id} className="bg-slate-950 text-white">
                        {bp.icon} {t(`stream.blueprints.${bp.id}`, bp.title)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>

              {/* CEFR Level Selector (All + A1–C2) */}
              <div className="flex items-center gap-0.5 bg-white/[0.05] rounded-lg p-0.5">
                {['all', ...CEFR_ORDER].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setStreamLevel(lvl)}
                    className={`px-2 py-1 rounded-md text-[11px] font-bold uppercase transition-colors ${
                      streamLevel === lvl
                        ? 'bg-white text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {lvl === 'all' ? t('stream.allLevels') : lvl}
                  </button>
                ))}
              </div>

              {/* Theme Filter Button */}
              <button
                type="button"
                onClick={() => setShowThemeDrawer((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ml-auto ${
                  selectedThemes.length > 0 || showThemeDrawer
                    ? 'bg-fuchsia-500/20 text-fuchsia-100'
                    : 'bg-white/[0.06] text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <FaSliders className="text-[11px]" />
                <span>
                  {selectedThemes.length > 0
                    ? t('stream.themeCount', {
                        count: selectedThemes.length,
                        defaultValue: `${selectedThemes.length} Theme${selectedThemes.length > 1 ? 's' : ''}`,
                      })
                    : t('stream.themes', 'Themes')}
                </span>
              </button>
            </div>

            {/* Optional Multi-Theme Focus Drawer */}
            {showThemeDrawer && (
              <div className="pt-2.5 border-t border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400">
                    {t('stream.themeDrawerHint', 'Optional Theme Focus (essentials stay mixed in)')}
                  </span>
                  {selectedThemes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedThemes([])}
                      className="text-[11px] text-amber-200 hover:text-white inline-flex items-center gap-1"
                    >
                      <FaXmark /> {t('stream.clearAll', 'Clear all')}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {THEMES.map((th) => {
                    const active = selectedThemes.includes(th.id);
                    return (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => toggleTheme(th.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-fuchsia-500/25 border-fuchsia-300/60 text-white'
                            : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <span>{th.icon}</span>
                        <span>{t(`themes.${th.id}`, th.label)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Unified Growing Lined Notebook Sheet */}
        <NotebookSheet
          steps={steps}
          picks={picks}
          activeStepIdx={activeStepIdx}
          activeBlueprint={activeBlueprint}
          assembled={assembled}
          effectiveTarget={effectiveTarget}
          uiLang={uiLang}
          showGlosses={showGlosses}
          localizedFullGloss={localizedFullGloss}
          grammarNote={grammarNote}
          copiedId={copiedId}
          storyLog={storyLog}
          onReset={handleReset}
          onCopy={handleCopy}
          onEditStep={setEditingStepIdx}
          onEditStoryEntry={handleEditStoryEntry}
          onClearStory={() => setStoryLog([])}
        />

        {/* Live Extensions + Seamless Next-Sentence Opener River (pinned right below paper when complete!) */}
        {assembled.isComplete && editingStepIdx === null && (() => {
          const isStateLikeSentence =
            ['describe', 'because', 'opinion_dass', 'have_need', 'negation'].includes(
              activeBlueprint.id
            ) ||
            (activeBlueprint.id === 'free_wind' && picks.verb?.meta?.verbKind === 'linking');
          const alreadyHasTime =
            steps.some((s) => s.id === 'time' || s.id === 'extTime') ||
            picks.opener?.meta?.openerKind === 'time';
          const alreadyHasManner = steps.some((s) => s.id === 'manner' || s.id === 'extManner');

          const canAddConnector = !extensions.addConnector;
          const canAddTime = !extensions.addTime && !alreadyHasTime;
          const canAddManner = !extensions.addManner && !alreadyHasManner && !isStateLikeSentence;
          const hasAnyExtension = canAddConnector || canAddTime || canAddManner;

          const nextHasDrift =
            Boolean(nextFirstStep) &&
            (!nextFirstStep.closedClass ||
              Boolean(nextFirstStep.getDriftOptions) ||
              Boolean(nextFirstStep.getOptionGroups));
          const isNextPaused = Boolean(pausedLanes.__next);

          return (
            <div className="stream-fade-in mb-3 space-y-2.5">
              {/* Compact + Extend Current Sentence Pills */}
              {hasAnyExtension && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-300/90 mr-0.5">
                    {t('stream.extendLabel', 'Extend')}
                  </span>
                  {canAddConnector && (
                    <button
                      type="button"
                      onClick={() => setExtensions((prev) => ({ ...prev, addConnector: true }))}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-400/15 hover:bg-sky-400/25 border border-sky-300/35 text-xs font-bold text-sky-100 active:scale-95 transition-all"
                    >
                      <FaPlus className="text-[10px]" />
                      <span>{t('stream.extendConnector', 'Connector (and / but / because…)')}</span>
                    </button>
                  )}
                  {canAddTime && (
                    <button
                      type="button"
                      onClick={() => setExtensions((prev) => ({ ...prev, addTime: true }))}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.07] hover:bg-white/15 border border-white/15 text-xs font-semibold text-slate-100 active:scale-95 transition-all"
                    >
                      <FaPlus className="text-[10px]" />
                      <span>{t('stream.extendTime', 'When?')}</span>
                    </button>
                  )}
                  {canAddManner && (
                    <button
                      type="button"
                      onClick={() => setExtensions((prev) => ({ ...prev, addManner: true }))}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.07] hover:bg-white/15 border border-white/15 text-xs font-semibold text-slate-100 active:scale-95 transition-all"
                    >
                      <FaPlus className="text-[10px]" />
                      <span>{t('stream.extendManner', 'How?')}</span>
                    </button>
                  )}
                </div>
              )}

              {/* Seamless Next-Sentence Opener River: tap any word to commit above & keep writing */}
              {nextFirstStep && (
                <section className="relative rounded-2xl px-3 sm:px-4 py-2.5 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.22),rgba(30,58,138,0.14)_60%,rgba(15,23,42,0.06)_100%)] border border-sky-300/35 overflow-hidden">
                  <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-0.5">
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-300/20 text-sky-200 font-mono text-[10px] font-extrabold uppercase tracking-wider shrink-0">
                        <FaArrowRight className="text-[9px]" />
                        <span>{t('stream.nextSentence', 'Next Sentence')}</span>
                      </span>
                      <span className="text-sm sm:text-base font-bold text-white tracking-tight">
                        {nextBlueprint.icon}{' '}
                        {STEP_LABEL_KEY_MAP[nextFirstStep.label]
                          ? t(`stream.stepLabels.${STEP_LABEL_KEY_MAP[nextFirstStep.label]}`, nextFirstStep.label)
                          : nextFirstStep.label}
                      </span>
                      <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-slate-300/80">
                        · {t('stream.tapToContinue', 'Pick a word to continue')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {blueprintMode === 'auto' && availableBlueprints.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setNextBlueprintRoll((r) => r + 1)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.07] hover:bg-white/15 text-xs font-semibold text-sky-200 hover:text-white active:scale-95 transition-all"
                        >
                          <FaArrowsRotate className="text-[10px]" />
                          <span>{t('stream.cycleShort', 'Next type')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => toggleStepSearch(e, '__next')}
                        title={t('stream.searchStep', 'Search word')}
                        aria-label={t('stream.searchStep', 'Search word')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors active:scale-95 ${
                          searchStepKey === '__next'
                            ? 'bg-amber-300/25 text-amber-100 border border-amber-300/45'
                            : 'bg-white/[0.07] text-slate-200 hover:text-white hover:bg-white/15'
                        }`}
                      >
                        <FaMagnifyingGlass className="text-[10px]" />
                        <span>{t('stream.search', 'Search')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleLanePause('__next')}
                        title={isNextPaused ? t('stream.resumeRiver') : t('stream.pauseRiver')}
                        aria-label={isNextPaused ? t('stream.resumeRiver') : t('stream.pauseRiver')}
                        className={`p-1.5 rounded-lg text-xs transition-colors active:scale-95 ${
                          isNextPaused
                            ? 'bg-amber-300/20 text-amber-200'
                            : 'bg-white/[0.06] text-slate-300 hover:text-white hover:bg-white/12'
                        }`}
                      >
                        {isNextPaused ? (
                          <FaPlay className="text-[10px]" />
                        ) : (
                          <FaPause className="text-[10px]" />
                        )}
                      </button>
                      {nextHasDrift && (
                        <button
                          type="button"
                          onClick={() => handleShuffleLane('__next')}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.07] hover:bg-white/15 text-xs font-semibold text-amber-200 hover:text-white active:scale-95 transition-all"
                        >
                          <FaShuffle className="text-[11px]" />
                          <span>{t('stream.freshWords', 'Fresh words')}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="relative z-10 -mx-3 sm:-mx-4 pt-1 pb-0.5 space-y-1.5">
                    {renderStepSearchPanel(
                      nextFirstStep,
                      '__next',
                      {},
                      nextStreamCtx,
                      handleStartNextWithOption
                    )}
                    {renderAdaptiveStepRows({
                      step: nextFirstStep,
                      picksObj: {},
                      ctxObj: nextStreamCtx,
                      isPaused: isNextPaused,
                      chosenKey: null,
                      onPick: handleStartNextWithOption,
                      keyPrefix: `next_${nextBlueprint.id}`,
                      laneSeedVal: laneSeeds.__next || 0,
                    })}
                  </div>
                </section>
              )}
            </div>
          );
        })()}

        {/* The River: Active Step always pinned right below the paper; upcoming & completed steps below */}
        <div className="space-y-0.5">
          {steps
            .map((step, idx) => ({ step, idx }))
            .sort((a, b) => {
              const rank = ({ step, idx }) => {
                if (idx === activeStepIdx) return 0;
                const done = Boolean(picks[step.id]) || Boolean(step.optional && skippedSteps[step.id]);
                return done ? 2 : 1;
              };
              return rank(a) - rank(b) || a.idx - b.idx;
            })
            .map(({ step, idx }) => {
            const chosen = picks[step.id];
            const isExpanded = idx === activeStepIdx;
            const isCompleted = Boolean(chosen) && !isExpanded;
            const isSkipped = Boolean(step.optional && skippedSteps[step.id] && !chosen && !isExpanded);
            const isUpcoming = !chosen && !isExpanded && !isSkipped;
            const hasDriftRiver = !step.closedClass || Boolean(step.getDriftOptions) || Boolean(step.getOptionGroups);
            const isLanePaused = Boolean(pausedLanes[step.id]);
            const chosenAssoc = chosen?.wordId ? userWordAssociations?.[chosen.wordId] : null;
            const chosenBg = hasColor(chosenAssoc?.highlightColor) ? chosenAssoc.highlightColor : null;

            return (
              <section
                key={`${activeBlueprint.id}_${step.id}`}
                ref={(el) => {
                  stepRefs.current[step.id] = el;
                }}
                className={`scroll-mt-44 transition-all duration-300 ${
                  isExpanded
                    ? 'relative my-2 rounded-2xl px-3 sm:px-4 py-3 bg-[radial-gradient(ellipse_at_top,rgba(154,48,82,0.36),rgba(92,24,46,0.18)_58%,rgba(45,12,24,0.06)_100%)] border border-white/50 overflow-hidden'
                    : `py-1.5 border-b border-white/10 last:border-b-0 ${isUpcoming ? 'opacity-45' : isSkipped ? 'opacity-65 hover:opacity-95' : 'opacity-100'}`
                }`}
              >
                {isExpanded && <ActiveStepWind />}
                {/* Step Header / Collapsed Frozen Row */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    if (isCompleted || isSkipped) setEditingStepIdx(idx);
                    else if (isExpanded && chosen) setEditingStepIdx(null);
                    else if (isUpcoming && (firstUnpickedIdx === -1 || idx <= firstUnpickedIdx)) setEditingStepIdx(idx);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (isCompleted || isSkipped) setEditingStepIdx(idx);
                      else if (isExpanded && chosen) setEditingStepIdx(null);
                    }
                  }}
                  className={`relative z-10 flex ${
                    isExpanded
                      ? 'py-0.5 flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-2.5'
                      : 'py-0 flex-wrap items-center justify-between gap-x-2 gap-y-1'
                  } ${
                    isCompleted || isSkipped || (isExpanded && chosen) ? 'cursor-pointer group' : ''
                  }`}
                >
                  <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-wrap">
                    <span
                      className={`font-mono font-semibold tabular-nums shrink-0 ${
                        isExpanded ? 'text-sm w-6' : 'text-xs w-5'
                      } ${
                        isCompleted
                          ? 'text-emerald-300'
                          : isExpanded
                          ? 'text-amber-300'
                          : 'text-slate-500'
                      }`}
                    >
                      {isCompleted ? '✓' : isSkipped ? '–' : `0${idx + 1}`}
                    </span>

                    <span
                      className={`font-bold tracking-tight inline-flex items-center gap-1.5 ${
                        isExpanded ? 'text-sm sm:text-base text-white' : 'text-xs sm:text-sm text-slate-300'
                      }`}
                    >
                      <span>
                        {STEP_LABEL_KEY_MAP[step.label]
                          ? t(`stream.stepLabels.${STEP_LABEL_KEY_MAP[step.label]}`, step.label)
                          : step.label}
                      </span>
                      {isExpanded && (
                        <svg
                          viewBox="0 0 26 22"
                          fill="none"
                          aria-hidden="true"
                          className="w-5 h-5 text-amber-300 shrink-0 overflow-visible"
                        >
                          <path
                            d="M3.5 19.2 Q 6.2 17.6, 8.8 19.2 T 14.2 19.2 T 19 19"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            className="ww-pencil-line"
                          />
                          <g className="ww-pencil-write">
                            <path
                              d="M11.6 3.2 L14.4 6 L6.8 13.6 L3.6 14.4 L4.4 11.2 Z"
                              fill="currentColor"
                              stroke="currentColor"
                              strokeWidth="1.1"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M12.6 2.2 L15.4 5 L14.4 6 L11.6 3.2 Z"
                              fill="#fde68a"
                            />
                          </g>
                        </svg>
                      )}
                    </span>

                    <span
                      className={`font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-slate-400 ${
                        isCompleted ? 'hidden sm:inline' : ''
                      }`}
                    >
                      · {localizeGrammarTag(step.grammarTag, uiLang)}
                    </span>

                    {/* Frozen Chosen Stepping Stone Pill + Inspect Word button */}
                    {isCompleted && chosen && (
                      <div className="inline-flex items-center gap-1.5 flex-wrap">
                        <span
                          style={chosenBg ? { backgroundColor: chosenBg } : undefined}
                          className={`stream-token-pop inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs sm:text-[13px] font-extrabold border ${
                            chosenBg
                              ? 'text-slate-950 border-white/60'
                              : 'bg-amber-300/15 text-amber-100 border-amber-300/35'
                          }`}
                        >
                          {hasDoodleContent(chosenAssoc?.doodle) ? (
                            <DoodleSvg doodle={chosenAssoc.doodle} className="w-4 h-4" />
                          ) : chosenAssoc?.emoji ? (
                            <span>{chosenAssoc.emoji}</span>
                          ) : null}
                          <span>{chosen.text}</span>
                          {showGlosses && chosen.gloss && (() => {
                            const g = localizeStreamGloss(chosen.gloss, uiLang);
                            if (!g || g.trim().toLowerCase() === (chosen.text || '').trim().toLowerCase()) {
                              return null;
                            }
                            return (
                              <span
                                className={`text-[11px] font-medium ${
                                  chosenBg ? 'text-slate-700' : 'text-amber-200/80'
                                }`}
                              >
                                · {g}
                              </span>
                            );
                          })()}
                        </span>

                        {chosen.wordId && (
                          <button
                            type="button"
                            onClick={(e) => handleInspectWord(e, chosen.wordId)}
                            title={t('stream.inspectWord', 'Inspect word')}
                            aria-label={t('stream.inspectWord', 'Inspect word')}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/[0.08] hover:bg-amber-300/20 border border-white/15 hover:border-amber-300/50 text-[10px] sm:text-[11px] font-semibold text-slate-200 hover:text-amber-100 active:scale-95 transition-all"
                          >
                            <FaMagnifyingGlass className="text-[9px]" />
                            <span>{t('stream.inspectWord', 'Inspect word')}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Right-side Per-River Actions: Definite/Indefinite Toggle, Inspect (when editing), Change, Pause + Fresh Words */}
                  <div
                    className={`flex flex-wrap items-center gap-1.5 ${
                      isExpanded ? 'pl-8 sm:pl-0 sm:shrink-0' : 'shrink-0'
                    }`}
                  >
                    {(() => {
                      const articleLabels = step.supportsDefiniteness
                        ? ARTICLE_TOGGLE_LABELS[effectiveTarget]
                        : null;
                      const showArticleToggle =
                        Boolean(articleLabels) &&
                        (isExpanded ||
                          (isCompleted && (!step.closedClass || chosen?.meta?.isNounSubject)));
                      if (!showArticleToggle) return null;
                      const activeMode =
                        stepDefiniteness[step.id] || step.defaultDefiniteness || 'definite';
                      return (
                        <button
                          type="button"
                          onClick={(e) => handleToggleDefiniteness(e, step)}
                          title={`${articleLabels.definite} / ${articleLabels.indefinite}`}
                          aria-label={`Toggle article: ${articleLabels.definite} or ${articleLabels.indefinite}`}
                          className="inline-flex items-center rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 p-0.5 text-[11px] font-bold transition-colors active:scale-95"
                        >
                          <span
                            className={`px-1.5 py-0.5 rounded-md transition-colors ${
                              activeMode === 'definite'
                                ? 'bg-amber-300/25 text-amber-100'
                                : 'text-slate-400'
                            }`}
                          >
                            {articleLabels.definite}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded-md transition-colors ${
                              activeMode === 'indefinite'
                                ? 'bg-sky-400/25 text-sky-100'
                                : 'text-slate-400'
                            }`}
                          >
                            {articleLabels.indefinite}
                          </span>
                        </button>
                      );
                    })()}
                    {isExpanded && chosen?.wordId && (
                      <button
                        type="button"
                        onClick={(e) => handleInspectWord(e, chosen.wordId)}
                        title={t('stream.inspectWord', 'Inspect word')}
                        aria-label={t('stream.inspectWord', 'Inspect word')}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.08] hover:bg-amber-300/20 text-xs font-semibold text-slate-200 hover:text-amber-100 active:scale-95 transition-all"
                      >
                        <FaMagnifyingGlass className="text-[10px]" />
                        <span>{t('stream.inspectWord', 'Inspect word')}</span>
                      </button>
                    )}
                    {isCompleted && (
                      <span
                        className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-slate-400 group-hover:text-amber-200 transition-colors"
                        aria-label={t('stream.change', 'Change')}
                        title={t('stream.change', 'Change')}
                      >
                        <FaPen className="text-[10px]" />
                        <span className="hidden sm:inline">{t('stream.change', 'Change')}</span>
                      </span>
                    )}
                    {isSkipped && (
                      <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400 group-hover:text-amber-200 transition-colors">
                        + {t('stream.addOptional', 'Add')}
                      </span>
                    )}
                    {isExpanded && step.optional && !chosen && (
                      <button
                        type="button"
                        onClick={(e) => handleSkipStep(e, step.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.08] hover:bg-white/15 border border-white/15 text-xs font-semibold text-slate-200 hover:text-white active:scale-95 transition-all"
                      >
                        <span>{t('stream.skipOptional', 'Skip')}</span>
                      </button>
                    )}
                    {isExpanded && (
                      <button
                        type="button"
                        onClick={(e) => toggleStepSearch(e, step.id)}
                        title={t('stream.searchStep', 'Search word')}
                        aria-label={t('stream.searchStep', 'Search word')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors active:scale-95 ${
                          searchStepKey === step.id
                            ? 'bg-amber-300/25 text-amber-100 border border-amber-300/45'
                            : 'bg-white/[0.07] text-slate-200 hover:text-white hover:bg-white/15'
                        }`}
                      >
                        <FaMagnifyingGlass className="text-[10px]" />
                        <span>{t('stream.search', 'Search')}</span>
                      </button>
                    )}
                    {isExpanded && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleLanePause(step.id);
                        }}
                        title={isLanePaused ? t('stream.resumeRiver') : t('stream.pauseRiver')}
                        aria-label={isLanePaused ? t('stream.resumeRiver') : t('stream.pauseRiver')}
                        className={`p-1.5 rounded-lg text-xs transition-colors active:scale-95 ${
                          isLanePaused
                            ? 'bg-amber-300/20 text-amber-200'
                            : 'bg-white/[0.06] text-slate-300 hover:text-white hover:bg-white/12'
                        }`}
                      >
                        {isLanePaused ? (
                          <FaPlay className="text-[10px]" />
                        ) : (
                          <FaPause className="text-[10px]" />
                        )}
                      </button>
                    )}
                    {isExpanded && hasDriftRiver && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleShuffleLane(step.id);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.07] hover:bg-white/15 text-xs font-semibold text-amber-200 hover:text-white active:scale-95 transition-all"
                      >
                        <FaShuffle className="text-[11px]" />
                        <span>{t('stream.freshWords', 'Fresh words')}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Smoothly Expanding / Collapsing Adaptive Flowing River */}
                <div
                  className="relative z-10 -mx-3 sm:-mx-4 stream-collapse"
                  data-open={isExpanded ? 'true' : 'false'}
                >
                  <div className="stream-collapse-inner">
                    <div className="pt-1 pb-1 space-y-1.5">
                      {isExpanded &&
                        renderStepSearchPanel(step, step.id, picks, streamCtx, handleSelectOption)}
                      {isExpanded &&
                        renderAdaptiveStepRows({
                          step,
                          picksObj: picks,
                          ctxObj: streamCtx,
                          isPaused: isLanePaused,
                          chosenKey: chosen?.key || null,
                          onPick: handleSelectOption,
                          keyPrefix: activeBlueprint.id,
                          laneSeedVal: laneSeeds[step.id] || 0,
                        })}
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {/* Full Word Card Modal (opened via Inspect Word button in step headers) */}
      <ContentWindow />
    </div>
  );
};

export default SentenceStream;
