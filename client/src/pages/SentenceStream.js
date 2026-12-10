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
      className={`stream-fade-in group relative shrink-0 inline-flex items-center justify-center min-w-[5.25rem] text-center ${
        hasMain ? 'ml-2 pl-5 pr-3.5 sm:pl-5 sm:pr-4' : 'px-3.5 sm:px-4'
      } py-2 sm:py-2.5 rounded-full border transition-all duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer select-none ${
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

const HERO_SENTENCES = {
  de: [
    ['Ich', 'trinke', 'einen Kaffee'],
    ['Die Katze', 'sieht', 'einen Vogel'],
    ['Wir', 'kaufen', 'frisches Brot'],
    ['Der Freund', 'liest', 'ein Buch'],
    ['Sie', 'hört', 'schöne Musik'],
  ],
  en: [
    ['I', 'drink', 'warm coffee'],
    ['The cat', 'watches', 'a bird'],
    ['We', 'bake', 'fresh bread'],
    ['My friend', 'reads', 'a book'],
    ['She', 'loves', 'quiet music'],
  ],
  fr: [
    ['Je', 'bois', 'un café'],
    ['Le chat', 'regarde', 'un oiseau'],
    ['Nous', 'achetons', 'du pain'],
    ['Mon ami', 'lit', 'un livre'],
    ['Elle', 'écoute', 'la musique'],
  ],
  es: [
    ['Yo', 'bebo', 'un café'],
    ['El gato', 'mira', 'un pájaro'],
    ['Nosotros', 'compramos', 'pan fresco'],
    ['Mi amigo', 'lee', 'un libro'],
    ['Ella', 'escucha', 'música'],
  ],
  it: [
    ['Io', 'bevo', 'un caffè'],
    ['Il gatto', 'guarda', 'un uccello'],
    ['Noi', 'compriamo', 'pane fresco'],
    ['Il mio amico', 'legge', 'un libro'],
    ['Lei', 'ascolta', 'la musica'],
  ],
  pt: [
    ['Eu', 'bebo', 'um café'],
    ['O gato', 'observa', 'um pássaro'],
    ['Nós', 'compramos', 'pão fresco'],
    ['Meu amigo', 'lê', 'um livro'],
    ['Ela', 'ouve', 'música'],
  ],
  ja: [
    ['私は', 'コーヒーを', '飲みます'],
    ['猫は', '鳥を', '見ます'],
    ['友達は', '本を', '読みます'],
    ['私たちは', 'パンを', '買います'],
    ['彼女は', '音楽を', '聴きます'],
  ],
};

const SentenceStream = () => {
  const { t } = useTranslation();
  const { userLanguage, userLearningLanguage } = useContext(AppContext);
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
  const [pausedLanes, setPausedLanes] = useState({});

  const [picks, setPicks] = useState({});
  const [editingStepIdx, setEditingStepIdx] = useState(null);
  const [seed, setSeed] = useState(1);
  const [laneSeeds, setLaneSeeds] = useState({});
  const [storyLog, setStoryLog] = useState([]);
  const [copiedId, setCopiedId] = useState(null);
  const [langReadyTick, setLangReadyTick] = useState(0);
  const [heroIdx, setHeroIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setHeroIdx((i) => (i + 1) % 5);
    }, 2600);
    return () => clearInterval(id);
  }, []);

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

  const toggleLanePause = (stepId) => {
    setPausedLanes((prev) => ({ ...prev, [stepId]: !prev[stepId] }));
  };

  const heroTriples = HERO_SENTENCES[effectiveTarget] || HERO_SENTENCES.de;

  return (
    <div className="min-h-dvh pt-[calc(env(safe-area-inset-top)+4rem)] sm:pt-20 pb-[calc(env(safe-area-inset-bottom)+5.5rem)] lg:pb-24 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-6 max-w-5xl mx-auto">
      {/* Compact 3-Row Animated Sentence River Preview — visually illustrates picking 1 word per current */}
      <div
        aria-hidden="true"
        className="w-full max-w-md mx-auto mb-3 space-y-1 overflow-hidden pointer-events-none select-none"
      >
        {[0, 1, 2].map((colIdx) => {
          const driftRight = colIdx === 1;
          const baseItems = heroTriples.map((triple, sIdx) => ({
            text: triple[colIdx],
            sIdx,
          }));
          const half = [...baseItems, ...baseItems, ...baseItems];
          const loopItems = [...half, ...half];
          const durationSec = 42 + colIdx * 6;
          return (
            <div
              key={`stream_hero_row_${colIdx}`}
              className="stream-row-wrap atlas-marquee-mask overflow-hidden"
            >
              <div
                style={{ '--stream-duration': `${durationSec}s` }}
                className={`${
                  driftRight ? 'stream-track-right' : 'stream-track-left'
                } gap-1.5 pr-1.5 items-center`}
              >
                {loopItems.map((item, i) => {
                  const isLit = item.sIdx === heroIdx;
                  return (
                    <span
                      key={`${colIdx}_${i}`}
                      className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] leading-tight font-semibold border transition-all duration-700 whitespace-nowrap ${
                        isLit
                          ? 'bg-amber-300/20 border-amber-300/60 text-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.28)]'
                          : 'bg-white/[0.025] border-white/[0.07] text-slate-400/65'
                      }`}
                    >
                      {item.text}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Compact Stream Header & Utility Toggles */}
      <div className="mb-3.5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white">
              🌊 {t('stream.title', 'Sentence Stream')}
            </h1>
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-amber-300/80">
              {effectiveTarget.toUpperCase()}
            </span>
          </div>

          {/* Quick Utility Toggles — Always clear on mobile */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setPreferSaved((v) => !v)}
              title="Prioritize your highlighted & doodled words"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors active:scale-95 ${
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
              title="Show or hide native translations"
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
        </div>

        {/* Unboxed Filter Strip: Blueprint Dropdown + CEFR Pills + Theme Toggle */}
        <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-white/10">
          {/* Blueprint Dropdown */}
          <select
            value={blueprintMode}
            onChange={(e) => setBlueprintMode(e.target.value)}
            aria-label="Sentence structure blueprint"
            className="bg-white/[0.06] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-semibold text-white focus:outline-none focus:border-amber-300/60 max-w-full sm:max-w-[260px]"
          >
            <option value="auto" className="bg-slate-950 text-white">
              {t('stream.mixForLevel', {
                level: streamLevel.toUpperCase(),
                count: availableBlueprints.length,
                defaultValue: `🎲 Mix for ${streamLevel.toUpperCase()} (${availableBlueprints.length} patterns)`,
              })}
            </option>
            {LEVEL_GROUPS.map((grp) => (
              <optgroup key={grp.id} label={grp.label} className="bg-slate-950 text-slate-300">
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
                {lvl === 'all' ? 'All' : lvl}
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
                : 'bg-white/[0.06] text-slate-200 hover:bg-white/10'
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

        {/* Smoothly Collapsible Multi-Theme Picker (unboxed subtle band) */}
        <div className="stream-collapse" data-open={showThemeDrawer ? 'true' : 'false'}>
          <div className="stream-collapse-inner">
            <div className="pt-2 pb-3 border-t border-white/10">
              <div className="flex items-center justify-between mb-2.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
                  {t('stream.themeDrawerHint', 'Optional Theme Focus (essentials stay mixed in)')}
                </span>
                {selectedThemes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedThemes([])}
                    className="text-xs text-amber-200 hover:text-white inline-flex items-center gap-1"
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
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-all ${
                        active
                          ? 'bg-amber-300 text-slate-950 shadow-sm'
                          : 'bg-white/[0.06] text-slate-200 hover:bg-white/12'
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

      {/* Sticky Live Sentence Builder Stage — Unmistakable Fill-in-the-Blank Focal Point */}
      <div className="sticky top-[calc(env(safe-area-inset-top)+3.35rem)] sm:top-[64px] z-20 mb-5 -mx-3 sm:-mx-6 px-4 sm:px-6 py-4 bg-gradient-to-r from-[rgb(var(--ww-bar-from)/0.88)] via-[rgb(var(--ww-bar-via)/0.82)] to-[rgb(var(--ww-bar-to)/0.88)] border-y border-amber-300/35 shadow-2xl shadow-black/45 backdrop-blur-xl">
        {/* Stage Header: "YOUR SENTENCE" + Step Pips + Pattern + Audio/Actions */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300 font-bold">
              Your Sentence
            </span>
            {/* Visual Step Progress Pips */}
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              {steps.map((s, sIdx) => {
                const filled = Boolean(picks[s.id]);
                const current = sIdx === activeStepIdx;
                return (
                  <span
                    key={s.id}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      filled
                        ? 'w-3 bg-emerald-400'
                        : current
                        ? 'w-4 bg-amber-300'
                        : 'w-1.5 bg-white/25'
                    }`}
                  />
                );
              })}
            </span>
            <span className="hidden sm:inline text-white/25">·</span>
            <span className="hidden sm:inline text-xs font-semibold text-slate-200/90 truncate">
              {activeBlueprint.icon}{' '}
              {t(`stream.blueprints.${activeBlueprint.id}`, activeBlueprint.title)}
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
                className="p-2 rounded-lg bg-white/[0.08] hover:bg-white/15 text-slate-300 hover:text-white active:scale-95 transition-all"
              >
                <FaRotateLeft className="text-xs" />
              </button>
            )}
            <button
              type="button"
              disabled={!assembled.fullText}
              onClick={() => speakText(assembled.fullText, effectiveTarget, 1.0)}
              title={t('stream.listen', 'Listen')}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 text-xs font-bold text-white active:scale-95 transition-all"
            >
              <FaVolumeHigh className="text-xs text-amber-300" />
              <span className="hidden sm:inline">{t('stream.listen', 'Listen')}</span>
            </button>
            <button
              type="button"
              disabled={!assembled.fullText}
              onClick={() => speakText(assembled.fullText, effectiveTarget, 0.72)}
              title="Slow playback"
              className="px-2 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 text-xs font-bold text-white active:scale-95 transition-all"
            >
              🐢
            </button>
            {assembled.isComplete && (
              <>
                <button
                  type="button"
                  onClick={() => handleCopy(assembled.fullText, 'current')}
                  title="Copy sentence"
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-white active:scale-95 transition-all"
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-slate-950 text-xs font-extrabold shadow-md shadow-amber-500/20 transition-all active:scale-95"
                >
                  <span>{t('stream.next', 'Next')}</span>
                  <FaArrowRight className="text-[11px]" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Expressive Fill-in-the-Blank Sentence Line */}
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-2 min-h-[3rem] py-1">
          {assembled.tokens.map((tok, idx) => {
            if (tok.placeholder) {
              const stepIdx = steps.findIndex((s) => s.id === tok.id);
              const isCurrent = stepIdx === activeStepIdx;
              return (
                <button
                  key={`${tok.id}_${idx}`}
                  type="button"
                  onClick={() => stepIdx >= 0 && setEditingStepIdx(stepIdx)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border-b-2 text-sm sm:text-base font-bold transition-all ${
                    isCurrent
                      ? 'border-amber-300 bg-amber-300/18 text-amber-200 shadow-sm shadow-amber-500/15'
                      : 'border-dashed border-white/30 bg-white/[0.04] text-slate-300/75 hover:border-white/50 hover:text-white'
                  }`}
                >
                  {isCurrent && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-pulse" />
                  )}
                  <span>{tok.placeholder}</span>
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
                className={`stream-token-pop px-2 py-0.5 rounded-lg text-xl sm:text-3xl font-extrabold tracking-tight transition-colors ${
                  tok.fixed
                    ? 'text-amber-200/95 bg-transparent px-0.5 cursor-default'
                    : tok.highlight
                    ? 'bg-amber-300/18 text-amber-100 hover:bg-amber-300/28'
                    : 'bg-white/[0.09] text-white hover:bg-white/15'
                }`}
              >
                {display}
              </button>
            );
          })}
          {assembled.isComplete && (
            <span className="text-2xl sm:text-3xl font-extrabold text-amber-200">
              {assembled.punct}
            </span>
          )}
        </div>

        {/* Native Gloss + Active Grammar Insight */}
        {showGlosses && assembled.fullGloss && (
          <p className="text-xs sm:text-sm text-slate-200/85 mt-1">{assembled.fullGloss}</p>
        )}

        <div className="mt-2.5 pt-2 border-t border-white/10 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-[11px] sm:text-xs text-amber-100/85 leading-snug">
            💡 {grammarNote}
          </span>
          {assembled.grammarNotes.map((note) => (
            <span
              key={note}
              className="font-mono text-[10px] sm:text-[11px] font-semibold text-emerald-300/95"
            >
              ✓ {note}
            </span>
          ))}
        </div>
      </div>

      {/* The River: Open-Canvas Stepping-Stone Steps */}
      <div className="divide-y divide-white/10">
        {steps.map((step, idx) => {
          const chosen = picks[step.id];
          const isExpanded = idx === activeStepIdx;
          const isCompleted = Boolean(chosen) && !isExpanded;
          const isUpcoming = !chosen && !isExpanded;

          const options = isExpanded ? step.getOptions(picks, streamCtx) : [];
          const driftOptions =
            isExpanded && step.getDriftOptions ? step.getDriftOptions(picks, streamCtx) : [];
          const hasDriftRiver = (!step.closedClass && options.length > 0) || driftOptions.length > 0;
          const isLanePaused = Boolean(pausedLanes[step.id]);

          const rowCount = step.closedClass
            ? 1
            : options.length > 16
            ? 3
            : options.length > 8
            ? 2
            : 1;
          const rows = isExpanded
            ? step.closedClass
              ? driftOptions.length > 0
                ? [driftOptions]
                : []
              : splitIntoRows(options, rowCount)
            : [];
          const chosenAssoc = chosen?.wordId ? userWordAssociations?.[chosen.wordId] : null;
          const chosenBg = hasColor(chosenAssoc?.highlightColor) ? chosenAssoc.highlightColor : null;

          return (
            <section
              key={`${activeBlueprint.id}_${step.id}`}
              ref={(el) => {
                stepRefs.current[step.id] = el;
              }}
              className={`scroll-mt-44 py-3 transition-opacity duration-300 ${
                isUpcoming ? 'opacity-45' : 'opacity-100'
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
                className={`py-1 flex items-center justify-between gap-2.5 ${
                  isCompleted || (isExpanded && chosen) ? 'cursor-pointer group' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
                  <span
                    className={`font-mono text-sm font-semibold tabular-nums w-6 shrink-0 ${
                      isCompleted
                        ? 'text-emerald-300'
                        : isExpanded
                        ? 'text-amber-300'
                        : 'text-slate-500'
                    }`}
                  >
                    {isCompleted ? '✓' : `0${idx + 1}`}
                  </span>

                  <span
                    className={`text-sm sm:text-base font-bold tracking-tight ${
                      isExpanded ? 'text-white' : 'text-slate-200'
                    }`}
                  >
                    {step.label}
                  </span>

                  <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-slate-400">
                    · {step.grammarTag}
                  </span>

                  {/* Frozen Chosen Stepping Stone Pill (when collapsed) */}
                  {isCompleted && chosen && (
                    <span
                      style={chosenBg ? { backgroundColor: chosenBg } : undefined}
                      className={`stream-token-pop inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold border ${
                        chosenBg
                          ? 'text-slate-950 border-white/60'
                          : 'bg-amber-300/15 text-amber-100 border-amber-300/35'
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

                {/* Right-side Per-River Actions: Change (collapsed) OR Pause + Fresh Words (expanded river) */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {isCompleted && (
                    <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400 group-hover:text-amber-200 transition-colors">
                      {t('stream.change', 'Change')}
                    </span>
                  )}
                  {isExpanded && hasDriftRiver && (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleLanePause(step.id);
                        }}
                        title={isLanePaused ? 'Resume river' : 'Pause river'}
                        aria-label={isLanePaused ? 'Resume river' : 'Pause river'}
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
                    </>
                  )}
                </div>
              </div>

              {/* Smoothly Expanding / Collapsing Multi-Row Drifting River Directly on Canvas */}
              <div className="stream-collapse" data-open={isExpanded ? 'true' : 'false'}>
                <div className="stream-collapse-inner">
                  <div className="pt-2 pb-2.5 -mx-2 sm:-mx-4 space-y-2.5">
                    {/* Static Closed-Class Options (Pronouns, Modals, Question Words) */}
                    {step.closedClass && (
                      <div className="flex flex-wrap items-center justify-center gap-1.5 px-2 py-1">
                        {options.map((opt, optIdx) => (
                          <StreamWordPill
                            key={`${step.id}_${opt.key}`}
                            option={opt}
                            assoc={opt.wordId ? userWordAssociations?.[opt.wordId] : null}
                            showGloss={showGlosses}
                            isSelected={chosen?.key === opt.key}
                            onSelect={(o) => handleSelectOption(step, o)}
                            fadeDelayMs={Math.min(optIdx * 24, 180)}
                          />
                        ))}
                      </div>
                    )}

                    {/* Drifting River Rows (open-class nouns/verbs/adjs OR animate people/animal subjects under Who?) */}
                    {rows.length > 0 && (
                      <div
                        className={`flex flex-col gap-1.5 ${isLanePaused ? 'stream-paused' : ''}`}
                      >
                        {step.closedClass && (
                          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400/80 text-center">
                            or pick a person / animal
                          </p>
                        )}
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
                              className="stream-row-wrap stream-marquee-mask overflow-x-auto no-scrollbar pt-2.5 pb-1"
                            >
                              <div
                                style={{ '--stream-duration': `${durationSec}s` }}
                                className={`${
                                  driftRight ? 'stream-track-right' : 'stream-track-left'
                                } gap-2.5 pr-2.5 items-center`}
                              >
                                {loopItems.map((opt, i) => (
                                  <StreamWordPill
                                    key={`${opt.key}_${i}`}
                                    option={opt}
                                    assoc={opt.wordId ? userWordAssociations?.[opt.wordId] : null}
                                    showGloss={showGlosses}
                                    isSelected={chosen?.key === opt.key}
                                    onSelect={(o) => handleSelectOption(step, o)}
                                    fadeDelayMs={i < rowItems.length ? Math.min(i * 22, 180) : 0}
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

      {/* Completion Strip — Clean Left-Accented Callout */}
      {assembled.isComplete && (
        <div className="stream-fade-in mt-6 border-l-2 border-amber-300 bg-amber-300/[0.06] pl-4 pr-3 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-extrabold text-amber-200">
              {t('stream.completeTitle', '✨ Sentence complete!')}
            </p>
            <p className="text-xs text-slate-300/90 mt-0.5">
              {t(
                'stream.completeSubtitle',
                'Tap any collapsed step above to swap a word, or hop into the next sentence.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleNextSentence(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold shadow-lg shadow-amber-500/20 transition-all active:scale-95"
          >
            <span>{t('stream.nextSentence', 'Next Sentence')}</span>
            <FaArrowRight />
          </button>
        </div>
      )}

      {/* Session Story Log — Ruled Editorial Journal (ephemeral — zero localStorage) */}
      {storyLog.length > 0 && (
        <section className="mt-12 pt-6 border-t border-white/10">
          <div className="flex items-end justify-between gap-3 mb-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-300/80">
                📖 Journal · {storyLog.length}
              </p>
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white mt-0.5">
                {t('stream.sessionStory', {
                  count: storyLog.length,
                  defaultValue: `Session Story (${storyLog.length})`,
                })}
              </h2>
            </div>
            <div className="flex items-center gap-3 text-xs">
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
                className="inline-flex items-center gap-1.5 font-semibold text-amber-200 hover:text-white transition-colors"
              >
                {copiedId === 'story' ? <FaCheck className="text-emerald-300" /> : <FaCopy />}
                <span>{t('stream.copyStory', 'Copy Story')}</span>
              </button>
              <button
                type="button"
                onClick={() => setStoryLog([])}
                className="text-slate-400 hover:text-white transition-colors"
              >
                {t('stream.clear', 'Clear')}
              </button>
            </div>
          </div>

          <div className="border-t border-white/10 divide-y divide-white/[0.08]">
            {storyLog.map((entry) => (
              <div
                key={entry.id}
                className="stream-fade-in flex items-center justify-between gap-4 py-3.5"
              >
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-bold text-white leading-snug">
                    <span className="mr-2 opacity-90">{entry.icon}</span>
                    {entry.text}
                  </p>
                  {showGlosses && entry.gloss && (
                    <p className="text-xs text-slate-400 mt-0.5 truncate">{entry.gloss}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => speakText(entry.text, entry.lang, 1.0)}
                  className="p-2 rounded-lg text-amber-200/85 hover:text-amber-200 hover:bg-white/[0.07] shrink-0 transition-colors"
                  title="Read aloud"
                >
                  <FaVolumeHigh className="text-xs" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default SentenceStream;
