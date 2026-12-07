import React, { useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { AppContext } from '../contexts/AppContext';
import { WordMapContext } from '../contexts/WordMapContext';
import { useAuth } from '../contexts/AuthContext';
import { THEMES, getNextConstellationStart } from '../api/fetchWords';
import {
  getSrs,
  isWordDueForReview,
  isWordMarked,
  isWordMastered,
  formatNextReview,
  SRS_LADDER_DAYS,
} from '../utils/srs';
import EmojiPicker, { EmojiStyle } from 'emoji-picker-react';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../contexts/NotificationContext';
import {
  FaVolumeHigh,
  FaXmark,
  FaCheck,
  FaLightbulb,
  FaArrowRight,
  FaCompass,
  FaChevronUp,
  FaChevronDown,
  FaChevronLeft,
  FaChevronRight,
  FaTableList,
  FaPlus,
} from 'react-icons/fa6';
import { RiEmojiStickerLine } from 'react-icons/ri';
import { PiHighlighterDuotone } from 'react-icons/pi';
import { isBottomSheetViewport } from '../utils/wordMapCalculations';
import { extractFirstEmoji } from '../utils/emoji';
import { getNounGenderTextColor } from '../utils/nounGender';
import VerbConjugationModal from './VerbConjugationModal';

const HIGHLIGHT_SWATCHES = [
  { color: '#ffffff', label: 'Clear highlight' },
  { color: '#fef08a', label: 'Solar' },
  { color: '#d9f99d', label: 'Lime' },
  { color: '#bbf7d0', label: 'Mint' },
  { color: '#99f6e4', label: 'Teal' },
  { color: '#bae6fd', label: 'Sky' },
  { color: '#c7d2fe', label: 'Periwinkle' },
  { color: '#ddd6fe', label: 'Iris' },
  { color: '#fbcfe8', label: 'Rose' },
  { color: '#fecaca', label: 'Coral' },
  { color: '#fed7aa', label: 'Amber' },
];

const LANG_META = [
  { code: 'en', flag: '🇬🇧', label: 'EN' },
  { code: 'de', flag: '🇦🇹', label: 'DE' },
  { code: 'fr', flag: '🇫🇷', label: 'FR' },
  { code: 'es', flag: '🇪🇸', label: 'ES' },
  { code: 'it', flag: '🇮🇹', label: 'IT' },
  { code: 'pt', flag: '🇵🇹', label: 'PT' },
];

const SPEECH_LOCALE = {
  en: 'en-US',
  de: 'de-DE',
  fr: 'fr-FR',
  es: 'es-ES',
  it: 'it-IT',
  pt: 'pt-PT',
};

const THEME_ICON_MAP = Object.fromEntries(THEMES.map((th) => [th.id, th.icon]));

const ContentWindow = () => {
  const { t } = useTranslation();
  const { addNotification } = useNotification();
  const {
    userWordAssociations,
    toggleMasteredWord,
    recordQuizResult,
    recordReviewResult,
  } = useAuth();
  const {
    selectedWord,
    setSelectedWord,
    activeContent,
    setActiveContent,
    selectedSticker,
    setSelectedSticker,
    selectedSticker2,
    setSelectedSticker2,
    showEmojiPicker,
    setShowEmojiPicker,
    selectedHighlight,
    setSelectedHighlight,
    showHighlightPicker,
    setShowHighlightPicker,
    userLanguage,
    userLearningLanguage,
    interactionMode,
    setFocusWordId,
    setPinPosition,
    browseMode,
    setBrowseMode,
    selectedTheme,
    setSelectedTheme,
    themeTier,
    setThemeTier,
    cefrLevel,
    set_cefrLevel,
    partOfSpeech,
    set_partOfSpeech,
    markedFilter,
  } = useContext(AppContext);
  const { currentWordList, cancelAutoPan } = useContext(WordMapContext);

  const [showPolyglot, setShowPolyglot] = useState(false);
  const [showConjugation, setShowConjugation] = useState(false);
  const [nativeEmojiInput, setNativeEmojiInput] = useState('');
  const [activeStickerSlot, setActiveStickerSlot] = useState(1); // 1 = main, 2 = optional secondary
  const [showVisualEmojiGrid, setShowVisualEmojiGrid] = useState(false);
  const [wrongAttempts, setWrongAttempts] = useState({});
  const [answeredCorrectly, setAnsweredCorrectly] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [isBottomSheet, setIsBottomSheet] = useState(() => isBottomSheetViewport());
  const sheetTouchStartY = useRef(null);
  const nativeEmojiInputRef = useRef(null);
  const isTouchDevice =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(pointer: coarse)').matches);

  useEffect(() => {
    const onResize = () => setIsBottomSheet(isBottomSheetViewport());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setWrongAttempts({});
    setAnsweredCorrectly(false);
    setShowEmojiPicker(false);
    setShowVisualEmojiGrid(false);
    setShowConjugation(false);
    setNativeEmojiInput('');
    setActiveStickerSlot(1);
    setMobileExpanded(false);
    if (interactionMode === 'quiz') {
      setShowHighlightPicker(false);
    }
  }, [selectedWord?.id, interactionMode, setShowEmojiPicker, setShowHighlightPicker]);

  const playPronunciation = useCallback(
    (text, langCode = userLearningLanguage, rate = 1.0) => {
      if (!text || !('speechSynthesis' in window)) return;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = SPEECH_LOCALE[langCode] || langCode;
      utterance.rate = rate;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    },
    [userLearningLanguage]
  );

  const closeCard = useCallback(() => {
    cancelAutoPan();
    setActiveContent(false);
    setShowEmojiPicker(false);
    setShowHighlightPicker(false);
    setShowConjugation(false);
    setSelectedWord(null);
    setPinPosition(null);
  }, [cancelAutoPan, setActiveContent, setShowEmojiPicker, setShowHighlightPicker, setSelectedWord, setPinPosition]);

  // Build 4 multiple-choice options for Quiz Mode
  const quizOptions = useMemo(() => {
    if (!selectedWord || !currentWordList?.length) return [];
    const correctOption = {
      id: selectedWord.id,
      sourceText: selectedWord.translations.source.translation,
      targetText: selectedWord.translations.target.translation,
      isCorrect: true,
    };

    const pool = currentWordList.filter(
      (w) =>
        w.id !== selectedWord.id &&
        w.translations.source.translation !== correctOption.sourceText
    );

    const seeded = [...pool].sort((a, b) => {
      const ha = ((a.id * 2654435761 + selectedWord.id * 40503) >>> 0) % 1000;
      const hb = ((b.id * 2654435761 + selectedWord.id * 40503) >>> 0) % 1000;
      return ha - hb;
    });

    const distractors = seeded.slice(0, 3).map((w) => ({
      id: w.id,
      sourceText: w.translations.source.translation,
      targetText: w.translations.target.translation,
      isCorrect: false,
    }));

    return [...distractors, correctOption].sort((a, b) => {
      const ha = ((a.id * 73856093 + selectedWord.id * 19349663) >>> 0) % 997;
      const hb = ((b.id * 73856093 + selectedWord.id * 19349663) >>> 0) % 997;
      return ha - hb;
    });
  }, [selectedWord, currentWordList]);

  const handleQuizChoice = useCallback(
    (opt) => {
      if (!selectedWord || !opt || answeredCorrectly) return;
      const targetTxt = selectedWord.translations.target.translation;
      if (opt.isCorrect) {
        setAnsweredCorrectly(true);
        recordQuizResult(true, selectedWord.id, userLearningLanguage);
        playPronunciation(targetTxt, userLearningLanguage, 1.0);
      } else {
        setWrongAttempts((prev) => {
          if (!prev[opt.id]) {
            recordQuizResult(false, selectedWord.id, userLearningLanguage);
          }
          return { ...prev, [opt.id]: true };
        });
      }
    },
    [selectedWord, answeredCorrectly, recordQuizResult, userLearningLanguage, playPronunciation]
  );

  const jumpToNextQuizWord = useCallback(() => {
    if (!selectedWord || !currentWordList?.length) return;
    const currIdx = currentWordList.findIndex((w) => w.id === selectedWord.id);
    if (currIdx !== -1 && currIdx + 1 < currentWordList.length) {
      setFocusWordId(currentWordList[currIdx + 1].id);
      return;
    }

    // Finished the list being viewed: advance to the next page or next constellation list
    const markedIds =
      browseMode === 'marked'
        ? Object.entries(userWordAssociations || {})
            .filter(([, a]) =>
              markedFilter === 'due'
                ? isWordDueForReview(a, userLearningLanguage)
                : markedFilter === 'mastered'
                ? isWordMastered(a, userLearningLanguage)
                : isWordMarked(a, userLearningLanguage)
            )
            .map(([id]) => Number(id))
            .sort((a, b) => a - b)
        : null;

    const nextList = getNextConstellationStart(
      userLanguage,
      userLearningLanguage,
      cefrLevel,
      partOfSpeech,
      browseMode,
      selectedTheme,
      themeTier,
      markedIds,
      selectedWord.id
    );

    if (!nextList?.id) {
      if (currentWordList[0] && currentWordList[0].id !== selectedWord.id) {
        setFocusWordId(currentWordList[0].id);
      }
      return;
    }

    setFocusWordId(nextList.id);
    if (nextList.theme && nextList.theme !== selectedTheme) {
      setSelectedTheme(nextList.theme);
      addNotification(
        t('card.quizNextList', { label: t(`themes.${nextList.theme}`) }),
        'info',
        3200
      );
    } else if (
      nextList.level &&
      nextList.partOfSpeech &&
      (nextList.level !== cefrLevel || nextList.partOfSpeech !== partOfSpeech)
    ) {
      set_cefrLevel(nextList.level);
      set_partOfSpeech(nextList.partOfSpeech);
      addNotification(
        t('card.quizNextList', {
          label: `${nextList.level.toUpperCase()} · ${t(`partOfSpeech.${nextList.partOfSpeech}`)}`,
        }),
        'info',
        3200
      );
    }
  }, [
    selectedWord,
    currentWordList,
    browseMode,
    markedFilter,
    userWordAssociations,
    userLanguage,
    userLearningLanguage,
    cefrLevel,
    partOfSpeech,
    selectedTheme,
    themeTier,
    setFocusWordId,
    setSelectedTheme,
    set_cefrLevel,
    set_partOfSpeech,
    addNotification,
    t,
  ]);

  const stepListWord = useCallback(
    (delta) => {
      if (!selectedWord || !currentWordList?.length) return;
      const currIdx = currentWordList.findIndex((w) => w.id === selectedWord.id);
      if (delta < 0) {
        if (currIdx > 0) {
          setFocusWordId(currentWordList[currIdx - 1].id);
        }
        return;
      }
      if (currIdx !== -1 && currIdx + 1 < currentWordList.length) {
        setFocusWordId(currentWordList[currIdx + 1].id);
        return;
      }
      jumpToNextQuizWord();
    },
    [selectedWord, currentWordList, setFocusWordId, jumpToNextQuizWord]
  );

  // Spaced repetition rating; in the "Due" constellation, hop straight to the next due star
  const handleReviewRating = useCallback(
    (rating) => {
      if (!selectedWord) return;
      recordReviewResult(selectedWord.id, userLearningLanguage, rating);
      if (rating !== 'again') {
        playPronunciation(selectedWord.translations.target.translation, userLearningLanguage, 1.0);
      }
      if (browseMode === 'marked' && markedFilter === 'due') {
        const now = Date.now();
        const nextDue = (currentWordList || []).find(
          (w) =>
            w.id !== selectedWord.id &&
            isWordDueForReview(userWordAssociations[w.id], userLearningLanguage, now)
        );
        if (nextDue) {
          setFocusWordId(nextDue.id);
        } else {
          closeCard();
        }
      }
    },
    [
      selectedWord,
      recordReviewResult,
      userLearningLanguage,
      playPronunciation,
      browseMode,
      markedFilter,
      currentWordList,
      userWordAssociations,
      setFocusWordId,
      closeCard,
    ]
  );

  // Keyboard shortcuts for active Detail Card & Quiz Mode
  useEffect(() => {
    if (!activeContent || !selectedWord) return;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showEmojiPicker) {
          setShowEmojiPicker(false);
          setShowVisualEmojiGrid(false);
          nativeEmojiInputRef.current?.blur();
        } else if (showHighlightPicker) {
          setShowHighlightPicker(false);
        } else {
          closeCard();
        }
        return;
      }

      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space' && tag !== 'BUTTON') {
        e.preventDefault();
        const targetTxt = selectedWord.translations.target.translation;
        const targetEx = selectedWord.translations.target.example;
        if (e.shiftKey && targetEx) {
          playPronunciation(targetEx, userLearningLanguage, 0.95);
        } else {
          playPronunciation(targetTxt, userLearningLanguage, 1.0);
        }
        return;
      }

      if (interactionMode === 'quiz') {
        if (['1', '2', '3', '4'].includes(e.key)) {
          const idx = Number(e.key) - 1;
          if (quizOptions[idx]) {
            e.preventDefault();
            handleQuizChoice(quizOptions[idx]);
          }
        } else if (e.key === 'Enter' && answeredCorrectly) {
          e.preventDefault();
          jumpToNextQuizWord();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeContent,
    selectedWord,
    interactionMode,
    quizOptions,
    answeredCorrectly,
    userLearningLanguage,
    showEmojiPicker,
    showHighlightPicker,
    setShowEmojiPicker,
    setShowHighlightPicker,
    closeCard,
    playPronunciation,
    handleQuizChoice,
    jumpToNextQuizWord,
  ]);

  if (!activeContent || !selectedWord) {
    return null;
  }

  const assoc = userWordAssociations[selectedWord.id];
  const isMastered =
    assoc?.masteredLanguages?.includes(userLearningLanguage) || false;
  const srs = getSrs(assoc, userLearningLanguage);
  const isDue = isWordDueForReview(assoc, userLearningLanguage);
  const nextReviewLabel = formatNextReview(srs);

  const targetText = selectedWord.translations.target.translation;
  const sourceText = selectedWord.translations.source.translation;
  const literalText =
    selectedWord.translations.target.literal_translation ||
    selectedWord.translations.source.literal_translation ||
    null;
  const targetExample = selectedWord.translations.target.example || null;
  const sourceExample = selectedWord.translations.source.example || null;
  const relatedWords = selectedWord.relatedWords || [];
  const wordThemes = selectedWord.themes || [];

  const handleWanderToWord = (rel) => {
    const onCurrentMap = currentWordList?.some((w) => w.id === rel.id);
    if (onCurrentMap) {
      setFocusWordId(rel.id);
      return;
    }

    // Set focusWordId synchronously BEFORE/ALONGSIDE switching constellations so mobile never races
    setFocusWordId(rel.id);
    if (browseMode === 'theme' && rel.themes?.includes(selectedTheme)) {
      setThemeTier('all');
    } else {
      setBrowseMode('grammar');
      if (cefrLevel !== rel.level) set_cefrLevel(rel.level);
      if (partOfSpeech !== rel.partOfSpeech) set_partOfSpeech(rel.partOfSpeech);
    }
  };

  const handleOpenTheme = (themeId) => {
    setFocusWordId(selectedWord.id);
    setBrowseMode('theme');
    setSelectedTheme(themeId);
    setThemeTier('all');
  };

  const handleSheetTouchStart = (e) => {
    sheetTouchStartY.current = e.touches?.[0]?.clientY ?? null;
  };

  const handleSheetTouchEnd = (e) => {
    if (sheetTouchStartY.current === null) return;
    const endY = e.changedTouches?.[0]?.clientY ?? sheetTouchStartY.current;
    const deltaY = endY - sheetTouchStartY.current;
    sheetTouchStartY.current = null;

    if (deltaY < -28) {
      setMobileExpanded(true);
    } else if (deltaY > 36) {
      if (mobileExpanded) {
        setMobileExpanded(false);
      } else {
        closeCard();
      }
    }
  };

  const hasHighlight = Boolean(selectedHighlight && selectedHighlight !== '#ffffff');
  const isSheetExpanded = !isBottomSheet || mobileExpanded || interactionMode === 'quiz';
  const nounGender =
    selectedWord.partOfSpeech === 'noun'
      ? selectedWord.translations?.target?.gender || null
      : null;
  const targetGenderColor = getNounGenderTextColor(nounGender, hasHighlight);
  const isVerb = selectedWord.partOfSpeech === 'verb';
  const currentWordIndex = currentWordList?.length
    ? currentWordList.findIndex((w) => w.id === selectedWord.id)
    : -1;
  const isLastInQuizList =
    interactionMode === 'quiz' &&
    currentWordList?.length > 0 &&
    currentWordList[currentWordList.length - 1]?.id === selectedWord.id;

  const applyStickerToSlot = (emoji, slot = activeStickerSlot) => {
    if (slot === 2) {
      setSelectedSticker2(emoji);
    } else {
      setSelectedSticker(emoji);
    }
  };

  const openStickerSlot = (slot) => {
    setActiveStickerSlot(slot);
    setNativeEmojiInput('');
    setShowEmojiPicker(true);
    setShowVisualEmojiGrid(!isTouchDevice && !isBottomSheet);
    // Synchronously focus the mounted input inside the tap gesture so mobile/tablet keyboards open immediately
    if (nativeEmojiInputRef.current) {
      nativeEmojiInputRef.current.focus();
    }
  };

  const handleNativeEmojiChange = (e) => {
    const val = e.target.value;
    setNativeEmojiInput(val);
    const found = extractFirstEmoji(val);
    if (found) {
      applyStickerToSlot(found, activeStickerSlot);
      setNativeEmojiInput('');
      setShowEmojiPicker(false);
      setShowVisualEmojiGrid(false);
      nativeEmojiInputRef.current?.blur();
    }
  };

  const emojiPopoverContent = (
    <div className="bg-[#0d1329]/95 backdrop-blur-2xl border border-white/15 rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/10">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
          {t('card.sticker')}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowVisualEmojiGrid((v) => !v)}
            className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold transition-colors ${
              showVisualEmojiGrid
                ? 'bg-amber-400/25 text-amber-200 border border-amber-300/40'
                : 'bg-white/10 hover:bg-white/20 text-slate-200'
            }`}
          >
            {showVisualEmojiGrid ? t('card.hideGrid') : t('card.browseEmojis')}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowEmojiPicker(false);
              setShowVisualEmojiGrid(false);
            }}
            aria-label="Close emoji picker"
            className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors"
          >
            <FaXmark className="text-xs" />
          </button>
        </div>
      </div>

      {/* Dual-slot pill preview mirroring the exact Word Map layout */}
      <div className="px-3 py-2.5 border-b border-white/10 bg-white/[0.03] space-y-2">
        <p className="text-[11px] text-slate-300 leading-snug">
          {t('card.stickerExplain')}
        </p>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openStickerSlot(1)}
              className={`relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold border transition-colors ${
                activeStickerSlot === 1
                  ? 'bg-amber-400/20 border-amber-300/60 text-amber-100'
                  : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
              }`}
            >
              <span className="text-lg leading-none">{selectedSticker || '✦'}</span>
              <span>{t('card.mainSticker')}</span>
              {selectedSticker && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedSticker('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.stopPropagation();
                      setSelectedSticker('');
                    }
                  }}
                  className="ml-0.5 p-0.5 rounded-full hover:bg-rose-500/40 text-slate-300 hover:text-white"
                  aria-label="Clear main sticker"
                >
                  <FaXmark className="text-[9px]" />
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => openStickerSlot(2)}
              className={`relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold border transition-colors ${
                activeStickerSlot === 2
                  ? 'bg-amber-400/20 border-amber-300/60 text-amber-100'
                  : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
              }`}
            >
              <span className="text-sm leading-none">{selectedSticker2 || '+'}</span>
              <span>{t('card.secondSticker')}</span>
              {selectedSticker2 && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedSticker2('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.stopPropagation();
                      setSelectedSticker2('');
                    }
                  }}
                  className="ml-0.5 p-0.5 rounded-full hover:bg-rose-500/40 text-slate-300 hover:text-white"
                  aria-label="Clear secondary sticker"
                >
                  <FaXmark className="text-[9px]" />
                </span>
              )}
            </button>
          </div>
        </div>

        <p className="text-[10px] text-slate-400 leading-tight">
          {t('card.nativeEmojiHint')}
        </p>
      </div>

      {showVisualEmojiGrid && (
        <EmojiPicker
          onEmojiClick={(emojiData) => {
            applyStickerToSlot(emojiData.emoji, activeStickerSlot);
            setShowEmojiPicker(false);
            setShowVisualEmojiGrid(false);
          }}
          emojiStyle={EmojiStyle.NATIVE}
          width="100%"
          height={isBottomSheet ? 260 : 310}
          theme="dark"
          lazyLoadEmojis
          autoFocusSearch={false}
          previewConfig={{ showPreview: false }}
        />
      )}
    </div>
  );

  return (
    <>
      {/* Bottom-sheet mode (phones & portrait tablets): compact bar floats cleanly above card (never covered by keyboard); full grid uses modal */}
      {isBottomSheet && showEmojiPicker && showVisualEmojiGrid && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end justify-center p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]"
          onClick={() => {
            setShowEmojiPicker(false);
            setShowVisualEmojiGrid(false);
          }}
        >
          <div
            className="w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            {emojiPopoverContent}
          </div>
        </div>
      )}

      <aside
        aria-label="Word details"
        className={`fixed z-30 text-white animate-in fade-in transition-all duration-300 ${
          isBottomSheet
            ? 'bottom-0 left-0 right-0'
            : 'bottom-5 right-5 w-[27rem]'
        }`}
      >
        {/* Rising Highlighter Marker Palette tucked behind the top edge of the popup (drawer slide) */}
        <div
          className={`absolute bottom-[calc(100%-6px)] left-5 right-5 h-14 overflow-hidden z-0 ${
            showHighlightPicker ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <div
            className={`flex h-full items-end gap-1.5 transition-transform duration-200 ease-out will-change-transform ${
              showHighlightPicker ? 'translate-y-0' : 'translate-y-full'
            }`}
          >
            {HIGHLIGHT_SWATCHES.map((swatch) => {
              const active = selectedHighlight === swatch.color;
              const isClear = swatch.color === '#ffffff';
              return (
                <button
                  key={swatch.color}
                  type="button"
                  title={swatch.label}
                  aria-label={swatch.label}
                  onClick={() => setSelectedHighlight(swatch.color)}
                  className={`flex-1 rounded-t-full transition-[height] duration-150 cursor-pointer flex items-center justify-center ${
                    active ? 'h-14' : 'h-9 hover:h-11'
                  }`}
                  style={{ backgroundColor: swatch.color }}
                >
                  {isClear && (
                    <FaXmark className="text-[10px] text-slate-500" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Compact mobile/tablet sticker bar above the card when using native keyboard */}
        {isBottomSheet && showEmojiPicker && !showVisualEmojiGrid && (
          <div className="absolute bottom-[calc(100%+8px)] left-3 right-3 z-40">
            {emojiPopoverContent}
          </div>
        )}

        {/* Side-card mode (desktop & landscape tablets): floating Emoji Picker popover to the LEFT of the card */}
        {!isBottomSheet && showEmojiPicker && (
          <div className="absolute right-[calc(100%+12px)] bottom-0 w-[21rem] z-40">
            {emojiPopoverContent}
          </div>
        )}

        {/* Inner Glass Card */}
        <div
          className={`relative z-10 bg-[#0d1329]/95 backdrop-blur-2xl border-white/15 overflow-hidden ${
            isBottomSheet
              ? 'border-t rounded-t-3xl shadow-[0_-12px_40px_rgba(0,0,0,0.65)] pb-[env(safe-area-inset-bottom)]'
              : 'border rounded-3xl shadow-[0_24px_60px_rgba(0,0,0,0.65)]'
          }`}
        >
          {/* Top Accent Strip */}
          <div
            className="h-1.5 w-full"
            style={{
              background: hasHighlight
                ? selectedHighlight
                : 'linear-gradient(90deg, #8a5663, #a855f7, #f59e0b)',
            }}
          />

          {/* Pull Handle for Bottom-Sheet Mode (phones & portrait tablets) */}
          {isBottomSheet && (
            <div
              onTouchStart={handleSheetTouchStart}
              onTouchEnd={handleSheetTouchEnd}
              onClick={() => setMobileExpanded((v) => !v)}
              className="flex items-center justify-center pt-2 pb-1 cursor-pointer select-none touch-none"
            >
              <span className="w-11 h-1.5 rounded-full bg-white/30" />
            </div>
          )}

          <div
            className={`${
              isBottomSheet ? 'px-4 pb-2.5 pt-1 space-y-2.5' : 'p-5 pb-3.5 space-y-3'
            } overflow-y-auto touch-pan-y transition-all duration-300 ${
              isBottomSheet
                ? isSheetExpanded
                  ? 'max-h-[66dvh]'
                  : 'max-h-[44dvh]'
                : 'max-h-[76dvh]'
            }`}
          >
            {/* Header Row: Level/POS + Theme Tags + Mastered + Close */}
            <div
              onTouchStart={handleSheetTouchStart}
              onTouchEnd={handleSheetTouchEnd}
              className={`flex items-center justify-between gap-2 ${
                isBottomSheet ? '-mt-0.5 -mx-1' : '-mt-3 -mx-2'
              }`}
            >
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
                  {selectedWord.level.toUpperCase()} · {selectedWord.partOfSpeech}
                </span>

                {wordThemes.slice(0, 2).map((thId) => (
                  <button
                    key={thId}
                    type="button"
                    onClick={() => handleOpenTheme(thId)}
                    title={`Browse ${t(`themes.${thId}`)} theme`}
                    className={`${
                      isSheetExpanded ? 'inline-flex' : 'hidden'
                    } px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#8a5663]/30 hover:bg-[#8a5663]/50 text-rose-100 border border-[#c58b99]/30 transition-colors items-center gap-1`}
                  >
                    <span>{THEME_ICON_MAP[thId] || '🏷️'}</span>
                    <span>{t(`themes.${thId}`)}</span>
                  </button>
                ))}

                {isVerb && (interactionMode === 'explore' || answeredCorrectly) && (
                  <button
                    type="button"
                    onClick={() => setShowConjugation(true)}
                    title={t('conjugation.title')}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-400/15 hover:bg-amber-400/25 text-amber-200 border border-amber-300/35 transition-colors"
                  >
                    <FaTableList className="text-[10px]" />
                    <span>{t('conjugation.button')}</span>
                  </button>
                )}

                {(interactionMode === 'explore' || answeredCorrectly) && (
                  <button
                    type="button"
                    onClick={() => toggleMasteredWord(selectedWord.id, userLearningLanguage)}
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition-colors ${
                      isMastered
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                        : 'bg-white/5 text-slate-300 border-white/15 hover:text-white'
                    }`}
                  >
                    <FaCheck className="text-[10px]" />
                    {isMastered ? t('card.mastered') : t('card.markMastered')}
                  </button>
                )}

                {!isMastered && srs && !isDue && nextReviewLabel && (
                  <span
                    title={t('saved.nextReviewTitle')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/5 text-slate-300 border border-white/10"
                  >
                    ⏰ {t('saved.nextReviewIn', { when: nextReviewLabel })}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {isBottomSheet && interactionMode === 'explore' && (
                  <button
                    type="button"
                    onClick={() => setMobileExpanded((v) => !v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-amber-200 border border-white/15 transition-colors"
                  >
                    {mobileExpanded ? (
                      <>
                        <span>{t('card.less')}</span>
                        <FaChevronDown className="text-[9px]" />
                      </>
                    ) : (
                      <>
                        <span>{t('card.more')}</span>
                        <FaChevronUp className="text-[9px]" />
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeCard}
                  aria-label="Close card"
                  title="Close (Esc)"
                  className="p-1.5 rounded-full bg-white/10 text-slate-300 hover:text-white hover:bg-white/15 transition-colors shrink-0"
                >
                  <FaXmark className="text-sm" />
                </button>
              </div>
            </div>

            {/* Target Word + Memory Tools (left) + Docked Audio Stack (right edge) */}
            <div onTouchStart={handleSheetTouchStart} onTouchEnd={handleSheetTouchEnd}>
              <div className="flex items-start gap-2.5">
                {/* Vertically Stacked Memory Tools Dock attached cleanly to the left edge */}
                <div
                  className={`relative flex flex-col shrink-0 rounded-r-xl border border-l-0 border-white/15 shadow-md ${
                    isBottomSheet ? '-ml-4' : '-ml-5'
                  }`}
                >
                  {/* Always-mounted native emoji keyboard input right over the dock for 1-tap synchronous focus without iOS scroll/zoom */}
                  <input
                    ref={nativeEmojiInputRef}
                    type="text"
                    value={nativeEmojiInput}
                    onChange={handleNativeEmojiChange}
                    aria-label={t('card.nativeEmojiPlaceholder')}
                    tabIndex={-1}
                    className="opacity-0 absolute inset-0 w-full h-full pointer-events-none text-base"
                  />
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => openStickerSlot(1)}
                      title={selectedSticker ? `${t('card.mainSticker')} (change)` : `Add ${t('card.sticker').toLowerCase()}`}
                      aria-label={t('card.sticker')}
                      className={`w-11 h-10 rounded-tr-xl flex items-center justify-center transition-all ${
                        selectedSticker
                          ? 'bg-white/10 hover:bg-white/20 text-[1.65em] leading-none'
                          : showEmojiPicker && activeStickerSlot === 1
                          ? 'bg-amber-400/20 text-amber-200'
                          : 'bg-white/5 hover:bg-white/15 text-slate-300 hover:text-amber-200'
                      }`}
                    >
                      {selectedSticker || (
                        <RiEmojiStickerLine className="w-[1.5em] h-[1.5em] sticker-idle-wiggle" />
                      )}
                    </button>

                    {/* Optional 2nd sticker slot perched top-right (mirrors map pill corner sticker) */}
                    {(selectedSticker || selectedSticker2) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openStickerSlot(2);
                        }}
                        title={t('card.secondSticker')}
                        aria-label={t('card.secondSticker')}
                        className={`absolute -top-2 -right-2 min-w-[1.25rem] h-5 px-0.5 rounded-full border flex items-center justify-center transition-colors z-10 shadow ${
                          selectedSticker2
                            ? 'bg-slate-900/95 border-amber-300/60 text-xs leading-none'
                            : 'bg-slate-900/95 border-white/30 text-slate-300 hover:text-amber-200 hover:border-amber-300/60'
                        }`}
                      >
                        {selectedSticker2 || <FaPlus className="text-[8px]" />}
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setShowEmojiPicker(false);
                      setShowHighlightPicker((v) => !v);
                    }}
                    title={t('card.highlight')}
                    aria-label={t('card.highlight')}
                    className={`w-11 h-8 rounded-br-xl border-t border-white/15 bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all ${
                      showHighlightPicker
                        ? 'ring-2 ring-inset ring-white'
                        : ''
                    } ${hasHighlight ? '' : 'text-slate-300 hover:text-amber-200'}`}
                    style={hasHighlight ? { color: selectedHighlight } : undefined}
                  >
                    <PiHighlighterDuotone className="w-[1.5em] h-[1.5em]" />
                  </button>
                </div>

                {/* Target Word + Translation (cleanly wraps for long German words & phrases) */}
                <div className="flex-1 min-w-0">
                  <h3 className="text-xl sm:text-3xl font-extrabold tracking-tight break-words leading-snug">
                    <span
                      className={`relative inline-block max-w-full ${
                        hasHighlight ? 'text-slate-950' : 'text-white'
                      }`}
                    >
                      {hasHighlight && (
                        <span
                          aria-hidden="true"
                          className="absolute -inset-x-1 inset-y-0 -skew-x-12 -rotate-1 shadow-sm pointer-events-none"
                          style={{ backgroundColor: selectedHighlight }}
                        />
                      )}
                      <span
                        className="relative z-10"
                        style={targetGenderColor ? { color: targetGenderColor } : undefined}
                      >
                        {targetText}
                      </span>
                    </span>
                  </h3>

                  {interactionMode === 'explore' && (
                    <p className="mt-1 text-base sm:text-lg font-semibold text-indigo-100 leading-snug break-words">
                      {sourceText}
                      {selectedWord.translations.source.alternateTranslations?.length > 0 && (
                        <span className="text-sm font-normal text-slate-300">
                          {' · '}
                          {selectedWord.translations.source.alternateTranslations
                            .map((a) => a.translation)
                            .join(', ')}
                        </span>
                      )}
                    </p>
                  )}
                </div>

                {/* Vertically Stacked Audio Dock attached cleanly to the right edge */}
                <div
                  className={`flex flex-col shrink-0 rounded-l-xl overflow-hidden border border-r-0 border-white/15 shadow-md ${
                    isBottomSheet ? '-mr-4' : '-mr-5'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => playPronunciation(targetText, userLearningLanguage, 1.0)}
                    title={`${t('card.listen')} (Space)`}
                    aria-label={t('card.listen')}
                    className="w-10 h-9 bg-indigo-500 hover:bg-indigo-400 text-white font-semibold flex items-center justify-center transition-colors"
                  >
                    <FaVolumeHigh className="w-[1.5em] h-[1.5em]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => playPronunciation(targetText, userLearningLanguage, 0.68)}
                    title={`${t('card.slow')} (0.7x)`}
                    aria-label={t('card.slow')}
                    className="w-10 h-8 bg-white/10 hover:bg-white/20 border-t border-white/15 text-[1.4em] leading-none flex items-center justify-center transition-colors"
                  >
                    🐢
                  </button>
                </div>
              </div>

          {/* EXPLORE MODE DETAILS (Literal + Example) */}
          {interactionMode === 'explore' && (literalText || targetExample) && (
            <div className="mt-2.5 space-y-2.5">

              {literalText && (
                <div className="flex items-start gap-2 px-3 py-1.5 sm:py-2 rounded-xl bg-amber-400/10 border border-amber-300/25 text-amber-200 text-xs">
                  <FaLightbulb className="text-amber-300 mt-0.5 shrink-0" />
                  <span>
                    <strong className="font-semibold text-amber-100">
                      {t('card.literal')}:
                    </strong>{' '}
                    “{literalText}”
                  </span>
                </div>
              )}

              {/* Contextual Example Sentence: quote style, always visible in both short & full views */}
              {targetExample && (
                <blockquote className="pl-3 pr-1 py-0 border-l-2 border-amber-300/55 space-y-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs sm:text-[13px] italic font-medium text-slate-100 leading-snug">
                      “{targetExample}”
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        playPronunciation(targetExample, userLearningLanguage, 0.94)
                      }
                      title="Listen to example sentence (Shift+Space)"
                      className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-indigo-200 hover:text-white transition-colors shrink-0"
                    >
                      <FaVolumeHigh className="text-[10px]" />
                    </button>
                  </div>
                  {sourceExample && (
                    <p className="text-[11px] text-slate-400 leading-snug">
                      {sourceExample}
                    </p>
                  )}
                </blockquote>
              )}
            </div>
          )}
        </div>

        {/* SPACED REPETITION: rate recall for due stars (explore mode) */}
        {interactionMode === 'explore' && isDue && (
          <div className="rounded-2xl bg-amber-400/10 border border-amber-300/35 px-3 py-2.5 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-200">
              ⏰ {t('saved.dueNow')} · {t('saved.howWell')}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => handleReviewRating('again')}
                className="py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-100 text-xs font-bold transition-colors"
              >
                {t('saved.again')}
                <span className="block text-[10px] font-normal text-rose-200/80">10m</span>
              </button>
              <button
                type="button"
                onClick={() => handleReviewRating('good')}
                className="py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-100 text-xs font-bold transition-colors"
              >
                {t('saved.good')}
                <span className="block text-[10px] font-normal text-emerald-200/80">
                  {SRS_LADDER_DAYS[Math.min(srs?.repetitions || 0, 5)]}d
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleReviewRating('easy')}
                className="py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-100 text-xs font-bold transition-colors"
              >
                {t('saved.easy')}
                <span className="block text-[10px] font-normal text-sky-200/80">
                  {SRS_LADDER_DAYS[Math.min((srs?.repetitions || 0) + 1, 5)]}d
                </span>
              </button>
            </div>
          </div>
        )}

        {/* QUIZ MODE CHALLENGE */}
        {interactionMode === 'quiz' ? (
          <div className="space-y-2.5 pt-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t('card.quizPrompt')}
            </p>
            <div className="grid grid-cols-1 gap-2">
              {quizOptions.map((opt, idx) => {
                const isWrong = !!wrongAttempts[opt.id];
                const showCorrect = answeredCorrectly && opt.isCorrect;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleQuizChoice(opt)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-left text-sm font-semibold transition-all flex items-center justify-between gap-2 ${
                      showCorrect
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : isWrong
                        ? 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                        : 'bg-white/5 border-white/15 text-slate-100 hover:bg-white/10 hover:border-white/30'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <span className="w-5 h-5 rounded-md bg-white/10 text-[11px] font-mono text-slate-300 inline-flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span>{opt.sourceText}</span>
                    </span>
                    {showCorrect && (
                      <span className="text-xs font-bold text-emerald-300">
                        ✓ {t('card.correct')}
                      </span>
                    )}
                    {isWrong && (
                      <span className="text-xs font-normal text-rose-200/90">
                        {t('card.tryAgain')} “{opt.targetText}”
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {answeredCorrectly && (
              <div className="pt-1 space-y-2">
                {targetExample && (
                  <p className="text-xs text-slate-200 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                    💬 “{targetExample}”
                  </p>
                )}
                {literalText && (
                  <p className="text-xs text-amber-200 bg-amber-400/10 border border-amber-300/20 rounded-xl px-3 py-1.5">
                    💡 {t('card.literal')}: “{literalText}”
                  </p>
                )}
                <button
                  type="button"
                  onClick={jumpToNextQuizWord}
                  className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span>
                    {isLastInQuizList ? t('card.nextListButton') : t('card.nextWord')} (↵)
                  </span>
                  <FaArrowRight />
                </button>
              </div>
            )}
          </div>
        ) : (
          /* EXPLORE MODE: WANDER NEXT DISCOVERY + 6-LANGUAGE PEEK */
          <div className={`${isSheetExpanded ? 'block' : 'hidden'} space-y-3.5`}>
            {/* "Word Wanderer" Semantic Discovery Chips */}
            {relatedWords.length > 0 && (
              <div className="pt-2 border-t border-white/10 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300/90 inline-flex items-center gap-1.5">
                    <FaCompass className="text-[11px]" />
                    {t('card.wanderNext')}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    ←↑↓→ or click
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {relatedWords.slice(0, 5).map((rel) => {
                    const onCurrentMap = currentWordList?.some((w) => w.id === rel.id);
                    return (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => handleWanderToWord(rel)}
                        className={`px-2.5 py-1 rounded-xl text-xs transition-all inline-flex items-center gap-1.5 border ${
                          onCurrentMap
                            ? 'bg-amber-400/10 hover:bg-amber-400/20 border-amber-300/35 text-amber-100'
                            : 'bg-white/5 hover:bg-white/15 border-white/15 text-slate-200'
                        }`}
                      >
                        <span className="font-bold text-white">{rel.targetText}</span>
                        <span className="text-[11px] text-slate-400">· {rel.sourceText}</span>
                        {!onCurrentMap && (
                          <span className="text-[9px] uppercase px-1 rounded bg-white/10 text-rose-200">
                            {rel.partOfSpeech.slice(0, 3)}↗
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Collapsible 6-Language Polyglot Comparison */}
            {selectedWord.allLanguages && (
              <div className="pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowPolyglot((v) => !v)}
                  className="w-full flex items-center justify-between text-xs font-semibold text-slate-300 hover:text-white transition-colors"
                >
                  <span>🌍 {t('card.otherLanguages')}</span>
                  <span className="text-[11px] text-indigo-300">
                    {showPolyglot ? t('card.hide') : t('card.show')}
                  </span>
                </button>

                {showPolyglot && (
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {LANG_META.map((lm) => {
                      const entry = selectedWord.allLanguages[lm.code];
                      if (!entry) return null;
                      return (
                        <button
                          key={lm.code}
                          type="button"
                          onClick={() =>
                            playPronunciation(entry.translation, lm.code, 1.0)
                          }
                          className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-left transition-colors flex items-center justify-between gap-1.5"
                        >
                          <span className="text-xs truncate">
                            <span className="mr-1">{lm.flag}</span>
                            <span className="font-medium text-white">
                              {entry.translation}
                            </span>
                          </span>
                          <FaVolumeHigh className="text-[10px] text-slate-400 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
          </div>

          {/* Always-visible Prev / Next list navigation bar (short & expanded views) */}
          {currentWordList?.length > 1 && (
            <div className="flex items-center justify-between gap-2 px-4 py-2 border-t border-white/10 bg-white/[0.03]">
              <button
                type="button"
                disabled={currentWordIndex <= 0}
                onClick={() => stepListWord(-1)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 disabled:cursor-not-allowed text-xs font-bold text-white transition-colors"
              >
                <FaChevronLeft className="text-[10px]" />
                <span>{t('card.prevWord')}</span>
              </button>
              <span className="font-mono text-[11px] font-semibold text-slate-400">
                {currentWordIndex >= 0
                  ? `${currentWordIndex + 1} / ${currentWordList.length}`
                  : ''}
              </span>
              <button
                type="button"
                onClick={() => stepListWord(1)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#8a5663] hover:bg-[#a0677a] text-xs font-bold text-white transition-colors"
              >
                <span>
                  {currentWordIndex === currentWordList.length - 1
                    ? t('card.nextListButton')
                    : t('card.nextWord')}
                </span>
                <FaChevronRight className="text-[10px]" />
              </button>
            </div>
          )}
        </div>
      </aside>

      <VerbConjugationModal
        isOpen={showConjugation && isVerb}
        onClose={() => setShowConjugation(false)}
        verbText={targetText}
        sourceText={sourceText}
        languageCode={userLearningLanguage}
        onSpeak={playPronunciation}
      />
    </>
  );
};

export default ContentWindow;
