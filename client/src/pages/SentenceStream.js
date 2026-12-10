import React, { useState, useContext, useMemo, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AppContext } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import {
  THEMES,
  ensureLanguagesLoaded,
  getAllWordsForStream,
  getEffectiveTarget,
} from '../api/fetchWords';
import {
  BLUEPRINTS,
  CEFR_ORDER,
  getBlueprintsForLevel,
  getBlueprintSteps,
  assembleSentence,
  reconcileDependentPicks,
} from '../utils/sentenceStreamEngine';
import { speakText } from '../utils/speech';
import { isWordMarked } from '../utils/srs';
import DoodleSvg from '../components/DoodleSvg';
import {
  FaVolumeHigh,
  FaShuffle,
  FaPause,
  FaPlay,
  FaCopy,
  FaCheck,
  FaRotateLeft,
  FaArrowRight,
  FaSliders,
  FaEye,
  FaEyeSlash,
  FaStar,
  FaXmark,
} from 'react-icons/fa6';

const hasDoodle = (d) => Boolean(d?.strokes?.length || d?.paths?.length);

const LEVEL_GROUPS = [
  { id: 'a1', label: 'A1 · Foundations' },
  { id: 'a2', label: 'A2 · Everyday' },
  { id: 'b1', label: 'B1 · Connected' },
  { id: 'b2', label: 'B2+ · Nuance' },
];

const hasColor = (c) => Boolean(c && c !== '#ffffff' && c !== '#fff');

/** Split an array into N roughly even rows for multi-row river display */
function splitIntoRows(items, rowCount) {
  const rows = Array.from({ length: rowCount }, () => []);
  items.forEach((item, idx) => {
    rows[idx % rowCount].push(item);
  });
  return rows.filter((r) => r.length > 0);
}

/** Single word pill inside a drifting or closed-class lane (matching Map pill mnemonic placement) */
const StreamWordPill = React.memo(function StreamWordPill({
  option,
  assoc,
  showGloss,
  isSelected,
  onSelect,
  fadeDelayMs = 0,
}) {
  const bg = hasColor(assoc?.highlightColor) ? assoc.highlightColor : null;
  const hasD1 = hasDoodle(assoc?.doodle);
  const hasD2 = hasDoodle(assoc?.doodle2);
  const emoji1 = !hasD1 ? assoc?.emoji : '';
  const emoji2 = !hasD2 ? assoc?.emoji2 : '';
  const hasMain = hasD1 || Boolean(emoji1);
  const hasSub = hasD2 || Boolean(emoji2);

  return (
    <button
      type="button"
      onClick={() => onSelect(option)}
      style={{
        ...(bg ? { backgroundColor: bg } : {}),
        animationDelay: `${fadeDelayMs}ms`,
      }}
      className={`stream-fade-in group relative shrink-0 inline-flex items-center ${
        hasMain ? 'ml-2 pl-4 pr-3.5 sm:pl-5 sm:pr-4' : 'px-3.5 sm:px-4'
      } py-2 sm:py-2.5 rounded-full border text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer select-none ${
        bg
          ? 'text-slate-950 border-white/60 shadow-md shadow-black/25 hover:shadow-lg'
          : isSelected
          ? 'bg-amber-300/20 border-amber-300/70 text-white shadow-md shadow-amber-500/15'
          : 'bg-slate-900/75 hover:bg-slate-800/90 border-white/15 hover:border-amber-300/50 text-white shadow-sm shadow-black/30'
      }`}
    >
      {/* Main mnemonic sticker / doodle — perched on outer left rim (matching Word.js) */}
      {hasMain && (
        <span className="pointer-events-none absolute top-1/2 -left-1 -translate-x-1/2 -translate-y-1/2 z-20 drop-shadow-[0_3px_6px_rgba(0,0,0,0.55)]">
          {hasD1 ? (
            <DoodleSvg doodle={assoc.doodle} className="w-7 h-7" />
          ) : (
            <span className="text-[1.45rem] leading-none block">{emoji1}</span>
          )}
        </span>
      )}

      {/* Secondary mnemonic sticker / doodle — perched top-left (matching Word.js) */}
      {hasSub && (
        <span className="pointer-events-none absolute -top-0.5 left-2.5 -translate-x-1/2 -translate-y-1/2 z-20 drop-shadow-[0_2px_5px_rgba(0,0,0,0.5)]">
          {hasD2 ? (
            <DoodleSvg doodle={assoc.doodle2} className="w-5 h-5" />
          ) : (
            <span className="text-[0.95rem] leading-none block">{emoji2}</span>
          )}
        </span>
      )}

      <span className="flex flex-col leading-tight">
        <span className="text-sm sm:text-[15px] font-bold whitespace-nowrap">
          {option.text}
          {option.sepPrefix && (
            <span
              className={`ml-1 text-[11px] font-bold ${
                bg ? 'text-slate-700' : 'text-emerald-300/90'
              }`}
            >
              …{option.sepPrefix}
            </span>
          )}
          {option.reading && option.reading !== option.text && (
            <span
              className={`ml-1.5 text-[11px] font-medium ${
                bg ? 'text-slate-700' : 'text-amber-200/85'
              }`}
            >
              {option.reading}
            </span>
          )}
        </span>
        {showGloss && option.gloss && (
          <span
            className={`text-[11px] font-medium whitespace-nowrap ${
              bg ? 'text-slate-700/90' : 'text-slate-300/80'
            }`}
          >
            {option.gloss}
          </span>
        )}
      </span>
    </button>
  );
});

