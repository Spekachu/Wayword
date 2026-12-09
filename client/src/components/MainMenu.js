import React, { useState, useContext, useRef, useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AppContext } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from 'react-i18next';
import { searchAllWords, THEMES, THEME_GROUPS } from '../api/fetchWords';
import { isWordMarked, isWordMastered, isWordDueForReview } from '../utils/srs';
import {
  FaArrowRightArrowLeft,
  FaMagnifyingGlass,
  FaFire,
  FaXmark,
  FaChevronDown,
} from 'react-icons/fa6';
import WordWandererLogo from './WordWandererLogo';

const LANGUAGES = [
  { code: 'en', flag: '🇬🇧', short: 'EN' },
  { code: 'de', flag: '🇦🇹', short: 'DE' },
  { code: 'fr', flag: '🇫🇷', short: 'FR' },
  { code: 'es', flag: '🇪🇸', short: 'ES' },
  { code: 'it', flag: '🇮🇹', short: 'IT' },
  { code: 'pt', flag: '🇵🇹', short: 'PT' },
  { code: 'ja', flag: '🇯🇵', short: 'JA' },
];

const LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];
const POS_LIST = ['verb', 'noun', 'adjective', 'phrase', 'connector'];
const THEME_TIERS = [
  { id: 'all', label: 'All' },
  { id: 'starter', label: 'A1–A2' },
  { id: 'mid', label: 'B1–B2' },
  { id: 'advanced', label: 'C1–C2' },
];

const THEME_ICON_MAP = Object.fromEntries(THEMES.map((th) => [th.id, th.icon]));

