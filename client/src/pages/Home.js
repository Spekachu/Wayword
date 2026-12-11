import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { getDatasetStats, THEMES, buildAnkiCsv, getTranslation } from '../api/fetchWords';
import { useNotification } from '../contexts/NotificationContext';
import SyncModal from '../components/SyncModal';
import AlphabetChart from '../components/AlphabetChart';
import DoodleSvg from '../components/DoodleSvg';
import { FaChevronDown, FaArrowsRotate } from 'react-icons/fa6';
import {
  isWordMarked,
  isWordDueForReview,
  isWordMastered,
  getSrs,
  downloadTextFile,
  todayStamp,
} from '../utils/srs';
import { useTranslation } from 'react-i18next';
import { getNounGenderTextColor } from '../utils/nounGender';
import {
  FaFire,
  FaCheck,
  FaCompass,
  FaArrowRight,
  FaRotateLeft,
  FaDownload,
  FaUpload,
  FaStar,
  FaClock,
  FaQrcode,
} from 'react-icons/fa6';

const LEVELS = [
  { code: 'a1', name: 'A1 · Foundations', accent: 'from-emerald-400 to-teal-500' },
  { code: 'a2', name: 'A2 · Everyday Life', accent: 'from-teal-400 to-cyan-500' },
  { code: 'b1', name: 'B1 · Conversational', accent: 'from-sky-400 to-indigo-500' },
  { code: 'b2', name: 'B2 · Fluent Expression', accent: 'from-indigo-400 to-purple-500' },
  { code: 'c1', name: 'C1 · Nuanced & Precise', accent: 'from-purple-400 to-pink-500' },
  { code: 'c2', name: 'C2 · Mastery & Idioms', accent: 'from-pink-400 to-amber-400' },
];

const POS_LIST = ['verb', 'noun', 'adjective', 'phrase', 'connector'];

