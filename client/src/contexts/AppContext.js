import React, { createContext, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { ensureLanguagesLoaded, getEffectiveTarget } from '../api/fetchWords';

export const AppContext = createContext();

export const WordProvider = ({ children }) => {
  const { i18n } = useTranslation();
  const location = useLocation();

  const savedPrefs = (() => {
    try {
      const raw = localStorage.getItem('wordWanderer_preferences');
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
  const [interactionMode, setInteractionMode] = useState('explore'); // 'explore' | 'quiz'
  const [focusWordId, setFocusWordId] = useState(null);

  const [browseMode, setBrowseMode] = useState(savedPrefs.browseMode || 'grammar'); // 'grammar' | 'theme' | 'marked'
  const [selectedTheme, setSelectedTheme] = useState(savedPrefs.selectedTheme || 'kitchen');
  const [themeTier, setThemeTier] = useState(savedPrefs.themeTier || 'all'); // 'all' | 'starter' | 'mid' | 'advanced'
  const [markedFilter, setMarkedFilter] = useState(savedPrefs.markedFilter || 'all'); // 'all' | 'due' | 'mastered'
  const [layoutMode, setLayoutMode] = useState(savedPrefs.layoutMode || 'trail'); // 'trail' | 'island'
  const colorScheme = 'space';

  const [partOfSpeech, set_partOfSpeech] = useState(savedPrefs.partOfSpeech || 'noun');
  const [cefrLevel, set_cefrLevel] = useState(savedPrefs.cefrLevel || 'a2');
  const [userLanguage, set_userLanguage] = useState(defaultUserLang);
  const [userLearningLanguage, set_userLearningLanguage] = useState(defaultLearningLang);
  const [languagesVersion, setLanguagesVersion] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(
    savedPrefs.zoomLevel || (window.innerWidth < 768 ? 0.72 : 0.88)
  );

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
        'wordWanderer_preferences',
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

  return (
    <AppContext.Provider
      value={{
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
        resetContentWindow,
        resetHoverPinPosition,
        holdHoverPinPosition,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