const SentenceStream = () => {
  const { t } = useTranslation();
  const {
    userLanguage,
    userLearningLanguage,
    browseMode: mapBrowseMode,
    selectedTheme: mapSelectedTheme,
  } = useContext(AppContext);
  const { userWordAssociations } = useAuth();

  const effectiveTarget = getEffectiveTarget(userLanguage, userLearningLanguage);

  // Practice-only state (intentionally zero localStorage writes)
  const [streamLevel, setStreamLevel] = useState('all');
  const [blueprintMode, setBlueprintMode] = useState('auto'); // 'auto' | blueprint.id
  const [activeBlueprintId, setActiveBlueprintId] = useState(() => {
    const avail = getBlueprintsForLevel('all');
    return avail[Math.floor(Math.random() * avail.length)]?.id || 'simple_action';
  });
  const [selectedThemes, setSelectedThemes] = useState([]);
  const [showThemeDrawer, setShowThemeDrawer] = useState(false);
  const [preferSaved, setPreferSaved] = useState(true);
  const [showGlosses, setShowGlosses] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  const [picks, setPicks] = useState({});
  const [editingStepIdx, setEditingStepIdx] = useState(null);
  const [seed, setSeed] = useState(1);
  const [laneSeeds, setLaneSeeds] = useState({});
  const [storyLog, setStoryLog] = useState([]);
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

  // Reset picks when target language changes
  useEffect(() => {
    setPicks({});
    setEditingStepIdx(null);
  }, [effectiveTarget]);

  const availableBlueprints = useMemo(() => getBlueprintsForLevel(streamLevel), [streamLevel]);

  // Keep activeBlueprintId valid when CEFR level or blueprintMode changes
  useEffect(() => {
    if (blueprintMode !== 'auto') {
      setActiveBlueprintId(blueprintMode);
      setPicks({});
      setEditingStepIdx(null);
      return;
    }
    const stillValid = availableBlueprints.some((b) => b.id === activeBlueprintId);
    if (!stillValid && availableBlueprints.length > 0) {
      setActiveBlueprintId(availableBlueprints[0].id);
      setPicks({});
      setEditingStepIdx(null);
    }
  }, [blueprintMode, availableBlueprints, activeBlueprintId]);

  const allWords = useMemo(
    () => getAllWordsForStream(userLanguage, effectiveTarget),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userLanguage, effectiveTarget, langReadyTick]
  );

  const savedWordIds = useMemo(() => {
    const ids = new Set();
    for (const [idStr, assoc] of Object.entries(userWordAssociations || {})) {
      if (isWordMarked(assoc, effectiveTarget)) ids.add(Number(idStr));
    }
    return ids;
  }, [userWordAssociations, effectiveTarget]);

  const activeBlueprint = useMemo(
    () => BLUEPRINTS.find((b) => b.id === activeBlueprintId) || BLUEPRINTS[0],
    [activeBlueprintId]
  );

  const steps = useMemo(
    () => getBlueprintSteps(activeBlueprint.id, effectiveTarget),
    [activeBlueprint.id, effectiveTarget]
  );

  // Determine which step is currently expanded
  const firstUnpickedIdx = useMemo(
    () => steps.findIndex((s) => !picks[s.id]),
    [steps, picks]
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
      savedWordIds,
      preferSaved,
      seed,
      laneSeeds,
    }),
    [allWords, streamLevel, selectedThemes, savedWordIds, preferSaved, seed, laneSeeds]
  );

  const assembled = useMemo(
    () => assembleSentence(activeBlueprint.id, effectiveTarget, picks),
    [activeBlueprint.id, effectiveTarget, picks]
  );

  const stepRefs = useRef({});

  // Smoothly keep the newly expanded river lane visible below the sticky Sentence Bar
  useEffect(() => {
    if (activeStepIdx < 0) return;
    const stepId = steps[activeStepIdx]?.id;
    const el = stepId ? stepRefs.current[stepId] : null;
    if (el && Object.keys(picks).length > 0) {
      const t = setTimeout(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 120);
      return () => clearTimeout(t);
    }
  }, [activeStepIdx, steps, picks]);

  const handleSelectOption = useCallback(
    (step, option) => {
      // Only use base dictionary MP3 when pill matches uninflected base word;
      // otherwise speak the exact inflected text (e.g., "trinke", "einen Kaffee", "im Park")
      const spokenText = option.sepPrefix ? `${option.text} ${option.sepPrefix}` : option.text;
      speakText(
        spokenText,
        effectiveTarget,
        1.0,
        !option.isInflected && option.wordId ? { wordId: option.wordId } : null
      );

      setPicks((prev) =>
        reconcileDependentPicks({ ...prev, [step.id]: option }, step.id, effectiveTarget)
      );
      setEditingStepIdx(null);
    },
    [effectiveTarget]
  );

  const handleNextSentence = useCallback(
    (saveToStory = true) => {
      if (saveToStory && assembled.isComplete && assembled.fullText) {
        setStoryLog((prev) => [
          {
            id: `${Date.now()}_${Math.random()}`,
            text: assembled.fullText,
            gloss: assembled.fullGloss,
            icon: activeBlueprint.icon,
            blueprintTitle: activeBlueprint.shortTitle,
            lang: effectiveTarget,
          },
          ...prev.slice(0, 14),
        ]);
      }

      if (blueprintMode === 'auto' && availableBlueprints.length > 1) {
        const others = availableBlueprints.filter((b) => b.id !== activeBlueprintId);
        const nextBp = others[Math.floor(Math.random() * others.length)];
        setActiveBlueprintId(nextBp.id);
      }

      setPicks({});
      setEditingStepIdx(null);
      setSeed((s) => s + 1);
      setLaneSeeds({});
    },
    [
      assembled.isComplete,
      assembled.fullText,
      assembled.fullGloss,
      activeBlueprint.icon,
      activeBlueprint.shortTitle,
      effectiveTarget,
      blueprintMode,
      availableBlueprints,
      activeBlueprintId,
    ]
  );

  const handleShuffleLane = useCallback((stepId) => {
    setLaneSeeds((prev) => ({ ...prev, [stepId]: (prev[stepId] || 0) + 1 }));
  }, []);

  const handleCopy = useCallback((text, id = 'current') => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  }, []);

  const toggleTheme = (themeId) => {
    setSelectedThemes((prev) =>
      prev.includes(themeId) ? prev.filter((id) => id !== themeId) : [...prev, themeId]
    );
  };

  const grammarNote =
    activeBlueprint.grammarNote?.[effectiveTarget] || activeBlueprint.grammarNote?.en || '';

  return (
    <div className="min-h-dvh pt-16 sm:pt-20 pb-20 px-3 sm:px-6 max-w-5xl mx-auto">
      {/* Compact Header & Controls */}
      <div className="mb-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white flex items-center gap-2">
              <span>🌊</span>
              <span>{t('stream.title', 'Sentence Stream')}</span>
              <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-200 border border-amber-300/30">
                {effectiveTarget.toUpperCase()}
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300/85 mt-0.5">
              {t(
                'stream.subtitle',
                'Hop across drifting word currents to build real sentences and absorb grammar naturally.'
              )}
            </p>
          </div>

          {/* Quick Utility Toggles */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setPreferSaved((v) => !v)}
              title="Prioritize your highlighted & doodled words"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                preferSaved
                  ? 'bg-amber-400/20 border-amber-300/45 text-amber-100'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              <FaStar className="text-[11px]" />
              <span className="hidden sm:inline">{t('stream.savedFirst', 'Saved first')}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowGlosses((v) => !v)}
              title="Show or hide native translations"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                showGlosses
                  ? 'bg-white/10 border-white/20 text-white'
                  : 'bg-indigo-500/25 border-indigo-400/45 text-indigo-100'
              }`}
            >
              {showGlosses ? <FaEye className="text-[11px]" /> : <FaEyeSlash className="text-[11px]" />}
              <span>{showGlosses ? t('stream.glossesOn', 'Hints') : t('stream.blindMode', 'Challenge')}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPaused((v) => !v)}
              title="Pause or resume river drift"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                isPaused
                  ? 'bg-rose-500/25 border-rose-400/45 text-rose-100'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {isPaused ? <FaPlay className="text-[10px]" /> : <FaPause className="text-[10px]" />}
              <span className="hidden sm:inline">
                {isPaused ? t('stream.resume', 'Resume') : t('stream.pause', 'Pause')}
              </span>
            </button>
          </div>
        </div>

        {/* Filter Bar: Blueprint Dropdown + CEFR Pills + Theme Drawer Toggle */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-950/55 border border-white/10 rounded-2xl p-2 sm:p-2.5 backdrop-blur-md">
          {/* Blueprint Dropdown */}
          <select
            value={blueprintMode}
            onChange={(e) => setBlueprintMode(e.target.value)}
            aria-label="Sentence structure blueprint"
            className="bg-slate-900/90 border border-white/15 rounded-xl px-3 py-1.5 text-xs sm:text-sm font-semibold text-white focus:outline-none focus:border-amber-300/60 max-w-full sm:max-w-[260px]"
          >
            <option value="auto">
              {t('stream.mixForLevel', {
                level: streamLevel.toUpperCase(),
                count: availableBlueprints.length,
                defaultValue: `🎲 Mix for ${streamLevel.toUpperCase()} (${availableBlueprints.length} patterns)`,
              })}
            </option>
            {LEVEL_GROUPS.map((grp) => (
              <optgroup key={grp.id} label={grp.label}>
                {BLUEPRINTS.filter((b) => b.minLevel === grp.id).map((bp) => (
                  <option key={bp.id} value={bp.id}>
                    {bp.icon} {t(`stream.blueprints.${bp.id}`, bp.title)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          {/* CEFR Level Pills (All + A1–C2) */}
          <div className="flex items-center bg-white/5 border border-white/10 rounded-xl p-0.5">
            {['all', ...CEFR_ORDER].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setStreamLevel(lvl)}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold uppercase transition-colors ${
                  streamLevel === lvl
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {lvl === 'all' ? 'All' : lvl}
              </button>
            ))}
          </div>

          {/* 1-tap Map Theme Bridge when user was wandering a Theme on the Map */}
          {mapBrowseMode === 'theme' &&
            mapSelectedTheme &&
            !selectedThemes.includes(mapSelectedTheme) && (() => {
              const mapTh = THEMES.find((th) => th.id === mapSelectedTheme);
              if (!mapTh) return null;
              return (
                <button
                  type="button"
                  onClick={() => setSelectedThemes([mapSelectedTheme])}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-300/15 hover:bg-amber-300/25 border border-amber-300/35 text-xs font-semibold text-amber-100 transition-colors"
                >
                  <span>{mapTh.icon}</span>
                  <span>{t(`themes.${mapTh.id}`, mapTh.id)}</span>
                </button>
              );
            })()}

          {/* Theme Filter Button */}
          <button
            type="button"
            onClick={() => setShowThemeDrawer((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ml-auto ${
              selectedThemes.length > 0 || showThemeDrawer
                ? 'bg-fuchsia-500/20 border-fuchsia-300/45 text-fuchsia-100'
                : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
            }`}
          >
            <FaSliders className="text-[11px]" />
            <span>
              {selectedThemes.length > 0
                ? t('stream.themeCount', { count: selectedThemes.length })
                : t('stream.themes', 'Themes')}
            </span>
          </button>
        </div>

        {/* Smoothly Collapsible Multi-Theme Picker */}
        <div className="stream-collapse" data-open={showThemeDrawer ? 'true' : 'false'}>
          <div className="stream-collapse-inner">
            <div className="bg-slate-950/65 border border-white/10 rounded-2xl p-3 backdrop-blur-md">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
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
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
                        active
                          ? 'bg-amber-300 text-slate-950 border-amber-200 shadow-sm'
                          : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      <span>{th.icon}</span>
                      <span>{t(`themes.${th.id}`, th.id)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Live Sentence Composer Bar */}
      <div className="sticky top-[56px] sm:top-[64px] z-20 mb-5 rounded-3xl bg-gradient-to-br from-[#2a1529]/95 via-[#18132c]/95 to-[#121629]/95 border border-amber-200/25 shadow-2xl shadow-black/50 backdrop-blur-xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-lg">{activeBlueprint.icon}</span>
            <span className="text-xs sm:text-sm font-bold text-amber-200 truncate">
              {t(`stream.blueprints.${activeBlueprint.id}`, activeBlueprint.title)}
            </span>
            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-md bg-white/10 text-slate-200">
              {activeBlueprint.minLevel}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {Object.keys(picks).length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setPicks({});
                  setEditingStepIdx(null);
                }}
                title="Reset sentence"
                className="p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 hover:text-white transition-colors"
              >
                <FaRotateLeft className="text-xs" />
              </button>
            )}
            <button
              type="button"
              disabled={!assembled.fullText}
              onClick={() => speakText(assembled.fullText, effectiveTarget, 1.0)}
              title={t('stream.listen', 'Listen')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 border border-white/15 text-xs font-bold text-white transition-colors"
            >
              <FaVolumeHigh className="text-xs text-amber-300" />
              <span className="hidden sm:inline">{t('stream.listen', 'Listen')}</span>
            </button>
            <button
              type="button"
              disabled={!assembled.fullText}
              onClick={() => speakText(assembled.fullText, effectiveTarget, 0.72)}
              title="Slow playback"
              className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 border border-white/15 text-xs font-bold text-white transition-colors"
            >
              🐢
            </button>
            {assembled.isComplete && (
              <>
                <button
                  type="button"
                  onClick={() => handleCopy(assembled.fullText, 'current')}
                  title="Copy sentence"
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs text-white transition-colors"
                >
                  {copiedId === 'current' ? (
                    <FaCheck className="text-emerald-300" />
                  ) : (
                    <FaCopy />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleNextSentence(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-slate-950 text-xs font-extrabold shadow-md shadow-amber-500/20 transition-all active:scale-95"
                >
                  <span>{t('stream.next', 'Next')}</span>
                  <FaArrowRight className="text-[11px]" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Live Sentence Tokens */}
        <div className="flex flex-wrap items-baseline gap-1.5 sm:gap-2 min-h-[2.5rem] py-1">
          {assembled.tokens.map((tok, idx) => {
            if (tok.placeholder) {
              const stepIdx = steps.findIndex((s) => s.id === tok.id);
              const isCurrent = stepIdx === activeStepIdx;
              return (
                <button
                  key={`${tok.id}_${idx}`}
                  type="button"
                  onClick={() => stepIdx >= 0 && setEditingStepIdx(stepIdx)}
                  className={`px-2.5 py-1 rounded-xl border border-dashed text-xs sm:text-sm font-semibold transition-all ${
                    isCurrent
                      ? 'border-amber-300/80 bg-amber-300/15 text-amber-200 animate-pulse'
                      : 'border-white/20 bg-white/5 text-slate-400 hover:border-white/40'
                  }`}
                >
                  {tok.placeholder}
                </button>
              );
            }

            const stepIdx = steps.findIndex((s) => s.id === tok.id);
            const display =
              idx === 0 && effectiveTarget !== 'ja' && tok.text
                ? tok.text[0].toUpperCase() + tok.text.slice(1)
                : tok.text;

            return (
              <button
                key={`${tok.id}_${tok.text}_${idx}`}
                type="button"
                disabled={tok.fixed}
                onClick={() => stepIdx >= 0 && setEditingStepIdx(stepIdx)}
                className={`stream-token-pop px-2.5 py-1 rounded-xl text-base sm:text-xl font-extrabold tracking-tight transition-colors ${
                  tok.fixed
                    ? 'text-amber-200/95 bg-transparent px-1 cursor-default'
                    : tok.highlight
                    ? 'bg-amber-300/20 text-amber-100 border border-amber-300/45 hover:bg-amber-300/30'
                    : 'bg-white/10 text-white border border-white/15 hover:bg-white/20'
                }`}
              >
                {display}
              </button>
            );
          })}
          {assembled.isComplete && (
            <span className="text-xl font-extrabold text-amber-200">{assembled.punct}</span>
          )}
        </div>

        {/* Native Gloss + Active Grammar Insight */}
        {showGlosses && assembled.fullGloss && (
          <p className="text-xs sm:text-sm text-slate-300/90 mt-1">{assembled.fullGloss}</p>
        )}

        <div className="mt-2.5 pt-2.5 border-t border-white/10 flex flex-wrap items-center gap-2">
          <span className="text-[11px] sm:text-xs text-amber-100/85 leading-snug">
            💡 {grammarNote}
          </span>
          {assembled.grammarNotes.map((note) => (
            <span
              key={note}
              className="text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-400/15 text-emerald-200 border border-emerald-300/30"
            >
              ✓ {note}
            </span>
          ))}
        </div>
      </div>

      {/* The River: Stepping-Stone Steps (Expanded Multi-Row Active vs Collapsed Frozen Pick) */}
      <div className="flex flex-col gap-3">
        {steps.map((step, idx) => {
          const chosen = picks[step.id];
          const isExpanded = idx === activeStepIdx;
          const isCompleted = Boolean(chosen) && !isExpanded;
          const isUpcoming = !chosen && !isExpanded;

          const options = isExpanded ? step.getOptions(picks, streamCtx) : [];
          const rowCount = step.closedClass ? 1 : options.length > 16 ? 3 : options.length > 8 ? 2 : 1;
          const rows = isExpanded ? splitIntoRows(options, rowCount) : [];
          const chosenAssoc = chosen?.wordId ? userWordAssociations?.[chosen.wordId] : null;
          const chosenBg = hasColor(chosenAssoc?.highlightColor) ? chosenAssoc.highlightColor : null;

          return (
            <section
              key={`${activeBlueprint.id}_${step.id}`}
              ref={(el) => {
                stepRefs.current[step.id] = el;
              }}
              className={`scroll-mt-44 rounded-3xl border transition-all duration-300 ${
                isExpanded
                  ? 'bg-slate-950/65 border-amber-300/45 shadow-xl shadow-black/40'
                  : isCompleted
                  ? 'bg-slate-900/55 border-emerald-400/25 hover:border-emerald-300/45'
                  : 'bg-slate-950/35 border-white/10 opacity-65'
              }`}
            >
              {/* Step Header / Collapsed Frozen Row */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (isCompleted) setEditingStepIdx(idx);
                  else if (isExpanded && chosen) setEditingStepIdx(null);
                  else if (isUpcoming && idx <= firstUnpickedIdx) setEditingStepIdx(idx);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (isCompleted) setEditingStepIdx(idx);
                    else if (isExpanded && chosen) setEditingStepIdx(null);
                  }
                }}
                className={`px-4 py-3 flex items-center justify-between gap-2 ${
                  isCompleted || (isExpanded && chosen) ? 'cursor-pointer' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-extrabold inline-flex items-center justify-center shrink-0 ${
                      isCompleted
                        ? 'bg-emerald-400/25 text-emerald-200 border border-emerald-300/40'
                        : isExpanded
                        ? 'bg-amber-300 text-slate-950'
                        : 'bg-white/10 text-slate-400'
                    }`}
                  >
                    {isCompleted ? '✓' : idx + 1}
                  </span>

                  <span className="text-xs sm:text-sm font-bold text-white">{step.label}</span>

                  <span className="text-[10px] sm:text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/8 text-slate-300 border border-white/10">
                    {step.grammarTag}
                  </span>

                  {/* Frozen Chosen Stepping Stone Pill (when collapsed) */}
                  {isCompleted && chosen && (
                    <span
                      style={chosenBg ? { backgroundColor: chosenBg } : undefined}
                      className={`stream-token-pop inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs sm:text-sm font-extrabold border ${
                        chosenBg
                          ? 'text-slate-950 border-white/60'
                          : 'bg-amber-300/20 text-amber-100 border-amber-300/40'
                      }`}
                    >
                      {hasDoodle(chosenAssoc?.doodle) ? (
                        <DoodleSvg doodle={chosenAssoc.doodle} className="w-5 h-5" />
                      ) : chosenAssoc?.emoji ? (
                        <span>{chosenAssoc.emoji}</span>
                      ) : null}
                      <span>{chosen.text}</span>
                      {showGlosses && chosen.gloss && (
                        <span
                          className={`text-[11px] font-medium ${
                            chosenBg ? 'text-slate-700' : 'text-amber-200/80'
                          }`}
                        >
                          · {chosen.gloss}
                        </span>
                      )}
                    </span>
                  )}
                </div>

                {/* Right-side Lane Actions */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {isCompleted && (
                    <span className="text-[11px] font-semibold text-slate-400 hover:text-white">
                      {t('stream.change', 'Change')}
                    </span>
                  )}
                  {isExpanded && !step.closedClass && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleShuffleLane(step.id);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors"
                    >
                      <FaShuffle className="text-[11px] text-amber-300" />
                      <span>{t('stream.freshWords', 'Fresh words')}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Smoothly Expanding / Collapsing Multi-Row Drifting River */}
              <div className="stream-collapse" data-open={isExpanded ? 'true' : 'false'}>
                <div className="stream-collapse-inner">
                  <div className="px-2 sm:px-3 pb-4 pt-1">
                    {step.closedClass ? (
                      /* Closed-class options (Pronouns, Modals, Question Words): clean centered wrap */
                      <div className="flex flex-wrap items-center justify-center gap-2 px-2 py-1">
                        {options.map((opt, optIdx) => (
                          <StreamWordPill
                            key={`${step.id}_${opt.key}`}
                            option={opt}
                            assoc={opt.wordId ? userWordAssociations?.[opt.wordId] : null}
                            showGloss={showGlosses}
                            isSelected={chosen?.key === opt.key}
                            onSelect={(o) => handleSelectOption(step, o)}
                            fadeDelayMs={Math.min(optIdx * 28, 220)}
                          />
                        ))}
                      </div>
                    ) : (
                      /* Open-class options (Nouns, Verbs, Adjectives): 2-3 gently drifting alternating river rows! */
                      <div
                        className={`flex flex-col gap-2.5 ${isPaused ? 'stream-paused' : ''}`}
                      >
                        {rows.map((rowItems, rIdx) => {
                          const driftRight = rIdx % 2 === 1;
                          const minHalf = 14;
                          const repeatTimes = Math.max(1, Math.ceil(minHalf / rowItems.length));
                          const half = [];
                          for (let k = 0; k < repeatTimes; k += 1) {
                            half.push(...rowItems);
                          }
                          const loopItems = [...half, ...half];
                          const durationSec = Math.max(36, half.length * 4.2 + rIdx * 4);
                          return (
                            <div
                              key={`${step.id}_row_${rIdx}_${laneSeeds[step.id] || 0}`}
                              className="stream-row-wrap stream-marquee-mask overflow-x-auto no-scrollbar pt-3 pb-1.5"
                            >
                              <div
                                style={{ '--stream-duration': `${durationSec}s` }}
                                className={`${
                                  driftRight ? 'stream-track-right' : 'stream-track-left'
                                } gap-4 pr-4 items-center`}
                              >
                                {loopItems.map((opt, i) => (
                                  <StreamWordPill
                                    key={`${opt.key}_${i}`}
                                    option={opt}
                                    assoc={opt.wordId ? userWordAssociations?.[opt.wordId] : null}
                                    showGloss={showGlosses}
                                    isSelected={chosen?.key === opt.key}
                                    onSelect={(o) => handleSelectOption(step, o)}
                                    fadeDelayMs={i < rowItems.length ? Math.min(i * 25, 220) : 0}
                                  />
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Completion Banner when all steps picked */}
      {assembled.isComplete && (
        <div className="stream-fade-in mt-5 rounded-3xl bg-gradient-to-r from-emerald-500/15 via-amber-400/15 to-fuchsia-500/15 border border-amber-300/35 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-extrabold text-amber-200">
              {t('stream.completeTitle', '✨ Sentence complete!')}
            </p>
            <p className="text-xs text-slate-300">
              {t(
                'stream.completeSubtitle',
                'Tap any collapsed step above to swap a word, or hop into the next sentence.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleNextSentence(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-gradient-to-r from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold shadow-lg shadow-amber-500/20 transition-all active:scale-95"
          >
            <span>{t('stream.nextSentence', 'Next Sentence')}</span>
            <FaArrowRight />
          </button>
        </div>
      )}

      {/* Session Story Log (ephemeral — zero localStorage) */}
      {storyLog.length > 0 && (
        <div className="mt-8 rounded-3xl bg-slate-950/55 border border-white/10 p-4 sm:p-5 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-amber-200">
              {t('stream.sessionStory', {
                count: storyLog.length,
                defaultValue: `📖 Session Story (${storyLog.length})`,
              })}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    storyLog
                      .slice()
                      .reverse()
                      .map((s) => s.text)
                      .join(' '),
                    'story'
                  )
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors"
              >
                {copiedId === 'story' ? <FaCheck className="text-emerald-300" /> : <FaCopy />}
                <span>{t('stream.copyStory', 'Copy Story')}</span>
              </button>
              <button
                type="button"
                onClick={() => setStoryLog([])}
                className="text-xs text-slate-400 hover:text-white"
              >
                {t('stream.clear', 'Clear')}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {storyLog.map((entry) => (
              <div
                key={entry.id}
                className="stream-fade-in flex items-center justify-between gap-3 rounded-2xl bg-white/5 border border-white/8 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-bold text-white">
                    <span className="mr-1.5">{entry.icon}</span>
                    {entry.text}
                  </p>
                  {showGlosses && entry.gloss && (
                    <p className="text-xs text-slate-400 truncate">{entry.gloss}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => speakText(entry.text, entry.lang, 1.0)}
                  className="p-2 rounded-xl bg-white/8 hover:bg-white/15 text-amber-200 shrink-0 transition-colors"
                  title="Read aloud"
                >
                  <FaVolumeHigh className="text-xs" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SentenceStream;
