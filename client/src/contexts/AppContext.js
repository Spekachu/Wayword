import React, { createContext, useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { ensureLanguagesLoaded, getEffectiveTarget } from '../api/fetchWords';
import {
  ASSOCIATIONS_KEY,
  PREFS_KEY,
  ONBOARDING_TIPS_KEY,
  migrateLegacyStorage,
} from '../utils/storageMigration';

export const AppContext = createContext();

export const WordProvider = ({ children }) => {
  migrateLegacyStorage();
  const { i18n } = useTranslation();
  const location = useLocation();

  const savedPrefs = (() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  })();

  const defaultUserLang = savedPrefs.userLanguage || 'en';
  const defaultLearningLang =
    savedPrefs.userLearningLanguage &&
    savedPrefs.userLearningLanguage !== defaultUserLang
      ? savedPrefs.userLearningLanguage
      : defaultUserLang === 'de'
      ? 'en'
      : 'de';

  const [selectedWord, setSelectedWord] = useState(null);
  const [selectedSticker, setSelectedSticker] = useState('');
  const [selectedSticker2, setSelectedSticker2] = useState('');
  const [selectedHighlight, setSelectedHighlight] = useState('#ffffff');
  const [activeContent, setActiveContent] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showHighlightPicker, setShowHighlightPicker] = useState(false);
  const [pinPosition, setPinPosition] = useState(null);
  const [hoverPinPosition, setHoverPinPosition] = useState(null);
  const [interactionMode, setInteractionMode] = useState(() =>
    savedPrefs.browseMode === 'marked' && savedPrefs.markedFilter === 'due' ? 'quiz' : 'explore'
  ); // 'explore' | 'quiz'
  const [focusWordId, setFocusWordId] = useState(null);

  const [browseMode, setBrowseMode] = useState(savedPrefs.browseMode || 'theme'); // 'grammar' | 'theme' | 'marked'
  const [selectedTheme, setSelectedTheme] = useState(savedPrefs.selectedTheme || 'kitchen');
  const [themeTier, setThemeTier] = useState(savedPrefs.themeTier || 'all'); // 'all' | 'starter' | 'mid' | 'advanced'
  const [markedFilter, setMarkedFilter] = useState(savedPrefs.markedFilter || 'all'); // 'all' | 'due' | 'mastered'
  const [layoutMode, setLayoutMode] = useState(savedPrefs.layoutMode || 'trail'); // 'trail' | 'island'
  const colorScheme = 'space';

  // Auto-enter Quiz mode whenever Due Review is loaded (manual or cached) and return to Explore when leaving
  const isInReviewMode = browseMode === 'marked' && markedFilter === 'due';
  const prevInReviewRef = useRef(isInReviewMode);
  useEffect(() => {
    if (isInReviewMode) {
      setInteractionMode('quiz');
    } else if (prevInReviewRef.current) {
      setInteractionMode('explore');
    }
    prevInReviewRef.current = isInReviewMode;
  }, [isInReviewMode]);

  const [partOfSpeech, set_partOfSpeech] = useState(savedPrefs.partOfSpeech || 'noun');
  const [cefrLevel, set_cefrLevel] = useState(savedPrefs.cefrLevel || 'a2');
  const [userLanguage, set_userLanguage] = useState(defaultUserLang);
  const [userLearningLanguage, set_userLearningLanguage] = useState(defaultLearningLang);
  const [languagesVersion, setLanguagesVersion] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(
    savedPrefs.zoomLevel || (window.innerWidth < 768 ? 0.72 : 0.88)
  );

  const [onboardingTips, setOnboardingTips] = useState(() => {
    try {
      const saved = localStorage.getItem(ONBOARDING_TIPS_KEY);
      if (saved) return JSON.parse(saved);
      // Returning users who already have saved progress start with tips off (can re-enable anytime on About)
      const existingAssoc = localStorage.getItem(ASSOCIATIONS_KEY);
      const hasProgress = existingAssoc && Object.keys(JSON.parse(existingAssoc) || {}).length > 0;
      return {
        mapTipDismissed: Boolean(hasProgress),
        cardTipDismissed: Boolean(hasProgress),
      };
    } catch {
      return { mapTipDismissed: false, cardTipDismissed: false };
    }
  });

  const persistOnboardingTips = React.useCallback((next) => {
    try {
      localStorage.setItem(ONBOARDING_TIPS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const dismissMapTip = React.useCallback(() => {
    setOnboardingTips((prev) => {
      if (prev.mapTipDismissed) return prev;
      const next = { ...prev, mapTipDismissed: true };
      persistOnboardingTips(next);
      return next;
    });
  }, [persistOnboardingTips]);

  const dismissCardTip = React.useCallback(() => {
    setOnboardingTips((prev) => {
      if (prev.cardTipDismissed) return prev;
      const next = { ...prev, cardTipDismissed: true };
      persistOnboardingTips(next);
      return next;
    });
  }, [persistOnboardingTips]);

  const resetOnboardingTips = React.useCallback(() => {
    const next = { mapTipDismissed: false, cardTipDismissed: false };
    setOnboardingTips(next);
    persistOnboardingTips(next);
  }, [persistOnboardingTips]);

  // Load only the 2 active language chunks on startup or when switching languages
  useEffect(() => {
    let cancelled = false;
    const effectiveTarget = getEffectiveTarget(userLanguage, userLearningLanguage);
    ensureLanguagesLoaded([userLanguage, effectiveTarget])
      .then(() => {
        if (!cancelled) setLanguagesVersion((v) => v + 1);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userLanguage, userLearningLanguage]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = 'space';
    }
  }, []);

  useEffect(() => {
    if (i18n.language !== userLanguage) {
      i18n.changeLanguage(userLanguage);
    }
  }, [userLanguage, i18n]);

  useEffect(() => {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({
          partOfSpeech,
          cefrLevel,
          browseMode,
          selectedTheme,
          themeTier,
          markedFilter,
          layoutMode,
          userLanguage,
          userLearningLanguage,
          zoomLevel,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [
    partOfSpeech,
    cefrLevel,
    browseMode,
    selectedTheme,
    themeTier,
    markedFilter,
    layoutMode,
    userLanguage,
    userLearningLanguage,
    zoomLevel,
  ]);

  useEffect(() => {
    setActiveContent(false);
    setShowEmojiPicker(false);
    setShowHighlightPicker(false);
    setSelectedWord(null);
    setPinPosition(null);
    setHoverPinPosition(null);
  }, [location.pathname]);

  const hoverTimerRef = React.useRef(null);

  const resetHoverPinPosition = React.useCallback(() => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = setTimeout(() => {
      setHoverPinPosition(null);
    }, 650);
  }, []);

  const holdHoverPinPosition = React.useCallback(() => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
  }, []);

  const resetContentWindow = React.useCallback(() => {
    setActiveContent(false);
    setShowEmojiPicker(false);
    setShowHighlightPicker(false);
    setSelectedWord(null);
    setPinPosition(null);
    setHoverPinPosition(null);
  }, []);

  const contextValue = React.useMemo(
    () => ({
      selectedWord,
      setSelectedWord,
      activeContent,
      setActiveContent,
      selectedSticker,
      setSelectedSticker,
      selectedSticker2,
      setSelectedSticker2,
      isDragging,
      setIsDragging,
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
      layoutMode,
      setLayoutMode,
      colorScheme,
      userLanguage,
      set_userLanguage,
      userLearningLanguage,
      set_userLearningLanguage,
      languagesVersion,
      showEmojiPicker,
      setShowEmojiPicker,
      selectedHighlight,
      setSelectedHighlight,
      showHighlightPicker,
      setShowHighlightPicker,
      zoomLevel,
      setZoomLevel,
      pinPosition,
      setPinPosition,
      hoverPinPosition,
      setHoverPinPosition,
      isHovering,
      setIsHovering,
      interactionMode,
      setInteractionMode,
      focusWordId,
      setFocusWordId,
      onboardingTips,
      dismissMapTip,
      dismissCardTip,
      resetOnboardingTips,
      resetContentWindow,
      resetHoverPinPosition,
      holdHoverPinPosition,
    }),
    [
      selectedWord,
      activeContent,
      selectedSticker,
      selectedSticker2,
      isDragging,
      partOfSpeech,
      cefrLevel,
      browseMode,
      selectedTheme,
      themeTier,
      markedFilter,
      layoutMode,
      colorScheme,
      userLanguage,
      userLearningLanguage,
      languagesVersion,
      showEmojiPicker,
      selectedHighlight,
      showHighlightPicker,
      zoomLevel,
      pinPosition,
      hoverPinPosition,
      isHovering,
      interactionMode,
      focusWordId,
      onboardingTips,
      dismissMapTip,
      dismissCardTip,
      resetOnboardingTips,
      resetContentWindow,
      resetHoverPinPosition,
      holdHoverPinPosition,
    ]
  );

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};