const Home = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    userLanguage,
    userLearningLanguage,
    set_cefrLevel,
    set_partOfSpeech,
    setBrowseMode,
    setSelectedTheme,
    setThemeTier,
    setFocusWordId,
    setMarkedFilter,
    setInteractionMode,
  } = useContext(AppContext);
  const {
    userWordAssociations,
    quizStats,
    clearAllProgress,
    exportProgressJson,
    importProgressJson,
  } = useAuth();
  const { addNotification } = useNotification();
  const importInputRef = useRef(null);
  const [isSyncOpen, setIsSyncOpen] = useState(false);
  const [showFieldGuide, setShowFieldGuide] = useState(userLearningLanguage === 'ja');

  const { totalWords, allWords, bucketIds, themeIds } = useMemo(
    () => getDatasetStats(),
    []
  );

  const totalExplored = useMemo(() => {
    return allWords.filter((w) =>
      userWordAssociations[w.word_id]?.languageCodes?.includes(userLearningLanguage)
    ).length;
  }, [allWords, userWordAssociations, userLearningLanguage]);

  const totalMastered = useMemo(() => {
    return allWords.filter((w) =>
      userWordAssociations[w.word_id]?.masteredLanguages?.includes(userLearningLanguage)
    ).length;
  }, [allWords, userWordAssociations, userLearningLanguage]);

  const personalizedWords = useMemo(() => {
    return allWords
      .filter((w) => {
        const a = userWordAssociations[w.word_id];
        if (!a) return false;
        const hasSticker = Boolean(a.emoji || a.emoji2);
        const hasColor = a.highlightColor && a.highlightColor !== '#ffffff';
        const mastered = a.masteredLanguages?.includes(userLearningLanguage);
        return hasSticker || hasColor || mastered;
      })
      .slice(0, 36);
  }, [allWords, userWordAssociations, userLearningLanguage]);

  const markedIds = useMemo(
    () =>
      Object.entries(userWordAssociations)
        .filter(([, a]) => isWordMarked(a, userLearningLanguage))
        .map(([id]) => Number(id)),
    [userWordAssociations, userLearningLanguage]
  );

  const dueIds = useMemo(
    () =>
      Object.entries(userWordAssociations)
        .filter(([, a]) => isWordDueForReview(a, userLearningLanguage))
        .sort(
          ([, a], [, b]) =>
            (getSrs(a, userLearningLanguage)?.nextReviewAt || 0) -
            (getSrs(b, userLearningLanguage)?.nextReviewAt || 0)
        )
        .map(([id]) => Number(id)),
    [userWordAssociations, userLearningLanguage]
  );

  const openMarkedMap = (filter = 'all') => {
    setBrowseMode('marked');
    setMarkedFilter(filter);
    if (filter === 'due') {
      setInteractionMode('quiz');
    }
    navigate('/');
    if (filter === 'due' && dueIds.length) {
      setTimeout(() => setFocusWordId(dueIds[0]), 80);
    }
  };

  const BACKUP_META_KEY = 'wayword_lastBackupMeta';
  const [backupMeta, setBackupMeta] = useState(() => {
    try {
      const raw = localStorage.getItem(BACKUP_META_KEY);
      return raw ? JSON.parse(raw) : { count: 0, at: 0 };
    } catch {
      return { count: 0, at: 0 };
    }
  });
  const [backupBannerDismissed, setBackupBannerDismissed] = useState(false);

  const unsavedSinceBackup = Math.max(0, markedIds.length - (backupMeta.count || 0));

  const handleExportJson = async () => {
    const payload = exportProgressJson();
    const jsonStr = JSON.stringify(payload, null, 2);
    const filename = `wayword-progress-${todayStamp()}.json`;

    // On iOS/mobile PWAs, offer native Share Sheet (Save to Files / iCloud Drive) when supported
    let shared = false;
    try {
      const file = new File([jsonStr], filename, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Wayword Backup',
        });
        shared = true;
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }

    if (!shared) {
      downloadTextFile(filename, jsonStr, 'application/json;charset=utf-8');
    }

    const nextMeta = { count: markedIds.length, at: Date.now() };
    setBackupMeta(nextMeta);
    try {
      localStorage.setItem(BACKUP_META_KEY, JSON.stringify(nextMeta));
    } catch {
      // ignore storage errors
    }
    addNotification(t('saved.exported'), 'success', 3500);
  };

  const handleCheckForUpdates = async () => {
    addNotification('Checking for updates (your saved progress stays safe)…', 'info', 2500);
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) await reg.update();
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(
          keys.filter((k) => k.startsWith('wayword-app-')).map((k) => caches.delete(k))
        );
      }
    } catch {
      // ignore cache errors
    }
    window.location.reload();
  };

  const handleExportAnki = () => {
    const { csv, count } = buildAnkiCsv(markedIds, userLanguage, userLearningLanguage);
    if (!count) {
      addNotification(t('saved.ankiEmpty'), 'info', 4000);
      return;
    }
    downloadTextFile(
      `wayword-flashcards-${userLanguage}-${userLearningLanguage}-${todayStamp()}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
    addNotification(t('saved.ankiExported', { count }), 'success', 3500);
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const count = importProgressJson(parsed);
        addNotification(t('saved.imported', { count }), 'success', 4000);
      } catch (err) {
        addNotification(err?.message || t('saved.importFailed'), 'error', 5000);
      }
    };
    reader.onerror = () => addNotification(t('saved.importFailed'), 'error', 5000);
    reader.readAsText(file);
  };

  const openConstellation = (lvl, pos) => {
    setBrowseMode('grammar');
    set_cefrLevel(lvl);
    set_partOfSpeech(pos);
    navigate('/');
  };

  const openThemeConstellation = (themeId) => {
    setBrowseMode('theme');
    setSelectedTheme(themeId);
    setThemeTier('all');
    navigate('/');
  };

  const jumpToWord = (word) => {
    setBrowseMode('grammar');
    set_cefrLevel(word.level);
    set_partOfSpeech(word.part_of_speech);
    navigate('/');
    setTimeout(() => {
      setFocusWordId(word.word_id);
    }, 60);
  };

  // Build up to 5 alternating drifting rows for the top pseudo-header banner.
  // When the user has fewer than 24 personalized words, blend in calm unexplored pills
  // so there are no awkward repetitions and the banner visually blooms as they explore!
  const memoryBannerRows = useMemo(() => {
    const MIN_BANNER_PILLS = 24;
    const personalizedSet = new Set(personalizedWords.map((w) => w.word_id));
    const entries = personalizedWords.map((w) => ({ word: w, isFiller: false }));

    if (entries.length < MIN_BANNER_PILLS && allWords.length > 0) {
      const needed = MIN_BANNER_PILLS - entries.length;
      const unexploredPool = allWords.filter(
        (w) =>
          !personalizedSet.has(w.word_id) &&
          (w.level === 'a1' || w.level === 'a2') &&
          w.part_of_speech !== 'phrase'
      );
      const stride = Math.max(1, Math.floor(unexploredPool.length / Math.max(1, needed)));
      for (let i = 0; i < unexploredPool.length && entries.length < MIN_BANNER_PILLS; i += stride) {
        entries.push({ word: unexploredPool[i], isFiller: true });
      }
    }

    if (!entries.length) return [];
    const n = personalizedWords.length;
    const rowCount = n >= 45 ? 5 : n >= 30 ? 4 : 3;
    const rows = Array.from({ length: rowCount }, () => []);
    // Distribute personalized + filler evenly across rows
    entries.forEach((item, i) => {
      rows[i % rowCount].push(item);
    });
    return rows.filter((r) => r.length > 0);
  }, [personalizedWords, allWords]);

  const memoryBannerRef = useRef(null);
  const [bannerInView, setBannerInView] = useState(true);

  useEffect(() => {
    const el = memoryBannerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setBannerInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [memoryBannerRows.length]);

  return (
    <div className="pwa-page celestial-backdrop min-h-dvh text-white pt-[calc(env(safe-area-inset-top)+4.5rem)] pb-[calc(env(safe-area-inset-bottom)+5.5rem)] lg:pb-16 pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] relative z-10">
      {/* Borderless, Titleless Drifting Memory Pill Pseudo-Header (wide, gradual edge fade, 3-5 alternating rows) */}
      {memoryBannerRows.length > 0 && (
        <div
          ref={memoryBannerRef}
          className={`-ml-[env(safe-area-inset-left)] -mr-[env(safe-area-inset-right)] sm:mx-auto sm:w-full max-w-[96rem] px-0 sm:px-4 mb-5 sm:mb-7 space-y-0.5 overflow-hidden ${
            bannerInView ? '' : 'stream-paused'
          }`}
        >
          {memoryBannerRows.map((rowItems, rIdx) => {
            const driftRight = rIdx % 2 === 1;
            // Repeat enough times so each half is wider than the 96rem container (zero end-of-list gaps!)
            const minHalf = 20;
            const repeatTimes = Math.max(1, Math.ceil(minHalf / rowItems.length));
            const half = [];
            for (let k = 0; k < repeatTimes; k += 1) {
              half.push(...rowItems);
            }
            const loopItems = [...half, ...half];
            const durationSec = Math.max(42, half.length * 3.4 + rIdx * 5);

            return (
              <div
                key={`mem_row_${rIdx}`}
                className="stream-row-wrap atlas-marquee-mask overflow-hidden pt-2.5 pb-1"
              >
                <div
                  style={{ '--stream-duration': `${durationSec}s` }}
                  className={`${
                    driftRight ? 'stream-track-right' : 'stream-track-left'
                  } gap-3.5 pr-3.5 items-center`}
                >
                  {loopItems.map(({ word: w, isFiller }, idx) => {
                    const a = isFiller ? {} : userWordAssociations[w.word_id] || {};
                    const tgt = getTranslation(w.word_id, userLearningLanguage);
                    if (!tgt) return null;
                    const customBg = a.highlightColor && a.highlightColor !== '#ffffff';
                    const hasD1 = Boolean(a.doodle?.strokes?.length || a.doodle?.paths?.length);
                    const hasD2 = Boolean(a.doodle2?.strokes?.length || a.doodle2?.paths?.length);
                    const hasMain = hasD1 || Boolean(a.emoji);
                    const hasSub = hasD2 || Boolean(a.emoji2);
                    const mastered = !isFiller && isWordMastered(a, userLearningLanguage);

                    return (
                      <button
                        key={`${w.word_id}_${idx}`}
                        type="button"
                        onClick={() => jumpToWord(w)}
                        title={getTranslation(w.word_id, userLanguage)?.translation || ''}
                        style={
                          customBg
                            ? {
                                backgroundColor: a.highlightColor,
                                color: '#0f172a',
                                borderColor: 'rgba(255,255,255,0.55)',
                              }
                            : undefined
                        }
                        className={`relative shrink-0 min-w-[4.5rem] ${
                          hasMain ? 'ml-2 pl-4 pr-3.5' : 'px-3.5'
                        } py-1.5 rounded-full border text-sm font-bold text-center whitespace-nowrap transition-all duration-150 hover:scale-105 active:scale-95 cursor-pointer ${
                          customBg
                            ? 'shadow-md shadow-black/35'
                            : isFiller
                            ? 'bg-slate-950/40 border-white/10 text-slate-400/70 hover:text-white hover:border-white/30'
                            : 'bg-slate-900/80 border-white/20 text-white hover:border-amber-300/60 shadow-md shadow-black/35'
                        }`}
                      >
                        {/* Main mnemonic sticker / doodle — perched on outer left rim (matching Word.js) */}
                        {hasMain && (
                          <span className="pointer-events-none absolute top-1/2 -left-1 -translate-x-1/2 -translate-y-1/2 z-20 drop-shadow-[0_3px_6px_rgba(0,0,0,0.55)]">
                            {hasD1 ? (
                              <DoodleSvg doodle={a.doodle} className="w-7 h-7" />
                            ) : (
                              <span className="text-[1.45rem] leading-none block">{a.emoji}</span>
                            )}
                          </span>
                        )}

                        {/* Secondary mnemonic sticker / doodle — perched top-left (matching Word.js) */}
                        {hasSub && (
                          <span className="pointer-events-none absolute -top-0.5 left-2.5 -translate-x-1/2 -translate-y-1/2 z-20 drop-shadow-[0_2px_5px_rgba(0,0,0,0.5)]">
                            {hasD2 ? (
                              <DoodleSvg doodle={a.doodle2} className="w-5 h-5" />
                            ) : (
                              <span className="text-[0.95rem] leading-none block">{a.emoji2}</span>
                            )}
                          </span>
                        )}

                        {/* Mastered badge — top-right (matching Word.js) */}
                        {mastered && (
                          <span className="pointer-events-none absolute -top-1.5 -right-1.5 z-20 w-4 h-4 rounded-full bg-emerald-500 text-white border border-white text-[9px] font-extrabold flex items-center justify-center shadow-sm">
                            ✓
                          </span>
                        )}

                        <span
                          style={
                            !isFiller && w.part_of_speech === 'noun' && tgt.gender
                              ? { color: getNounGenderTextColor(tgt.gender, Boolean(customBg)) }
                              : undefined
                          }
                        >
                          {tgt.translation}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
        {/* Editorial Atlas Header + Unboxed Typographic KPI Strip */}
        <section className="flex flex-col lg:flex-row items-start lg:items-end justify-between gap-8 pb-8 border-b border-white/10">
          <div className="space-y-3.5 max-w-2xl w-full">
            <div className="flex items-center gap-2.5 flex-wrap font-mono text-[11px] uppercase tracking-[0.2em] text-amber-300/85">
              <span className="inline-flex items-center gap-1.5">
                <FaCompass className="text-[11px]" /> {t('menu.atlas')}
              </span>
              <span className="text-white/25">·</span>
              <span className="text-slate-400">
                {t('atlas.statsLine', { words: totalWords.toLocaleString() })}
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white flex items-center gap-3 leading-[1.08]">
              <span className="text-2xl sm:text-4xl">
                {{
                  en: '🇬🇧',
                  de: '🇦🇹',
                  fr: '🇫🇷',
                  es: '🇪🇸',
                  it: '🇮🇹',
                  pt: '🇵🇹',
                  ja: '🇯🇵',
                }[userLearningLanguage] || '🌍'}
              </span>
              <span>
                {t('atlas.progressHeading', {
                  language: t(`languages.${userLearningLanguage}`),
                })}
              </span>
            </h1>

            {/* Overall Language Mastery Bar */}
            <div className="space-y-2 pt-1 max-w-md">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium">
                  {t('atlas.pctExplored', {
                    pct: Math.round((totalExplored / Math.max(1, totalWords)) * 100),
                  })}
                  {totalMastered > 0 && (
                    <span className="text-emerald-300 ml-2">
                      ·{' '}
                      {t('atlas.pctMastered', {
                        pct: Math.round((totalMastered / Math.max(1, totalWords)) * 100),
                      })}
                    </span>
                  )}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-slate-400">
                  {totalExplored} / {totalWords}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden flex">
                <div
                  className="h-full bg-emerald-400 transition-all duration-500"
                  style={{ width: `${(totalMastered / Math.max(1, totalWords)) * 100}%` }}
                />
                <div
                  className="h-full bg-amber-300/90 transition-all duration-500"
                  style={{
                    width: `${(Math.max(0, totalExplored - totalMastered) / Math.max(1, totalWords)) * 100}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Unboxed Hairline KPI Strip */}
          <div className="grid grid-cols-3 divide-x divide-white/10 w-full lg:w-auto shrink-0 pt-2 lg:pt-0">
            <div className="pr-5 sm:pr-7">
              <p className="text-3xl sm:text-4xl font-light tabular-nums tracking-tight text-white">
                {totalExplored}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400 mt-1">
                {t('atlas.explored')}
              </p>
            </div>
            <div className="px-5 sm:px-7">
              <p className="text-3xl sm:text-4xl font-light tabular-nums tracking-tight text-emerald-300 flex items-center gap-1.5">
                <FaCheck className="text-sm opacity-80" />
                <span>{totalMastered}</span>
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400 mt-1">
                {t('card.mastered')}
              </p>
            </div>
            <div className="pl-5 sm:pl-7">
              <p className="text-3xl sm:text-4xl font-light tabular-nums tracking-tight text-amber-300 flex items-center gap-1.5">
                <FaFire className="text-sm text-orange-400 opacity-90" />
                <span>{quizStats.bestStreak || 0}</span>
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400 mt-1">
                {t('atlas.bestStreak')}
              </p>
            </div>
          </div>
        </section>

        {/* Smart Backup Nudge — clean editorial left-rule callout */}
        {unsavedSinceBackup >= 10 && !backupBannerDismissed && (
          <div className="border-l-2 border-amber-300 bg-amber-300/[0.06] pl-4 pr-3 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-amber-200">
                Protect your memory palace · {unsavedSinceBackup} new words since last backup
              </p>
              <p className="text-xs text-slate-300/90 mt-0.5">
                Save a quick backup file to your device or iCloud Drive — takes 1 tap.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-300 hover:bg-amber-200 text-slate-950 text-xs font-extrabold transition-colors"
              >
                <FaDownload className="text-[10px]" /> Save Backup
              </button>
              <button
                type="button"
                onClick={() => setBackupBannerDismissed(true)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Later
              </button>
            </div>
          </div>
        )}

        {/* Review, My Words & Backup — Compact 2-Col Action Buttons on Mobile, 3-Col Band on Desktop */}
        <section className="grid grid-cols-2 md:grid-cols-3 gap-2.5 md:gap-4 border-b border-white/10 pb-8">
          <button
            type="button"
            onClick={() => openMarkedMap('due')}
            disabled={!dueIds.length}
            className={`group rounded-2xl p-3.5 sm:p-4 text-left transition-all flex flex-col justify-between gap-2.5 border ${
              dueIds.length
                ? 'bg-amber-300/[0.11] hover:bg-amber-300/[0.18] border-amber-300/35 hover:border-amber-300/60 active:scale-[0.98] cursor-pointer shadow-sm shadow-black/20'
                : 'bg-white/[0.03] border-white/10 opacity-65 cursor-default'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="inline-flex items-start gap-1.5 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-amber-200 font-bold leading-snug">
                <FaClock className="text-[11px] text-amber-300 shrink-0 mt-[2px]" />
                <span className="[text-wrap:balance]">{t('saved.reviewDueStars')}</span>
              </span>
              <span className="text-xl sm:text-2xl font-light tabular-nums text-white leading-none shrink-0">
                {dueIds.length}
              </span>
            </div>
            <p className="hidden md:block text-xs text-slate-300/85 leading-relaxed">
              {dueIds.length ? t('saved.reviewCardBody') : t('saved.caughtUpBody')}
            </p>
            <div className="flex items-center justify-between pt-0.5">
              <span
                className={`text-[11px] font-bold inline-flex items-center gap-1.5 ${
                  dueIds.length ? 'text-amber-200 group-hover:text-amber-100' : 'text-slate-400'
                }`}
              >
                {dueIds.length ? (
                  <>
                    <span>{t('card.practiceRecall', 'Practice')}</span>
                    <FaArrowRight className="text-[10px] transition-transform group-hover:translate-x-0.5" />
                  </>
                ) : (
                  <span>✓ {t('saved.caughtUpShort', 'Caught up')}</span>
                )}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => openMarkedMap('all')}
            className="group rounded-2xl p-3.5 sm:p-4 text-left transition-all flex flex-col justify-between gap-2.5 bg-white/[0.06] hover:bg-white/[0.11] border border-white/15 hover:border-amber-300/40 active:scale-[0.98] shadow-sm shadow-black/20"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="inline-flex items-start gap-1.5 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-rose-100 font-bold leading-snug">
                <FaStar className="text-[11px] text-amber-300 shrink-0 mt-[2px]" />
                <span className="[text-wrap:balance]">{t('saved.openMyWords')}</span>
              </span>
              <span className="text-xl sm:text-2xl font-light tabular-nums text-white leading-none shrink-0">
                {markedIds.length}
              </span>
            </div>
            <p className="hidden md:block text-xs text-slate-300/85 leading-relaxed">
              {t('saved.myWordsBody')}
            </p>
            <div className="flex items-center justify-between pt-0.5">
              <span className="text-[11px] font-bold text-slate-200 group-hover:text-amber-200 inline-flex items-center gap-1.5 transition-colors">
                <span>{t('menu.mapShort', 'Map')}</span>
                <FaArrowRight className="text-[10px] transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>

          <div className="col-span-2 md:col-span-1 pt-2 md:pt-0 md:pl-3 md:border-l md:border-white/10 space-y-2.5 flex flex-col justify-center">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-300">
                {t('saved.backupTitle')}
              </span>
              <button
                type="button"
                onClick={handleCheckForUpdates}
                title={t('menu.refreshTitle')}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-200/90 hover:text-amber-100 transition-colors"
              >
                <FaArrowsRotate className="text-[10px]" /> {t('menu.updateApp')}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setIsSyncOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[rgb(var(--ww-accent))] hover:bg-[rgb(var(--ww-accent-hover))] text-[11px] font-bold text-white transition-colors"
              >
                <FaQrcode className="text-[10px]" /> {t('sync.button')}
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.07] hover:bg-white/15 text-[11px] font-semibold text-white transition-colors"
              >
                <FaDownload className="text-[10px]" /> {t('saved.exportJson')}
              </button>
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.07] hover:bg-white/15 text-[11px] font-semibold text-white transition-colors"
              >
                <FaUpload className="text-[10px]" /> {t('saved.importJson')}
              </button>
              <button
                type="button"
                onClick={handleExportAnki}
                title={t('menu.exportCsvTitle')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.07] hover:bg-white/15 text-[11px] font-semibold text-amber-200 transition-colors"
              >
                <FaDownload className="text-[10px]" /> {t('saved.exportAnki')}
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">{t('saved.backupBody')}</p>
          </div>
        </section>

        {/* 01 · Field Guide — Unboxed Collapsible Editorial Section */}
        <section className="border-b border-white/10 pb-6">
          <button
            type="button"
            onClick={() => setShowFieldGuide((v) => !v)}
            className="w-full py-2 flex items-center justify-between gap-4 text-left group"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-amber-300/80">
                <span>01</span>
                <span className="text-white/25">·</span>
                <span>{t('fieldGuide.badge', 'Reference')}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white group-hover:text-amber-100 transition-colors flex items-center gap-2.5">
                <span className="font-mono text-base sm:text-lg text-amber-300/90">
                  {userLearningLanguage === 'ja' ? 'あ' : 'Aa'}
                </span>
                <span>{t('fieldGuide.title', 'Field Guide · Alphabet & Grammar')}</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 max-w-prose">
                {userLearningLanguage === 'ja'
                  ? t('fieldGuide.subtitleJa', 'Hiragana · Katakana · Dakuten · Yōon & Japanese particles')
                  : userLearningLanguage === 'de'
                  ? t('fieldGuide.subtitleDe', 'der/die/das declensions · adjective endings · prepositions · alphabet')
                  : t('fieldGuide.subtitleDefault', 'Special letters, sound combos, articles & grammar cheat sheet')}
              </p>
            </div>
            <span className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-slate-400 group-hover:text-amber-200 transition-colors shrink-0">
              <span className="hidden sm:inline">{showFieldGuide ? 'Close' : 'Open'}</span>
              <FaChevronDown
                className={`text-xs transition-transform duration-300 ${
                  showFieldGuide ? 'rotate-180 text-amber-200' : ''
                }`}
              />
            </span>
          </button>

          <div className="stream-collapse" data-open={showFieldGuide ? 'true' : 'false'}>
            <div className="stream-collapse-inner">
              <div className="pt-5">
                <AlphabetChart initialLang={userLearningLanguage} />
              </div>
            </div>
          </div>
        </section>

        {/* 02 · Themes — Crisp Ruled Index Ledger */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-300/80">
                02 · {t(`languages.${userLearningLanguage}`)} · {THEMES.length}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                {t('atlas.themesHeading')}
              </h2>
            </div>
            {(totalExplored > 0 || totalMastered > 0) && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(t('atlas.resetConfirm'))) {
                    clearAllProgress();
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-rose-300 transition-colors"
              >
                <FaRotateLeft className="text-[10px]" />
                {t('atlas.resetProgress')}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-white/10">
            {THEMES.map((th) => {
              const ids = themeIds[th.id] || [];
              const explored = ids.filter((id) =>
                userWordAssociations[id]?.languageCodes?.includes(userLearningLanguage)
              ).length;
              const pct = ids.length ? Math.round((explored / ids.length) * 100) : 0;

              return (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => openThemeConstellation(th.id)}
                  className="group flex items-center justify-between gap-3 py-3.5 px-2.5 sm:px-3.5 border-b border-white/[0.08] hover:bg-white/[0.035] text-left transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-lg shrink-0 opacity-90 group-hover:scale-110 transition-transform">
                      {th.icon}
                    </span>
                    <span className="text-sm font-semibold text-slate-100 group-hover:text-white truncate">
                      {t(`themes.${th.id}`)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-14 h-1 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full bg-gradient-to-r ${th.accent}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-slate-400 w-12 text-right">
                      {explored}/{ids.length}
                    </span>
                    <FaArrowRight className="text-[10px] text-slate-500 group-hover:text-amber-200 group-hover:translate-x-0.5 transition-all" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 03 · CEFR Levels — Unboxed Hairline Matrix */}
        <section className="space-y-5 pt-2">
          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-300/80">
              03 · CEFR
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {t('atlas.cefrHeading')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 max-w-prose">
              Every word you explore in any Theme automatically counts toward your CEFR levels.
            </p>
          </div>

          <div className="border-t border-white/10 divide-y divide-white/[0.08]">
            {LEVELS.map((lvl) => (
              <div
                key={lvl.code}
                className="py-4 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-center"
              >
                <div className="lg:col-span-3 flex items-center gap-2.5">
                  <span
                    className={`w-2 h-2 rounded-full bg-gradient-to-r ${lvl.accent} shrink-0`}
                  />
                  <span className="text-sm font-bold tracking-tight text-white">
                    {t(`atlas.level_${lvl.code}`)}
                  </span>
                </div>

                <div className="lg:col-span-9 grid grid-cols-2 sm:grid-cols-5 gap-1.5 sm:gap-2">
                  {POS_LIST.map((pos) => {
                    const ids = bucketIds[`${lvl.code}-${pos}`] || [];
                    const explored = ids.filter((id) =>
                      userWordAssociations[id]?.languageCodes?.includes(
                        userLearningLanguage
                      )
                    ).length;
                    const pct = ids.length ? Math.round((explored / ids.length) * 100) : 0;

                    return (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => openConstellation(lvl.code, pos)}
                        className="group px-2.5 py-2 rounded-lg hover:bg-white/[0.045] text-left transition-colors"
                      >
                        <div className="flex items-center justify-between gap-1 text-xs font-semibold text-slate-200 group-hover:text-white">
                          <span className="truncate">{t(`partOfSpeech.${pos}`)}</span>
                          <span className="font-mono text-[10px] tabular-nums text-slate-400 shrink-0">
                            {explored}/{ids.length}
                          </span>
                        </div>
                        <div className="mt-1.5 h-[3px] w-full rounded-full bg-white/10 overflow-hidden">
                          <div
                            className={`h-full bg-gradient-to-r ${lvl.accent}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
      <SyncModal isOpen={isSyncOpen} onClose={() => setIsSyncOpen(false)} />
    </div>
  );
};

export default Home;
