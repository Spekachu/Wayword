import React, { useState, useContext, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AppContext } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from 'react-i18next';
import { searchAllWords, THEMES } from '../api/fetchWords';
import {
  FaArrowRightArrowLeft,
  FaMagnifyingGlass,
  FaCompass,
  FaFire,
  FaXmark,
  FaSliders,
} from 'react-icons/fa6';

const LANGUAGES = [
  { code: 'en', flag: '🇬🇧', short: 'EN' },
  { code: 'de', flag: '🇦🇹', short: 'DE' },
  { code: 'fr', flag: '🇫🇷', short: 'FR' },
  { code: 'es', flag: '🇪🇸', short: 'ES' },
  { code: 'it', flag: '🇮🇹', short: 'IT' },
  { code: 'pt', flag: '🇵🇹', short: 'PT' },
];

const LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];
const POS_LIST = ['verb', 'noun', 'adjective', 'phrase'];
const THEME_TIERS = [
  { id: 'all', label: 'All' },
  { id: 'starter', label: 'A1–A2' },
  { id: 'mid', label: 'B1–B2' },
  { id: 'advanced', label: 'C1–C2' },
];

export const MainMenu = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { quizStats } = useAuth();
  const isMapRoute = location.pathname === '/' || location.pathname === '/map';

  const {
    partOfSpeech,
    set_partOfSpeech,
    cefrLevel,
    set_cefrLevel,
    browseMode,
    setBrowseMode,
    selectedTheme,
    setSelectedTheme,
    themeTier,
    setThemeTier,
    userLanguage,
    set_userLanguage,
    userLearningLanguage,
    set_userLearningLanguage,
    interactionMode,
    setInteractionMode,
    setFocusWordId,
    resetContentWindow,
  } = useContext(AppContext);

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const searchRef = useRef(null);

  const searchResults = query.trim()
    ? searchAllWords(query, userLanguage, userLearningLanguage, 10)
    : [];

  useEffect(() => {
    const onClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleLanguageChange = (lang, isNative) => {
    if (isNative) {
      if (lang === userLearningLanguage) {
        set_userLearningLanguage(userLanguage);
      }
      set_userLanguage(lang);
    } else {
      if (lang === userLanguage) {
        set_userLanguage(userLearningLanguage);
      }
      set_userLearningLanguage(lang);
    }
    resetContentWindow();
  };

  const swapLanguages = () => {
    const prevSource = userLanguage;
    set_userLanguage(userLearningLanguage);
    set_userLearningLanguage(prevSource);
    resetContentWindow();
  };

  const handleSelectSearchResult = (item) => {
    setQuery('');
    setSearchOpen(false);
    setMobileFiltersOpen(false);
    setBrowseMode('grammar');
    if (cefrLevel !== item.level) set_cefrLevel(item.level);
    if (partOfSpeech !== item.partOfSpeech) set_partOfSpeech(item.partOfSpeech);
    if (!isMapRoute) navigate('/');
    setTimeout(() => {
      setFocusWordId(item.id);
    }, 60);
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Escape') {
      setSearchOpen(false);
      setQuery('');
      e.currentTarget.blur();
    } else if (e.key === 'Enter' && searchResults.length > 0) {
      e.preventDefault();
      handleSelectSearchResult(searchResults[0]);
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-30 bg-gradient-to-r from-[#3a1d28]/85 via-[#6e3f4d]/75 to-[#2d1929]/85 backdrop-blur-xl border-b border-[#c58b99]/30 shadow-lg shadow-black/25 pt-[env(safe-area-inset-top)]">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
        {/* Brand + Route Switcher */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-extrabold tracking-tight text-white text-base sm:text-lg"
          >
            <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#b86b7d] via-[#8a5663] to-amber-500 flex items-center justify-center shadow-md shadow-[#8a5663]/40 border border-white/20">
              <FaCompass className="text-white text-sm" />
            </span>
            <span className="hidden sm:inline font-pacifico font-normal text-xl tracking-normal">
              Word Wanderer
            </span>
          </Link>

          <nav className="flex items-center bg-white/5 border border-white/10 rounded-xl p-0.5 text-xs font-semibold">
            <Link
              to="/"
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                isMapRoute
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {t('menu.map')}
            </Link>
            <Link
              to="/atlas"
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                location.pathname === '/atlas'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {t('menu.atlas')}
            </Link>
          </nav>
        </div>

        {/* Search Input */}
        <div ref={searchRef} className="relative flex-1 max-w-xs hidden md:block">
          <div className="relative flex items-center">
            <FaMagnifyingGlass className="absolute left-3 text-slate-400 text-xs pointer-events-none" />
            <input
              type="text"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={handleSearchKeyDown}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder={t('menu.searchPlaceholder')}
              className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-indigo-400/70 focus:bg-white/15 transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 text-slate-400 hover:text-white"
              >
                <FaXmark className="text-xs" />
              </button>
            )}
          </div>

          {searchOpen && searchResults.length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 bg-[#0f152d]/95 backdrop-blur-xl border border-white/15 rounded-2xl shadow-2xl overflow-hidden z-50 max-h-80 overflow-y-auto">
              {searchResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectSearchResult(item)}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-white/10 transition-colors flex items-center justify-between gap-2 border-b border-white/5 last:border-0"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">
                      {item.targetText}
                      <span className="font-normal text-slate-300"> · {item.sourceText}</span>
                    </p>
                    {item.literalText && (
                      <p className="text-[11px] text-amber-300/90 truncate">
                        lit. “{item.literalText}”
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-200 border border-indigo-400/30">
                    {item.level} · {item.partOfSpeech}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Language Pair + Explore/Quiz Mode */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-white/10 border border-white/15 rounded-xl px-1.5 py-1 text-xs">
            <select
              aria-label="Native language"
              value={userLanguage}
              onChange={(e) => handleLanguageChange(e.target.value, true)}
              className="bg-transparent text-white font-semibold focus:outline-none cursor-pointer pr-1"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-slate-900 text-white">
                  {l.flag} {l.short}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={swapLanguages}
              title="Swap languages"
              className="mx-1 p-1 rounded-md text-indigo-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              <FaArrowRightArrowLeft className="text-[11px]" />
            </button>

            <select
              aria-label="Target language"
              value={userLearningLanguage}
              onChange={(e) => handleLanguageChange(e.target.value, false)}
              className="bg-transparent text-amber-300 font-bold focus:outline-none cursor-pointer pl-0.5"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-slate-900 text-white">
                  {l.flag} {l.short}
                </option>
              ))}
            </select>
          </div>

          {isMapRoute && (
            <div className="hidden sm:flex items-center bg-white/10 border border-white/15 rounded-xl p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setInteractionMode('explore')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  interactionMode === 'explore'
                    ? 'bg-[#8a5663] text-white shadow-sm'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                {t('menu.explore')}
              </button>
              <button
                type="button"
                onClick={() => setInteractionMode('quiz')}
                className={`px-2.5 py-1 rounded-lg transition-colors inline-flex items-center gap-1 ${
                  interactionMode === 'quiz'
                    ? 'bg-amber-400 text-slate-950 shadow-sm font-bold'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                🎯 {t('menu.quiz')}
                {quizStats.streak > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-orange-600 bg-white/90 px-1.5 rounded-full">
                    <FaFire className="text-[10px]" />
                    {quizStats.streak}
                  </span>
                )}
              </button>
            </div>
          )}

          {isMapRoute && (
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              aria-label="Toggle filters"
              className={`lg:hidden p-2 rounded-xl border text-xs transition-colors ${
                mobileFiltersOpen
                  ? 'bg-white text-slate-950 border-white'
                  : 'bg-white/10 text-white border-white/15'
              }`}
            >
              <FaSliders />
            </button>
          )}
        </div>
      </div>

      {/* Sub-bar: Mode Switch (CEFR Levels vs Situational Themes) + Corresponding Filter Pills */}
      {isMapRoute && (
        <div
          className={`${
            mobileFiltersOpen ? 'block' : 'hidden lg:block'
          } border-t border-white/10 bg-[#27141f]/75`}
        >
          <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2">
            {/* Mobile search + quiz switch */}
            <div className="w-full flex sm:hidden items-center justify-between gap-2 pb-1">
              <div className="relative flex-1">
                <FaMagnifyingGlass className="absolute left-2.5 top-2.5 text-slate-400 text-xs" />
                <input
                  type="text"
                  value={query}
                  onKeyDown={handleSearchKeyDown}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder={t('menu.searchPlaceholder')}
                  className="w-full pl-7 pr-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white placeholder-slate-400"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  setInteractionMode(interactionMode === 'explore' ? 'quiz' : 'explore')
                }
                className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                  interactionMode === 'quiz'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-white/10 text-white border border-white/15'
                }`}
              >
                {interactionMode === 'quiz' ? `🎯 Quiz (${quizStats.streak}🔥)` : '🎯 Quiz'}
              </button>
            </div>

            {mobileFiltersOpen && searchResults.length > 0 && query && (
              <div className="w-full md:hidden bg-[#1e111b] border border-white/15 rounded-xl overflow-hidden mb-1 max-h-56 overflow-y-auto">
                {searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectSearchResult(item)}
                    className="w-full px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between text-xs border-b border-white/5 last:border-0"
                  >
                    <span className="truncate text-white font-semibold">
                      {item.targetText}{' '}
                      <span className="text-slate-400 font-normal">· {item.sourceText}</span>
                    </span>
                    <span className="text-[10px] uppercase text-rose-200 ml-2 shrink-0">
                      {item.level} {item.partOfSpeech}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Left side: CEFR vs Situational Themes Switch + Primary Pills */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center bg-black/25 border border-white/15 rounded-lg p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setBrowseMode('grammar');
                    resetContentWindow();
                  }}
                  className={`px-2 py-0.5 rounded-md transition-colors ${
                    browseMode === 'grammar'
                      ? 'bg-[#8a5663] text-white'
                      : 'text-rose-200/80 hover:text-white'
                  }`}
                >
                  {t('menu.levelsMode')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBrowseMode('theme');
                    resetContentWindow();
                  }}
                  className={`px-2 py-0.5 rounded-md transition-colors ${
                    browseMode === 'theme'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-rose-200/80 hover:text-white'
                  }`}
                >
                  🏷️ {t('menu.themesMode')}
                </button>
              </div>

              {browseMode === 'grammar' ? (
                <div className="flex items-center gap-1 flex-wrap">
                  {LEVELS.map((lvl) => {
                    const active = cefrLevel === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => {
                          set_cefrLevel(lvl);
                          resetContentWindow();
                        }}
                        className={`px-2.5 py-0.5 rounded-lg text-xs font-bold uppercase transition-all ${
                          active
                            ? 'bg-gradient-to-r from-[#a86475] to-[#8a5663] text-white shadow-sm border border-rose-200/40'
                            : 'bg-white/5 text-slate-200 hover:bg-white/15 hover:text-white'
                        }`}
                      >
                        {lvl}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-center gap-1 flex-wrap">
                  {THEMES.map((th) => {
                    const active = selectedTheme === th.id;
                    return (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => {
                          setSelectedTheme(th.id);
                          resetContentWindow();
                        }}
                        className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1 ${
                          active
                            ? 'bg-white text-slate-950 shadow-sm font-bold'
                            : 'bg-white/5 text-slate-200 hover:bg-white/15 hover:text-white'
                        }`}
                      >
                        <span>{th.icon}</span>
                        <span>{t(`themes.${th.id}`)}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right side: POS Pills (in CEFR mode) or Tier Filter Pills (in Theme mode) */}
            {browseMode === 'grammar' ? (
              <div className="flex items-center gap-1 flex-wrap">
                {POS_LIST.map((pos) => {
                  const active = partOfSpeech === pos;
                  return (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => {
                        set_partOfSpeech(pos);
                        resetContentWindow();
                      }}
                      className={`px-3 py-0.5 rounded-lg text-xs font-semibold transition-all ${
                        active
                          ? 'bg-white text-slate-950 shadow-sm'
                          : 'bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white'
                      }`}
                    >
                      {t(`partOfSpeech.${pos}`)}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center gap-1 flex-wrap">
                {THEME_TIERS.map((tier) => {
                  const active = themeTier === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => {
                        setThemeTier(tier.id);
                        resetContentWindow();
                      }}
                      className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold transition-all ${
                        active
                          ? 'bg-gradient-to-r from-[#a86475] to-[#8a5663] text-white border border-rose-200/40'
                          : 'bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white'
                      }`}
                    >
                      {tier.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};