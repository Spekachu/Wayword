import React, { useContext, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { getDatasetStats, THEMES } from '../api/fetchWords';
import { useTranslation } from 'react-i18next';
import {
  FaFire,
  FaCheck,
  FaCompass,
  FaArrowRight,
  FaRotateLeft,
} from 'react-icons/fa6';

const LEVELS = [
  { code: 'a1', name: 'A1 · Foundations', accent: 'from-emerald-400 to-teal-500' },
  { code: 'a2', name: 'A2 · Everyday Life', accent: 'from-teal-400 to-cyan-500' },
  { code: 'b1', name: 'B1 · Conversational', accent: 'from-sky-400 to-indigo-500' },
  { code: 'b2', name: 'B2 · Fluent Expression', accent: 'from-indigo-400 to-purple-500' },
  { code: 'c1', name: 'C1 · Nuanced & Precise', accent: 'from-purple-400 to-pink-500' },
  { code: 'c2', name: 'C2 · Mastery & Idioms', accent: 'from-pink-400 to-amber-400' },
];

const POS_LIST = ['verb', 'noun', 'adjective', 'phrase'];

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
  } = useContext(AppContext);
  const { userWordAssociations, quizStats, clearAllProgress } = useAuth();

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
        const hasSticker = !!a.emoji;
        const hasColor = a.highlightColor && a.highlightColor !== '#ffffff';
        const mastered = a.masteredLanguages?.includes(userLearningLanguage);
        return hasSticker || hasColor || mastered;
      })
      .slice(0, 36);
  }, [allWords, userWordAssociations, userLearningLanguage]);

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

  return (
    <div className="celestial-backdrop min-h-dvh text-white pt-20 pb-16 px-4 sm:px-6 relative z-10">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Hero Summary Banner */}
        <section className="bg-white/5 backdrop-blur-xl border border-white/15 rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-200">
              <FaCompass /> Multilingual Constellation Atlas
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              {totalWords.toLocaleString()} Words · 6 Languages · 10 Situational Themes
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Wander through spatial constellations or serpentine semantic paths across
              English, German, French, Spanish, Italian, and Portuguese—with contextual
              example sentences, literal compound breakdowns, arrow-key hopping, and Quiz Mode.
            </p>
          </div>

          {/* Stats Strip */}
          <div className="grid grid-cols-3 gap-3 w-full lg:w-auto shrink-0">
            <div className="bg-slate-950/60 border border-white/10 rounded-2xl px-4 py-3 text-center">
              <p className="text-2xl font-extrabold text-white">{totalExplored}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                / {totalWords} Explored
              </p>
            </div>
            <div className="bg-slate-950/60 border border-white/10 rounded-2xl px-4 py-3 text-center">
              <p className="text-2xl font-extrabold text-emerald-300 flex items-center justify-center gap-1">
                <FaCheck className="text-base" />
                {totalMastered}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Mastered</p>
            </div>
            <div className="bg-slate-950/60 border border-white/10 rounded-2xl px-4 py-3 text-center">
              <p className="text-2xl font-extrabold text-amber-300 flex items-center justify-center gap-1">
                <FaFire className="text-base text-orange-400" />
                {quizStats.bestStreak || 0}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Best Streak</p>
            </div>
          </div>
        </section>

        {/* 10 Situational Themes Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              🏷️ Situational &amp; Themed Worlds ({t(`languages.${userLearningLanguage}`)})
            </h2>
            {(totalExplored > 0 || totalMastered > 0) && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Reset all local stickers, highlights, and mastered words?')) {
                    clearAllProgress();
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-rose-300 transition-colors"
              >
                <FaRotateLeft className="text-[10px]" />
                Reset Progress
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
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
                  className="group p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#c58b99]/50 text-left transition-all space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xl">{th.icon}</span>
                    <FaArrowRight className="text-xs text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <p className="text-sm font-bold text-white">{t(`themes.${th.id}`)}</p>
                  <p className="text-[11px] text-slate-400">
                    {explored} / {ids.length} words
                  </p>
                  <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full bg-gradient-to-r ${th.accent}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 24 Constellations Grid (A1–C2 × 4 Categories) */}
        <section className="space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            ✦ CEFR Level Constellations (A1–C2)
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {LEVELS.map((lvl) => (
              <div
                key={lvl.code}
                className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-5 space-y-3.5"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-lg text-xs font-extrabold bg-gradient-to-r ${lvl.accent} text-slate-950`}
                  >
                    {lvl.name}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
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
                        className="group p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-indigo-400/50 text-left transition-all"
                      >
                        <div className="flex items-center justify-between text-xs font-bold text-white">
                          <span>{t(`partOfSpeech.${pos}`)}</span>
                          <FaArrowRight className="text-[10px] text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">
                          {explored} / {ids.length} words
                        </p>
                        <div className="mt-2 h-1 w-full rounded-full bg-white/10 overflow-hidden">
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

        {/* Personal Saved Wordbook */}
        {personalizedWords.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              Your Personalized &amp; Mastered Stars
            </h2>
            <div className="flex flex-wrap gap-2.5">
              {personalizedWords.map((w) => {
                const a = userWordAssociations[w.word_id] || {};
                const tgt = w.words_translations.find(
                  (tr) => tr.language_code === userLearningLanguage
                );
                const src = w.words_translations.find(
                  (tr) => tr.language_code === userLanguage
                );
                if (!tgt) return null;
                const customBg = a.highlightColor && a.highlightColor !== '#ffffff';

                return (
                  <button
                    key={w.word_id}
                    type="button"
                    onClick={() => jumpToWord(w)}
                    className="px-3.5 py-2 rounded-2xl border border-white/15 bg-white/10 hover:bg-white/15 transition-all inline-flex items-center gap-2 text-sm"
                    style={
                      customBg
                        ? {
                            backgroundColor: a.highlightColor,
                            color: '#0f172a',
                            borderColor: a.highlightColor,
                          }
                        : undefined
                    }
                  >
                    {a.emoji && <span>{a.emoji}</span>}
                    <span className="font-bold">{tgt.translation}</span>
                    {src && (
                      <span
                        className={`text-xs ${
                          customBg ? 'text-slate-700' : 'text-slate-400'
                        }`}
                      >
                        · {src.translation}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default Home;
