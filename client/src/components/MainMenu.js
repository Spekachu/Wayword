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
  FaRoute,
  FaCompass,
  FaCircleInfo,
  FaCheck,
} from 'react-icons/fa6';
import WordWandererLogo from './WordWandererLogo';
import DraftIcon from './DraftIcon';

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
  const isMapRoute =
    location.pathname === '/' || location.pathname === '/trails' || location.pathname === '/map';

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

  const sheetRef = useRef(null);
  const sheetScrollRef = useRef(null);
  const sheetDragStartRef = useRef(null);
  const [sheetDragY, setSheetDragY] = useState(0);

  const handleFilterSheetTouchStart = (e) => {
    const touch = e.touches?.[0];
    if (!touch) return;
    const inScroll =
      sheetScrollRef.current && sheetScrollRef.current.contains(e.target);
    const scrollTop = sheetScrollRef.current?.scrollTop || 0;
    if (!inScroll || scrollTop <= 0) {
      sheetDragStartRef.current = {
        y: touch.clientY,
        t: performance.now(),
        inScroll,
      };
    } else {
      sheetDragStartRef.current = null;
    }
  };

  const handleFilterSheetTouchMove = (e) => {
    const start = sheetDragStartRef.current;
    const touch = e.touches?.[0];
    if (!start || !touch) return;
    const dy = touch.clientY - start.y;
    if (dy <= 0) {
      if (sheetDragY !== 0) setSheetDragY(0);
      if (start.inScroll) sheetDragStartRef.current = null;
      return;
    }
    if (start.inScroll && (sheetScrollRef.current?.scrollTop || 0) > 0) {
      sheetDragStartRef.current = null;
      return;
    }
    setSheetDragY(dy);
  };

  const handleFilterSheetTouchEnd = () => {
    const start = sheetDragStartRef.current;
    sheetDragStartRef.current = null;
    if (!start) return;
    const elapsed = Math.max(1, performance.now() - start.t);
    const velocity = sheetDragY / elapsed;
    if (sheetDragY > 65 || (sheetDragY > 24 && velocity > 0.32)) {
      setMobilePanel(null);
    }
    setSheetDragY(0);
  };

  useEffect(() => {
    const onClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
      if (
        headerRef.current &&
        !headerRef.current.contains(e.target) &&
        (!sheetRef.current || !sheetRef.current.contains(e.target))
      ) {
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
    <>
    <header
      ref={headerRef}
      className="pwa-header fixed top-0 left-0 right-0 z-30 bg-gradient-to-r from-[rgb(var(--ww-bar-from)/0.92)] via-[rgb(var(--ww-bar-via)/0.86)] to-[rgb(var(--ww-bar-to)/0.92)] backdrop-blur-xl border-b border-[rgb(var(--ww-border)/0.3)] shadow-lg shadow-black/25 pt-[env(safe-area-inset-top)]"
    >
      {/* Top Bar: Clean native app bar on mobile (with landscape safe-area sides), full bar on desktop */}
      <div className="max-w-7xl mx-auto pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] lg:px-5 h-13 sm:h-14 py-2 flex items-center justify-between gap-2">
        {/* Brand + Desktop Route Switcher */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-extrabold tracking-tight text-white text-base sm:text-lg active:scale-95 transition-transform"
          >
            <span className="w-7 h-7 rounded-lg overflow-hidden bg-gradient-to-br from-[#5a243d] via-[#3a1d28] to-[#1e1226] flex items-center justify-center shadow-md shadow-black/45 border border-amber-300/35 shrink-0">
              <WordWandererLogo className="w-full h-full" />
            </span>
            <span
              className={`${
                isMapRoute ? 'hidden lg:inline' : 'inline'
              } font-pacifico font-normal text-xl tracking-normal`}
            >
              Wayword
            </span>
          </Link>

          {/* Desktop-only top navigation (mobile uses the native Bottom Tab Bar) */}
          <nav className="hidden lg:flex items-center bg-white/5 border border-white/10 rounded-xl p-0.5 text-xs font-semibold">
            <Link
              to="/"
              className={`px-2.5 py-1 rounded-lg transition-colors whitespace-nowrap ${
                isMapRoute
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              {t('menu.map')}
            </Link>
            <Link
              to="/draft"
              className={`px-2.5 py-1 rounded-lg transition-colors whitespace-nowrap ${
                location.pathname === '/draft' || location.pathname === '/stream'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              {t('menu.stream', 'Draft')}
            </Link>
            <Link
              to="/atlas"
              className={`px-2.5 py-1 rounded-lg transition-colors whitespace-nowrap ${
                location.pathname === '/atlas'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              {t('menu.atlas')}
            </Link>
            <Link
              to="/about"
              className={`px-2.5 py-1 rounded-lg transition-colors whitespace-nowrap ${
                location.pathname === '/about'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              {t('menu.about')}
            </Link>
          </nav>
        </div>

        {/* Mobile / Tablet Center-Aligned Active Constellation Trigger (Map only) */}
        {isMapRoute && (
          <button
            type="button"
            onClick={() =>
              setMobilePanel((p) => (p === 'filters' ? null : 'filters'))
            }
            aria-label="Open word filters"
            className={`lg:hidden flex-1 max-w-[15rem] mx-auto inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all active:scale-95 ${
              mobilePanel === 'filters'
                ? 'bg-white text-slate-950 border-white shadow-sm'
                : 'bg-white/10 text-white border-white/15 hover:bg-white/15'
            }`}
          >
            <span className="shrink-0">{targetLangObj.flag}</span>
            <span className="truncate">{activeSummaryLabel}</span>
            {interactionMode === 'quiz' && <span className="text-[11px] shrink-0">🎯</span>}
            <FaChevronDown
              className={`text-[10px] shrink-0 transition-transform ${
                mobilePanel === 'filters' ? 'rotate-180' : ''
              }`}
            />
          </button>
        )}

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

        {/* Right Controls: Language Switcher + Mobile 1-Tap Search + Desktop Explore/Quiz */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Desktop Language Pair (also shown on Atlas/Stream/About mobile) */}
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
              title={t('menu.swapLanguages')}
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

          {/* Mobile 1-Tap Search Button (available on every page!) */}
          <button
            type="button"
            onClick={() =>
              setMobilePanel((p) => (p === 'search' ? null : 'search'))
            }
            aria-label={t('menu.searchWords')}
            title={t('menu.searchWords')}
            className={`lg:hidden w-8 h-8 rounded-full inline-flex items-center justify-center border transition-all active:scale-95 ${
              mobilePanel === 'search'
                ? 'bg-white text-slate-950 border-white shadow-sm'
                : 'bg-white/10 text-white/90 border-white/15 hover:bg-white/15'
            }`}
          >
            {mobilePanel === 'search' ? (
              <FaXmark className="text-xs" />
            ) : (
              <FaMagnifyingGlass className="text-xs" />
            )}
          </button>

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

      {/* MOBILE / TABLET DEDICATED SEARCH BAR (works from any page) */}
      {mobilePanel === 'search' && (
        <div className="lg:hidden border-t border-[rgb(var(--ww-border)/0.3)] bg-gradient-to-r from-[rgb(var(--ww-bar-from)/0.92)] via-[rgb(var(--ww-bar-via)/0.86)] to-[rgb(var(--ww-bar-to)/0.92)] backdrop-blur-2xl pl-[max(0.875rem,env(safe-area-inset-left))] pr-[max(0.875rem,env(safe-area-inset-right))] py-3 space-y-2">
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
            <div className="divide-y divide-white/[0.08] max-h-60 overflow-y-auto touch-pan-y">
              {searchResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectSearchResult(item)}
                  className="w-full px-1 py-2.5 text-left hover:bg-white/[0.05] flex items-center justify-between text-xs"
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
                  <span className="font-mono text-[10px] uppercase text-amber-200/80 ml-2 shrink-0">
                    {item.level} · {item.partOfSpeech}
                  </span>
                </button>
              ))}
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

    {/* NATIVE MOBILE FLOATING PILL TAB BAR (< lg, iOS 26 Liquid Glass style) */}
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[25] lg:hidden w-[min(calc(100vw-2.75rem),18.5rem)] rounded-full bg-gradient-to-r from-[rgb(var(--ww-bar-from)/0.62)] via-[rgb(var(--ww-bar-via)/0.52)] to-[rgb(var(--ww-bar-to)/0.62)] backdrop-blur-xl border border-white/20 shadow-[0_12px_36px_rgba(0,0,0,0.48)] px-1.5 py-1"
    >
      <div className="grid grid-cols-4 h-11">
        <Link
          to="/"
          className={`flex flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold transition-all active:scale-95 ${
            isMapRoute
              ? 'text-amber-300 bg-white/[0.12]'
              : 'text-slate-200/80 hover:text-white'
          }`}
        >
          <FaRoute className="text-[15px]" />
          <span className="leading-none">{t('menu.mapShort')}</span>
        </Link>

        <Link
          to="/draft"
          className={`flex flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold transition-all active:scale-95 ${
            location.pathname === '/draft' || location.pathname === '/stream'
              ? 'text-amber-300 bg-white/[0.12]'
              : 'text-slate-200/80 hover:text-white'
          }`}
        >
          <DraftIcon className="w-[17px] h-[17px]" />
          <span className="leading-none">{t('menu.stream', 'Draft')}</span>
        </Link>

        <Link
          to="/atlas"
          className={`relative flex flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold transition-all active:scale-95 ${
            location.pathname === '/atlas'
              ? 'text-amber-300 bg-white/[0.12]'
              : 'text-slate-200/80 hover:text-white'
          }`}
        >
          <span className="relative">
            <FaCompass className="text-[15px]" />
            {markedCounts.due > 0 && (
              <span className="absolute -top-0.5 -right-1.5 w-2 h-2 rounded-full bg-amber-300 ring-2 ring-[rgb(var(--ww-bar-via))]" />
            )}
          </span>
          <span className="leading-none">{t('menu.atlasShort')}</span>
        </Link>

        <Link
          to="/about"
          className={`flex flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold transition-all active:scale-95 ${
            location.pathname === '/about'
              ? 'text-amber-300 bg-white/[0.12]'
              : 'text-slate-200/80 hover:text-white'
          }`}
        >
          <FaCircleInfo className="text-[15px]" />
          <span className="leading-none">{t('menu.about')}</span>
        </Link>
      </div>
    </nav>

    {/* NATIVE MOBILE FILTER BOTTOM SHEET (< lg, Map route — smooth slide up & down) */}
    {isMapRoute && (
      <div
        aria-hidden={mobilePanel !== 'filters'}
        className={`fixed inset-0 z-50 lg:hidden flex flex-col justify-end bg-black/50 backdrop-blur-[2px] transition-opacity duration-250 ${
          mobilePanel === 'filters'
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setMobilePanel(null)}
      >
        <div
          ref={sheetRef}
          onClick={(e) => e.stopPropagation()}
          onTouchStart={handleFilterSheetTouchStart}
          onTouchMove={handleFilterSheetTouchMove}
          onTouchEnd={handleFilterSheetTouchEnd}
          style={
            sheetDragY > 0
              ? { transform: `translateY(${sheetDragY}px)`, transition: 'none' }
              : undefined
          }
          className={`relative w-full max-w-xl mx-auto bg-gradient-to-b from-[rgb(var(--ww-bar-from)/0.92)] via-[rgb(var(--ww-bar-via)/0.88)] to-[rgb(var(--ww-bar-to)/0.94)] backdrop-blur-2xl border-t border-[rgb(var(--ww-border)/0.4)] rounded-t-3xl shadow-2xl shadow-black/70 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-2.5 pb-[calc(env(safe-area-inset-bottom)+1rem)] space-y-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            mobilePanel === 'filters' ? 'translate-y-0' : 'translate-y-full'
          }`}
        >
          {/* Native Sheet Grab Handle */}
          <div className="w-10 h-1 rounded-full bg-white/25 mx-auto" />

          {/* Sheet Header: Language Pair + Explore/Quiz + Top-Right Close X */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <div className="flex items-center bg-white/[0.07] rounded-xl px-2 py-1.5 text-xs">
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
                  title={t('menu.swapLanguages')}
                  className="mx-1 p-1 rounded-md text-amber-300/90 hover:text-white active:scale-95 transition-transform"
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

              <div className="flex items-center bg-white/[0.07] rounded-xl p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setInteractionMode('explore')}
                  className={`px-2.5 py-1 rounded-lg transition-colors ${
                    interactionMode === 'explore'
                      ? 'bg-[rgb(var(--ww-accent))] text-white'
                      : 'text-slate-300'
                  }`}
                >
                  {t('menu.explore')}
                </button>
                <button
                  type="button"
                  onClick={() => setInteractionMode('quiz')}
                  className={`px-2.5 py-1 rounded-lg transition-colors inline-flex items-center gap-1 ${
                    interactionMode === 'quiz'
                      ? 'bg-amber-400 text-slate-950 font-bold'
                      : 'text-slate-300'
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

            <button
              type="button"
              onClick={() => setMobilePanel(null)}
              aria-label={t('menu.close')}
              title={t('menu.close')}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white inline-flex items-center justify-center shrink-0 active:scale-95 transition-all"
            >
              <FaXmark className="text-sm" />
            </button>
          </div>

          {/* Full-Width Segmented Mode Switch: Themes | Levels | Saved */}
          <div className="grid grid-cols-3 bg-white/[0.06] rounded-xl p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setBrowseMode('theme');
                resetContentWindow();
              }}
              className={`py-1.5 rounded-lg transition-all ${
                browseMode === 'theme'
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              🏷️ {t('menu.themesMode')}
            </button>
            <button
              type="button"
              onClick={() => {
                setBrowseMode('grammar');
                resetContentWindow();
              }}
              className={`py-1.5 rounded-lg transition-all ${
                browseMode === 'grammar'
                  ? 'bg-[rgb(var(--ww-accent))] text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {t('menu.levelsMode')}
            </button>
            <button
              type="button"
              onClick={() => {
                setBrowseMode('marked');
                resetContentWindow();
              }}
              className={`relative py-1.5 rounded-lg transition-all ${
                browseMode === 'marked'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              ⭐ {t('menu.savedMode')}
              {markedCounts.due > 0 && browseMode !== 'marked' && (
                <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-amber-400" />
              )}
            </button>
          </div>

          {/* Scrollable Sheet Content */}
          <div ref={sheetScrollRef} className="max-h-[55dvh] overflow-y-auto touch-pan-y pr-0.5">
            {browseMode === 'marked' ? (
              <div className="divide-y divide-white/[0.08] border-t border-white/10">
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
                      className={`w-full flex items-center justify-between py-3.5 px-2 text-sm transition-colors ${
                        active ? 'text-amber-300 font-bold' : 'text-slate-200 hover:bg-white/[0.04]'
                      }`}
                    >
                      <span>{f.label}</span>
                      <span className="flex items-center gap-2 font-mono text-xs text-slate-400">
                        <span>{f.count}</span>
                        {active && <FaCheck className="text-amber-300 text-xs" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : browseMode === 'grammar' ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                    CEFR Level
                  </p>
                  <div className="grid grid-cols-6 gap-1.5">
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
                          className={`py-2 rounded-xl text-xs font-bold uppercase transition-all active:scale-95 ${
                            active
                              ? 'bg-gradient-to-r from-[rgb(var(--ww-accent-grad-from))] to-[rgb(var(--ww-accent))] text-white shadow-sm'
                              : 'bg-white/[0.06] text-slate-200 hover:bg-white/12'
                          }`}
                        >
                          {lvl}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                    Part of Speech
                  </p>
                  <div className="divide-y divide-white/[0.08] border-t border-white/10">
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
                          className={`w-full flex items-center justify-between py-3 px-2 text-sm transition-colors ${
                            active
                              ? 'text-amber-300 font-bold'
                              : 'text-slate-200 hover:bg-white/[0.04]'
                          }`}
                        >
                          <span>{t(`partOfSpeech.${pos}`)}</span>
                          {active && <FaCheck className="text-amber-300 text-xs" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Inline Level Filter Bar */}
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
                    Level
                  </span>
                  <div className="flex items-center gap-1">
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
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                            active
                              ? 'bg-amber-300 text-slate-950'
                              : 'bg-white/[0.06] text-slate-300 hover:text-white'
                          }`}
                        >
                          {tier.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Grouped 2-Column Ruled Theme Ledger */}
                <div className="space-y-4">
                  {THEME_GROUPS.map((grp) => {
                    const groupThemes = THEMES.filter((th) => th.group === grp.id);
                    return (
                      <div key={grp.id} className="space-y-1.5">
                        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-amber-300/75">
                          {grp.label}
                        </p>
                        <div className="grid grid-cols-2 border-t border-white/10">
                          {groupThemes.map((th) => {
                            const active = selectedTheme === th.id;
                            return (
                              <button
                                key={th.id}
                                type="button"
                                onClick={() => {
                                  setSelectedTheme(th.id);
                                  resetContentWindow();
                                }}
                                className={`flex items-center justify-between gap-2 py-2.5 px-2 border-b border-white/[0.07] text-left text-xs transition-colors active:scale-95 ${
                                  active
                                    ? 'text-amber-300 font-bold bg-amber-300/[0.08]'
                                    : 'text-slate-200 hover:bg-white/[0.04]'
                                }`}
                              >
                                <span className="inline-flex items-center gap-2 min-w-0">
                                  <span className="text-sm shrink-0">{th.icon}</span>
                                  <span className="truncate">{t(`themes.${th.id}`)}</span>
                                </span>
                                {active && <FaCheck className="text-[10px] text-amber-300 shrink-0" />}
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
        </div>
      </div>
    )}
    </>
  );
};