export const MainMenu = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { quizStats, userWordAssociations } = useAuth();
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
    markedFilter,
    setMarkedFilter,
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
  const [mobilePanel, setMobilePanel] = useState(null); // null | 'filters' | 'search'
  const searchRef = useRef(null);
  const headerRef = useRef(null);

  // Counts for the "My Words" constellation filters
  const markedCounts = useMemo(() => {
    const now = Date.now();
    let all = 0;
    let due = 0;
    let mastered = 0;
    for (const a of Object.values(userWordAssociations || {})) {
      if (isWordMarked(a, userLearningLanguage)) all += 1;
      if (isWordDueForReview(a, userLearningLanguage, now)) due += 1;
      if (isWordMastered(a, userLearningLanguage)) mastered += 1;
    }
    return { all, due, mastered };
  }, [userWordAssociations, userLearningLanguage]);

  const MARKED_FILTERS = [
    { id: 'all', label: `⭐ ${t('saved.allMarked')}`, count: markedCounts.all },
    { id: 'due', label: `⏰ ${t('saved.due')}`, count: markedCounts.due },
    { id: 'mastered', label: `✓ ${t('card.mastered')}`, count: markedCounts.mastered },
  ];

  const searchResults = query.trim()
    ? searchAllWords(query, userLanguage, userLearningLanguage, 10)
    : [];

  useEffect(() => {
    const onClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setMobilePanel(null);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    setMobilePanel(null);
  }, [location.pathname]);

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
    setMobilePanel(null);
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
      setMobilePanel(null);
      setQuery('');
      e.currentTarget.blur();
    } else if (e.key === 'Enter' && searchResults.length > 0) {
      e.preventDefault();
      handleSelectSearchResult(searchResults[0]);
    }
  };

  const activeSummaryLabel =
    browseMode === 'marked'
      ? markedFilter === 'due'
        ? `⏰ ${t('saved.due')} (${markedCounts.due})`
        : `⭐ ${t('menu.savedMode')}`
      : browseMode === 'theme'
      ? `${THEME_ICON_MAP[selectedTheme] || '🏷️'} ${t(`themes.${selectedTheme}`)}`
      : `${cefrLevel.toUpperCase()} · ${t(`partOfSpeech.${partOfSpeech}`)}`;

  const targetLangObj = LANGUAGES.find((l) => l.code === userLearningLanguage) || LANGUAGES[1];

  return (
    <header
      ref={headerRef}
      className="pwa-header fixed top-0 left-0 right-0 z-30 bg-gradient-to-r from-[rgb(var(--ww-bar-from)/0.9)] via-[rgb(var(--ww-bar-via)/0.8)] to-[rgb(var(--ww-bar-to)/0.9)] backdrop-blur-xl border-b border-[rgb(var(--ww-border)/0.3)] shadow-lg shadow-black/25 pt-[env(safe-area-inset-top)]"
    >
      {/* Top Bar: Single sleek row on mobile, full controls on desktop */}
      <div className="max-w-7xl mx-auto px-2.5 sm:px-5 h-13 sm:h-14 py-2 flex items-center justify-between gap-2">
        {/* Brand + Route Switcher */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-extrabold tracking-tight text-white text-base sm:text-lg"
          >
            <span className="w-7 h-7 rounded-lg overflow-hidden bg-gradient-to-br from-[#5a243d] via-[#3a1d28] to-[#1e1226] flex items-center justify-center shadow-md shadow-black/45 border border-amber-300/35">
              <WordWandererLogo className="w-full h-full" />
            </span>
            <span className="hidden sm:inline font-pacifico font-normal text-xl tracking-normal">
              Wayword
            </span>
          </Link>

          <nav className="flex items-center bg-white/5 border border-white/10 rounded-xl p-0.5 text-[11px] sm:text-xs font-semibold">
            <Link
              to="/"
              className={`px-2 sm:px-2.5 py-1 rounded-lg transition-colors whitespace-nowrap ${
                isMapRoute
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <span className="sm:hidden">{t('menu.mapShort')}</span>
              <span className="hidden sm:inline">{t('menu.map')}</span>
            </Link>
            <Link
              to="/stream"
              className={`px-2 sm:px-2.5 py-1 rounded-lg transition-colors whitespace-nowrap ${
                location.pathname === '/stream'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              {t('menu.stream', 'Stream')}
            </Link>
            <Link
              to="/atlas"
              className={`px-2 sm:px-2.5 py-1 rounded-lg transition-colors whitespace-nowrap ${
                location.pathname === '/atlas'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <span className="sm:hidden">{t('menu.atlasShort')}</span>
              <span className="hidden sm:inline">{t('menu.atlas')}</span>
            </Link>
            <Link
              to="/about"
              className={`px-2 sm:px-2.5 py-1 rounded-lg transition-colors whitespace-nowrap ${
                location.pathname === '/about'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              {t('menu.about')}
            </Link>
          </nav>
        </div>

        {/* Desktop Search Input */}
        <div ref={searchRef} className="relative flex-1 max-w-xs hidden lg:block">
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
            <div className="absolute left-0 right-0 mt-1.5 bg-[rgb(var(--ww-dropdown-bg)/0.95)] backdrop-blur-xl border border-white/15 rounded-2xl shadow-2xl overflow-hidden z-50 max-h-80 overflow-y-auto">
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
                      {item.targetReading && (
                        <span className="ml-1 font-normal text-amber-200/85">
                          {item.targetReading}
                        </span>
                      )}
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

        {/* Right Controls: Compact Mobile Triggers OR Full Desktop Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile / Tablet Compact Active Constellation Pill (opens clean drawer) */}
          {isMapRoute && (
            <button
              type="button"
              onClick={() =>
                setMobilePanel((p) => (p === 'filters' ? null : 'filters'))
              }
              aria-label="Open word filters"
              className={`lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                mobilePanel === 'filters'
                  ? 'bg-white text-slate-950 border-white shadow-sm'
                  : 'bg-white/10 text-white border-white/20 hover:bg-white/15'
              }`}
            >
              <span>{targetLangObj.flag}</span>
              <span className="max-w-[7.5rem] truncate">{activeSummaryLabel}</span>
              {interactionMode === 'quiz' && <span className="text-[11px]">🎯</span>}
              <FaChevronDown
                className={`text-[10px] transition-transform ${
                  mobilePanel === 'filters' ? 'rotate-180' : ''
                }`}
              />
            </button>
          )}

          {/* Mobile / Tablet Search Button */}
          {isMapRoute && (
            <button
              type="button"
              onClick={() =>
                setMobilePanel((p) => (p === 'search' ? null : 'search'))
              }
              aria-label="Search words"
              className={`lg:hidden p-2 rounded-xl border text-xs transition-colors ${
                mobilePanel === 'search'
                  ? 'bg-white text-slate-950 border-white'
                  : 'bg-white/10 text-white border-white/15'
              }`}
            >
              {mobilePanel === 'search' ? <FaXmark /> : <FaMagnifyingGlass />}
            </button>
          )}

          {/* Desktop Language Pair (also shown on Atlas mobile) */}
          <div
            className={`${
              isMapRoute ? 'hidden lg:flex' : 'flex'
            } items-center bg-white/10 border border-white/15 rounded-xl px-1.5 py-1 text-xs`}
          >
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

          {/* Desktop Explore/Quiz toggle */}
          {isMapRoute && (
            <div className="hidden lg:flex items-center bg-white/10 border border-white/15 rounded-xl p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setInteractionMode('explore')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  interactionMode === 'explore'
                    ? 'bg-[rgb(var(--ww-accent))] text-white shadow-sm'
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
        </div>
      </div>

      {/* MOBILE / TABLET COLLAPSIBLE SEARCH PANEL */}
      {isMapRoute && mobilePanel === 'search' && (
        <div className="lg:hidden border-t border-white/10 bg-[rgb(var(--ww-drawer-search)/0.95)] px-3 py-2.5 space-y-2">
          <div className="relative flex items-center">
            <FaMagnifyingGlass className="absolute left-3 text-slate-400 text-xs pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={query}
              onKeyDown={handleSearchKeyDown}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder={t('menu.searchPlaceholder')}
              className="w-full pl-8 pr-8 py-2 rounded-xl bg-white/10 border border-white/15 text-base sm:text-xs text-white placeholder-slate-400 focus:outline-none focus:border-amber-300/70"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 text-slate-300 hover:text-white"
              >
                <FaXmark className="text-xs" />
              </button>
            )}
          </div>

          {searchResults.length > 0 && query && (
            <div className="bg-[rgb(var(--ww-search-box))] border border-white/15 rounded-xl overflow-hidden max-h-56 overflow-y-auto touch-pan-y">
              {searchResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectSearchResult(item)}
                  className="w-full px-3 py-2.5 text-left hover:bg-white/10 flex items-center justify-between text-xs border-b border-white/5 last:border-0"
                >
                  <span className="truncate text-white font-semibold">
                    {item.targetText}
                    {item.targetReading && (
                      <span className="ml-1 font-normal text-amber-200/85">
                        {item.targetReading}
                      </span>
                    )}{' '}
                    <span className="text-slate-400 font-normal">· {item.sourceText}</span>
                  </span>
                  <span className="text-[10px] uppercase text-rose-200 ml-2 shrink-0">
                    {item.level} · {item.partOfSpeech}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MOBILE / TABLET COLLAPSIBLE FILTERS DRAWER */}
      {isMapRoute && mobilePanel === 'filters' && (
        <div className="lg:hidden border-t border-white/10 bg-[rgb(var(--ww-drawer-bg)/0.95)] backdrop-blur-2xl px-3.5 py-3 space-y-3 max-h-[75dvh] overflow-y-auto touch-pan-y">
          {/* Languages + Explore/Quiz Mode */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center bg-white/10 border border-white/15 rounded-xl px-2 py-1 text-xs">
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
                className="mx-1 p-1 rounded-md text-indigo-300 hover:text-white"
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

            <div className="flex items-center bg-white/10 border border-white/15 rounded-xl p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setInteractionMode('explore')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  interactionMode === 'explore'
                    ? 'bg-[rgb(var(--ww-accent))] text-white'
                    : 'text-slate-200'
                }`}
              >
                {t('menu.explore')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setInteractionMode('quiz');
                  setMobilePanel(null);
                }}
                className={`px-2.5 py-1 rounded-lg transition-colors inline-flex items-center gap-1 ${
                  interactionMode === 'quiz'
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'text-slate-200'
                }`}
              >
                🎯 {t('menu.quiz')}
                {quizStats.streak > 0 && (
                  <span className="text-[10px] font-extrabold text-orange-600 bg-white/90 px-1 rounded-full">
                    {quizStats.streak}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* CEFR vs Situational Themes Switch */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center bg-black/30 border border-white/15 rounded-lg p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setBrowseMode('grammar');
                  resetContentWindow();
                }}
                className={`px-3 py-1 rounded-md transition-colors ${
                  browseMode === 'grammar'
                    ? 'bg-[rgb(var(--ww-accent))] text-white'
                    : 'text-rose-200/80'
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
                className={`px-3 py-1 rounded-md transition-colors ${
                  browseMode === 'theme'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-rose-200/80'
                }`}
              >
                🏷️ {t('menu.themesMode')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setBrowseMode('marked');
                  resetContentWindow();
                }}
                className={`relative px-3 py-1 rounded-md transition-colors ${
                  browseMode === 'marked'
                    ? 'bg-white text-slate-950'
                    : 'text-rose-200/80'
                }`}
              >
                ⭐ {t('menu.savedMode')}
                {markedCounts.due > 0 && browseMode !== 'marked' && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-400" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobilePanel(null)}
              className="px-3 py-1 rounded-lg bg-white/10 text-xs font-semibold text-slate-200 hover:text-white"
            >
              {t('menu.done')}
            </button>
          </div>

          {browseMode === 'marked' ? (
            <div className="flex items-center gap-1.5 flex-wrap">
              {MARKED_FILTERS.map((f) => {
                const active = markedFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setMarkedFilter(f.id);
                      if (f.id === 'due') {
                        setInteractionMode('quiz');
                        setMobilePanel(null);
                      }
                      resetContentWindow();
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      active
                        ? 'bg-white text-slate-950 shadow-sm font-bold'
                        : 'bg-white/5 text-slate-200 hover:bg-white/15'
                    }`}
                  >
                    {f.label} <span className="opacity-60">({f.count})</span>
                  </button>
                );
              })}
            </div>
          ) : browseMode === 'grammar' ? (
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 flex-wrap">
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
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase transition-all ${
                        active
                          ? 'bg-gradient-to-r from-[rgb(var(--ww-accent-grad-from))] to-[rgb(var(--ww-accent))] text-white border border-rose-200/40'
                          : 'bg-white/5 text-slate-200 hover:bg-white/15'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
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
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                        active
                          ? 'bg-white text-slate-950 shadow-sm'
                          : 'bg-white/5 text-slate-200 hover:bg-white/15'
                      }`}
                    >
                      {t(`partOfSpeech.${pos}`)}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* CEFR Tier filter pinned at top so it's always 1 tap away */}
              <div className="flex items-center justify-between gap-2 pb-1 border-b border-white/10">
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-200/70">
                  Level
                </span>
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
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                          active
                            ? 'bg-gradient-to-r from-[rgb(var(--ww-accent-grad-from))] to-[rgb(var(--ww-accent))] text-white border border-rose-200/40'
                            : 'bg-white/5 text-slate-200 hover:bg-white/15'
                        }`}
                      >
                        {tier.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 20 themes organized into 4 scannable categories */}
              <div className="space-y-2.5">
                {THEME_GROUPS.map((grp) => {
                  const groupThemes = THEMES.filter((th) => th.group === grp.id);
                  return (
                    <div key={grp.id} className="space-y-1.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-rose-200/65 px-0.5">
                        {grp.label}
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {groupThemes.map((th) => {
                          const active = selectedTheme === th.id;
                          return (
                            <button
                              key={th.id}
                              type="button"
                              onClick={() => {
                                setSelectedTheme(th.id);
                                resetContentWindow();
                                setMobilePanel(null);
                              }}
                              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-1 ${
                                active
                                  ? 'bg-white text-slate-950 shadow-sm font-bold'
                                  : 'bg-white/5 text-slate-200 hover:bg-white/15'
                              }`}
                            >
                              <span>{th.icon}</span>
                              <span>{t(`themes.${th.id}`)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* DESKTOP ALWAYS-VISIBLE SUB-BAR (single-line, never wraps on mid-range screens) */}
      {isMapRoute && (
        <div className="hidden lg:block border-t border-white/10 bg-[rgb(var(--ww-drawer-bar)/0.8)]">
          <div className="max-w-7xl mx-auto px-5 py-2 flex flex-nowrap items-center justify-between gap-3">
            {/* Left Mode Toggle + Horizontally Scrollable Primary Rail */}
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <div className="flex items-center bg-black/30 border border-white/15 rounded-lg p-0.5 text-[11px] font-bold shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setBrowseMode('grammar');
                    resetContentWindow();
                  }}
                  className={`px-2 py-0.5 rounded-md transition-colors whitespace-nowrap ${
                    browseMode === 'grammar'
                      ? 'bg-[rgb(var(--ww-accent))] text-white'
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
                  className={`px-2 py-0.5 rounded-md transition-colors whitespace-nowrap ${
                    browseMode === 'theme'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-rose-200/80 hover:text-white'
                  }`}
                >
                  🏷️ {t('menu.themesMode')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBrowseMode('marked');
                    resetContentWindow();
                  }}
                  title={t('saved.modeHint')}
                  className={`relative px-2 py-0.5 rounded-md transition-colors whitespace-nowrap ${
                    browseMode === 'marked'
                      ? 'bg-white text-slate-950'
                      : 'text-rose-200/80 hover:text-white'
                  }`}
                >
                  ⭐ {t('menu.savedMode')}
                  {markedCounts.due > 0 && browseMode !== 'marked' && (
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-400" />
                  )}
                </button>
              </div>

              {browseMode === 'marked' ? (
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar whitespace-nowrap">
                  {MARKED_FILTERS.map((f) => {
                    const active = markedFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setMarkedFilter(f.id);
                          if (f.id === 'due') {
                            setInteractionMode('quiz');
                          }
                          resetContentWindow();
                        }}
                        className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold transition-all shrink-0 whitespace-nowrap ${
                          active
                            ? 'bg-white text-slate-950 shadow-sm font-bold'
                            : 'bg-white/5 text-slate-200 hover:bg-white/15 hover:text-white'
                        }`}
                      >
                        {f.label} <span className="opacity-60">({f.count})</span>
                      </button>
                    );
                  })}
                </div>
              ) : browseMode === 'grammar' ? (
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar whitespace-nowrap">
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
                        className={`px-2.5 py-0.5 rounded-lg text-xs font-bold uppercase transition-all shrink-0 ${
                          active
                            ? 'bg-gradient-to-r from-[rgb(var(--ww-accent-grad-from))] to-[rgb(var(--ww-accent))] text-white shadow-sm border border-rose-200/40'
                            : 'bg-white/5 text-slate-200 hover:bg-white/15 hover:text-white'
                        }`}
                      >
                        {lvl}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar whitespace-nowrap">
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
                        className={`px-2 py-0.5 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1 shrink-0 whitespace-nowrap ${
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

            {/* Right Secondary Rail (never wraps) */}
            {browseMode === 'marked' ? (
              <div className="flex items-center gap-1 shrink-0 whitespace-nowrap">
                <Link
                  to="/atlas"
                  className="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-white/5 text-slate-200 hover:bg-white/15 hover:text-white transition-all"
                >
                  💾 {t('saved.backupLink')}
                </Link>
              </div>
            ) : browseMode === 'grammar' ? (
              <div className="flex items-center gap-1 shrink-0 whitespace-nowrap">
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
                      className={`px-3 py-0.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
                        active
                          ? 'bg-white text-slate-950 shadow-sm'
                          : 'bg-white/5 text-slate-200 hover:bg-white/15 hover:text-white'
                      }`}
                    >
                      {t(`partOfSpeech.${pos}`)}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center gap-1 shrink-0 whitespace-nowrap">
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
                      className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold transition-all shrink-0 ${
                        active
                          ? 'bg-gradient-to-r from-[rgb(var(--ww-accent-grad-from))] to-[rgb(var(--ww-accent))] text-white border border-rose-200/40'
                          : 'bg-white/5 text-slate-200 hover:bg-white/15 hover:text-white'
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