import React, { useContext, useState, useEffect, useCallback, useRef } from 'react';
import { AppContext } from '../contexts/AppContext';
import { WordMapContext } from '../contexts/WordMapContext';
import { useAuth } from '../contexts/AuthContext';
import {
  THEMES,
  getNextConstellationStart,
  ensureAllLanguagesLoaded,
  areAllLanguagesLoaded,
  getAllLanguagesForWord,
} from '../api/fetchWords';
import {
  getSrs,
  isWordDueForReview,
  isWordMarked,
  isWordMastered,
  formatNextReview,
} from '../utils/srs';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../contexts/NotificationContext';
import {
  FaSpinner,
  FaXmark,
  FaCheck,
  FaLightbulb,
  FaArrowRight,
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
import HighlightPicker from './HighlightPicker';
import StickerPicker from './StickerPicker';
import DoodleSvg, { hasDoodleContent } from './DoodleSvg';
import PracticePanel from './quiz/PracticePanel';
import { getDefaultQuizTypeForWord } from './quiz/quizUtils';
import { speakText } from '../utils/speech';
import AudioIcon, { useSpeechStatus } from './AudioIcon';

const LANG_META = [
  { code: 'en', flag: '🇬🇧', label: 'EN' },
  { code: 'de', flag: '🇦🇹', label: 'DE' },
  { code: 'fr', flag: '🇫🇷', label: 'FR' },
  { code: 'es', flag: '🇪🇸', label: 'ES' },
  { code: 'it', flag: '🇮🇹', label: 'IT' },
  { code: 'pt', flag: '🇵🇹', label: 'PT' },
  { code: 'ja', flag: '🇯🇵', label: 'JA' },
];

const THEME_ICON_MAP = Object.fromEntries(THEMES.map((th) => [th.id, th.icon]));

const GHOST_STICKER_POOL = ['☕', '🐱', '⚡', '🌿', '🎵', '🔥', '🚲', '🌙', '🍎', '🧭', '💡', '🦊'];

const MEMORY_HOOK_STARTERS = [
  { icon: '🔊', labelKey: 'card.hookSoundsLike', prefixKey: 'card.hookSoundsLikePrefix' },
  { icon: '📍', labelKey: 'card.hookHeardAt', prefixKey: 'card.hookHeardAtPrefix' },
  { icon: '🔗', labelKey: 'card.hookBuiltFrom', prefixKey: 'card.hookBuiltFromPrefix' },
  { icon: '🎬', labelKey: 'card.hookPicture', prefixKey: 'card.hookPicturePrefix' },
];

const MEMORY_HOOK_EXAMPLES = {
  de: [
    'e.g. "Tisch" sounds like "dish" on a table',
    'e.g. "Handschuh" = hand + shoe → glove',
    'e.g. Heard at the café or on the U-Bahn',
    'e.g. "Krankenhaus" = cranky house → hospital',
  ],
  fr: [
    'e.g. "merci" sounds like "mercy"',
    'e.g. "parapluie" = shields from rain (pluie)',
    'e.g. Heard at the bakery or in a film',
    'e.g. "pain" (bread) — no pain, no grain',
  ],
  es: [
    'e.g. "gato" — got a cat!',
    'e.g. "paraguas" = stops (para) water (aguas)',
    'e.g. Heard in a song or at a café',
    'e.g. "biblioteca" — like Bible + tech → library',
  ],
  it: [
    'e.g. "giorno" — like journal (daily)',
    'e.g. "gatto" — got a cat!',
    'e.g. Heard at a restaurant or in a film',
    'e.g. "ciao" — chow time, hello/bye!',
  ],
  pt: [
    'e.g. "obrigado" — I am obliged to thank you',
    'e.g. "janela" — Jan looks out the window',
    'e.g. Heard in a song or conversation',
    'e.g. "gato" — got a cat!',
  ],
  ja: [
    'e.g. "neko" (cat) — cat wearing a necktie',
    'e.g. "mizu" (water) — me-zoo drinking water',
    'e.g. Heard in an anime or at a ramen shop',
    'e.g. "arigatou" — alligator saying thank you',
  ],
  en: [
    'e.g. Sounds like a familiar word…',
    'e.g. Where you first heard or saw it…',
    'e.g. Break it into smaller root words…',
    'e.g. Picture a vivid scene for this word…',
  ],
};

/**
 * Isolated empty-sticker button icon: gently cycles between the sticker outline
 * and a translucent ghost emoji suggestion without re-rendering ContentWindow.
 */
const EmptyStickerHint = React.memo(function EmptyStickerHint({ wordId, active }) {
  const [ghost, setGhost] = useState(null);
  const lastIdxRef = useRef(-1);

  useEffect(() => {
    setGhost(null);
    if (!active) return undefined;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }

    let hideTimer = null;
    let nextTimer = null;

    const showNext = () => {
      let idx = Math.floor(Math.random() * GHOST_STICKER_POOL.length);
      if (idx === lastIdxRef.current) {
        idx = (idx + 1) % GHOST_STICKER_POOL.length;
      }
      lastIdxRef.current = idx;
      setGhost({ emoji: GHOST_STICKER_POOL[idx], key: `${wordId}-${Date.now()}` });

      hideTimer = setTimeout(() => {
        setGhost(null);
        nextTimer = setTimeout(showNext, 1650);
      }, 1750);
    };

    // Wait a moment after opening a word so the outline icon registers first
    nextTimer = setTimeout(showNext, 1300);

    return () => {
      clearTimeout(hideTimer);
      clearTimeout(nextTimer);
    };
  }, [wordId, active]);

  return (
    <span className="relative flex items-center justify-center w-full h-full">
      <RiEmojiStickerLine
        className={`w-[1.35em] h-[1.35em] transition-opacity duration-300 ${
          ghost ? 'opacity-0' : 'opacity-100 sticker-idle-pulse'
        }`}
      />
      {ghost && (
        <span
          key={ghost.key}
          aria-hidden="true"
          className="ww-ghost-emoji-in absolute inset-0 flex items-center justify-center text-[1.15em] leading-none pointer-events-none select-none"
        >
          {ghost.emoji}
        </span>
      )}
    </span>
  );
});

const ContentWindow = () => {
  const { t } = useTranslation();
  const { addNotification } = useNotification();
  const {
    userWordAssociations,
    updateWordNote,
    updateWordDoodle,
    toggleMasteredWord,
    recordQuizResult,
    recordReviewResult,
  } = useAuth();
  const {
    selectedWord: liveSelectedWord,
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
    setInteractionMode,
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
    onboardingTips,
    dismissCardTip,
  } = useContext(AppContext);
  const { currentWordList = [], cancelAutoPan } = useContext(WordMapContext) || {};

  const isCardOpen = Boolean(activeContent && liveSelectedWord);
  const [renderedWord, setRenderedWord] = useState(liveSelectedWord || null);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [sheetDragY, setSheetDragY] = useState(0);

  useEffect(() => {
    if (isCardOpen) {
      setRenderedWord(liveSelectedWord);
      setSheetDragY(0);
      const raf = requestAnimationFrame(() => setSheetVisible(true));
      return () => cancelAnimationFrame(raf);
    }
    setSheetVisible(false);
    setSheetDragY(0);
    const timer = setTimeout(() => setRenderedWord(null), 280);
    return () => clearTimeout(timer);
  }, [isCardOpen, liveSelectedWord]);

  const selectedWord = isCardOpen ? liveSelectedWord : renderedWord;

  const [showPolyglot, setShowPolyglot] = useState(false);
  const [polyglotReady, setPolyglotReady] = useState(() => areAllLanguagesLoaded());
  const [polyglotLoading, setPolyglotLoading] = useState(false);
  const [showConjugation, setShowConjugation] = useState(false);
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [nativeEmojiInput, setNativeEmojiInput] = useState('');
  const [activeStickerSlot, setActiveStickerSlot] = useState(1);
  const [showVisualEmojiGrid, setShowVisualEmojiGrid] = useState(false);
  const [quizResolved, setQuizResolved] = useState(false);
  const [activeQuizType, setActiveQuizType] = useState('choice');
  const isCenteredDesktopViewport = () =>
    typeof window !== 'undefined' &&
    !isBottomSheetViewport() &&
    window.innerWidth >= 1180 &&
    window.innerHeight >= 760;

  const [isBottomSheet, setIsBottomSheet] = useState(() => isBottomSheetViewport());
  const [isCenteredDesktop, setIsCenteredDesktop] = useState(() => isCenteredDesktopViewport());
  const [keyboardInset, setKeyboardInset] = useState(0);
  const sheetTouchStartY = useRef(null);
  const nativeEmojiInputRef = useRef(null);
  const cardScrollRef = useRef(null);
  const embeddedStickerRef = useRef(null);
  const noteInputRef = useRef(null);
  const isTouchDevice =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(pointer: coarse)').matches);

  useEffect(() => {
    if (isEditingNote) {
      noteInputRef.current?.focus();
    }
  }, [isEditingNote]);

  const scrollToEmbeddedSticker = useCallback(() => {
    const doScroll = () => {
      const scrollEl = cardScrollRef.current;
      const pickerEl = embeddedStickerRef.current;
      if (!scrollEl || !pickerEl) return;
      const neededTop = pickerEl.offsetTop + pickerEl.offsetHeight - scrollEl.clientHeight + 8;
      const targetTop = Math.max(0, Math.min(neededTop, pickerEl.offsetTop - 8));
      scrollEl.scrollTo({ top: targetTop, behavior: 'smooth' });
    };
    requestAnimationFrame(() => {
      doScroll();
      setTimeout(doScroll, 90);
    });
  }, []);

  useEffect(() => {
    const onResize = () => {
      setIsBottomSheet(isBottomSheetViewport());
      setIsCenteredDesktop(isCenteredDesktopViewport());
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Keep memory sticker panel lifted cleanly above the on-screen keyboard on iOS/iPadOS/Android
  useEffect(() => {
    if (!showEmojiPicker || typeof window === 'undefined' || !window.visualViewport) {
      setKeyboardInset(0);
      return;
    }
    const vv = window.visualViewport;
    const updateInset = () => {
      const obscured = Math.round(window.innerHeight - (vv.height + vv.offsetTop));
      setKeyboardInset(obscured > 80 ? obscured : 0);
    };
    updateInset();
    vv.addEventListener('resize', updateInset);
    vv.addEventListener('scroll', updateInset);
    return () => {
      vv.removeEventListener('resize', updateInset);
      vv.removeEventListener('scroll', updateInset);
    };
  }, [showEmojiPicker]);

  useEffect(() => {
    if (isBottomSheet && showEmojiPicker && keyboardInset > 0) {
      scrollToEmbeddedSticker();
    }
  }, [isBottomSheet, showEmojiPicker, keyboardInset, scrollToEmbeddedSticker]);

  useEffect(() => {
    if (!showPolyglot || areAllLanguagesLoaded()) {
      if (areAllLanguagesLoaded() && !polyglotReady) setPolyglotReady(true);
      return;
    }
    let cancelled = false;
    setPolyglotLoading(true);
    ensureAllLanguagesLoaded()
      .then(() => {
        if (!cancelled) {
          setPolyglotReady(true);
          setPolyglotLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setPolyglotLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [showPolyglot, polyglotReady]);

  useEffect(() => {
    setQuizResolved(false);
    setShowEmojiPicker(false);
    setShowVisualEmojiGrid(false);
    setShowConjugation(false);
    setIsEditingNote(false);
    setNativeEmojiInput('');
    setActiveStickerSlot(1);
    if (interactionMode === 'quiz') {
      setShowHighlightPicker(false);
    }
  }, [selectedWord?.id, interactionMode, setShowEmojiPicker, setShowHighlightPicker]);

  const playPronunciation = useCallback(
    (text, langCode = userLearningLanguage, rate = 1.0, options = null) => {
      const resolvedOptions =
        options && !options.playKey && options.wordId
          ? {
              ...options,
              playKey: `${options.kind === 'ex' ? 'ex' : 'word'}:${options.wordId}`,
            }
          : options;
      speakText(text, langCode, rate, resolvedOptions);
    },
    [userLearningLanguage]
  );

  const slowWordStatus = useSpeechStatus(
    selectedWord?.id ? `word-slow:${selectedWord.id}` : null
  );

  const closeCard = useCallback(() => {
    cancelAutoPan();
    setActiveContent(false);
    setShowEmojiPicker(false);
    setShowHighlightPicker(false);
    setShowConjugation(false);
    setIsEditingNote(false);
    setSelectedWord(null);
    setPinPosition(null);
  }, [
    cancelAutoPan,
    setActiveContent,
    setShowEmojiPicker,
    setShowHighlightPicker,
    setSelectedWord,
    setPinPosition,
  ]);

  const jumpToNextQuizWord = useCallback(() => {
    if (!selectedWord || !currentWordList?.length) return;
    const currIdx = currentWordList.findIndex((w) => w.id === selectedWord.id);
    if (currIdx !== -1 && currIdx + 1 < currentWordList.length) {
      setFocusWordId(currentWordList[currIdx + 1].id);
      return;
    }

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
        playPronunciation(
          selectedWord.translations.target.translation,
          userLearningLanguage,
          1.0,
          { wordId: selectedWord.id, kind: 'w' }
        );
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
      } else {
        jumpToNextQuizWord();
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
      jumpToNextQuizWord,
    ]
  );

  const assoc = selectedWord ? userWordAssociations[selectedWord.id] : null;
  const srs = getSrs(assoc, userLearningLanguage);
  const isDue = Boolean(selectedWord && isWordDueForReview(assoc, userLearningLanguage));

  const associationsRef = useRef(userWordAssociations);
  associationsRef.current = userWordAssociations;

  // Auto-select the recommended quiz type whenever a new word is opened (or entering Practice mode),
  // while letting the user freely switch between Choice / Flip / Type for the current word.
  useEffect(() => {
    if (!selectedWord?.id || interactionMode !== 'quiz') return;
    const wordSrs = getSrs(associationsRef.current?.[selectedWord.id], userLearningLanguage);
    setActiveQuizType(getDefaultQuizTypeForWord(wordSrs));
  }, [selectedWord?.id, interactionMode, userLearningLanguage]);

  // Global keyboard shortcuts for active Detail Card
  useEffect(() => {
    if (!activeContent || !selectedWord) return;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (showConjugation) {
          setShowConjugation(false);
        } else if (showEmojiPicker) {
          setShowEmojiPicker(false);
        } else if (showHighlightPicker) {
          setShowHighlightPicker(false);
        } else {
          closeCard();
        }
        return;
      }

      // Let PracticePanel handle Space for flashcard flip when unresolved
      if (
        e.key === ' ' &&
        !(interactionMode === 'quiz' && activeQuizType === 'flashcard' && !quizResolved)
      ) {
        e.preventDefault();
        const text = e.shiftKey
          ? selectedWord.translations.target.example
          : selectedWord.translations.target.translation;
        playPronunciation(text, userLearningLanguage, e.shiftKey ? 0.94 : 1.0, {
          wordId: selectedWord.id,
          kind: e.shiftKey ? 'ex' : 'w',
        });
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepListWord(1);
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepListWord(-1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeContent,
    selectedWord,
    interactionMode,
    activeQuizType,
    quizResolved,
    showConjugation,
    showEmojiPicker,
    showHighlightPicker,
    userLearningLanguage,
    closeCard,
    playPronunciation,
    stepListWord,
    setShowEmojiPicker,
    setShowHighlightPicker,
  ]);

  if (!selectedWord) {
    return null;
  }

  const targetText = selectedWord.translations.target.translation;
  const sourceText = selectedWord.translations.source.translation;
  const targetExample = selectedWord.translations.target.example;
  const sourceExample = selectedWord.translations.source.example;
  const literalText = selectedWord.translations.target.literal;
  const wordThemes = selectedWord.themes || [];
  const isMastered = isWordMastered(assoc, userLearningLanguage);
  const nextReviewLabel = formatNextReview(srs);
  const hasHighlight = selectedHighlight && selectedHighlight !== '#ffffff';
  const targetGenderColor = getNounGenderTextColor(
    selectedWord.partOfSpeech,
    selectedWord.translations.target.gender,
    hasHighlight
  );

  const handleOpenTheme = (themeId) => {
    setBrowseMode('theme');
    setSelectedTheme(themeId);
    setThemeTier('all');
    closeCard();
  };

  const handleSheetTouchStart = (e) => {
    if (!isBottomSheet) return;
    if (embeddedStickerRef.current && embeddedStickerRef.current.contains(e.target)) {
      sheetTouchStartY.current = null;
      return;
    }
    const touch = e.touches?.[0];
    if (!touch) return;
    const inScroll = cardScrollRef.current && cardScrollRef.current.contains(e.target);
    const scrollTop = cardScrollRef.current?.scrollTop || 0;
    if (!inScroll || scrollTop <= 0) {
      sheetTouchStartY.current = {
        y: touch.clientY,
        t: performance.now(),
        inScroll,
      };
    } else {
      sheetTouchStartY.current = null;
    }
  };

  const handleSheetTouchMove = (e) => {
    const start = sheetTouchStartY.current;
    const touch = e.touches?.[0];
    if (!isBottomSheet || !start || !touch) return;
    const dy = touch.clientY - start.y;
    if (dy <= 0) {
      if (sheetDragY !== 0) setSheetDragY(0);
      if (start.inScroll) sheetTouchStartY.current = null;
      return;
    }
    if (start.inScroll && (cardScrollRef.current?.scrollTop || 0) > 0) {
      sheetTouchStartY.current = null;
      return;
    }
    setSheetDragY(dy);
  };

  const handleSheetTouchEnd = () => {
    const start = sheetTouchStartY.current;
    sheetTouchStartY.current = null;
    if (!isBottomSheet || !start) return;
    const elapsed = Math.max(1, performance.now() - start.t);
    const velocity = sheetDragY / elapsed;
    if (sheetDragY > 65 || (sheetDragY > 24 && velocity > 0.32)) {
      closeCard();
    }
    setSheetDragY(0);
  };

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

  const openStickerSlot = (slot, options = {}) => {
    const { focusNative = true } = options;
    const wasOpen = showEmojiPicker;
    const slotHasDoodle =
      slot === 2 ? hasDoodleContent(assoc?.doodle2) : hasDoodleContent(assoc?.doodle);

    dismissCardTip();
    setActiveStickerSlot(slot);
    setNativeEmojiInput('');
    setShowEmojiPicker(true);
    if (!wasOpen) {
      setShowVisualEmojiGrid(!isTouchDevice && !isBottomSheet);
    }
    if (focusNative && !(slotHasDoodle && !wasOpen) && nativeEmojiInputRef.current) {
      nativeEmojiInputRef.current.focus();
    } else if (!focusNative) {
      nativeEmojiInputRef.current?.blur();
    }
    if (isBottomSheet) {
      scrollToEmbeddedSticker();
    }
  };

  const closeStickerPicker = () => {
    setShowEmojiPicker(false);
    setShowVisualEmojiGrid(false);
    nativeEmojiInputRef.current?.blur();
  };

  const blurNativeEmojiInput = () => {
    nativeEmojiInputRef.current?.blur();
  };

  const handleStickerSelected = (emoji) => {
    applyStickerToSlot(emoji, activeStickerSlot);
    const hasSlot1 = Boolean(selectedSticker || hasDoodleContent(assoc?.doodle));
    const hasSlot2 = Boolean(selectedSticker2 || hasDoodleContent(assoc?.doodle2));
    const willHaveBoth =
      (activeStickerSlot === 1 && hasSlot2) ||
      (activeStickerSlot === 2 && hasSlot1);

    if (willHaveBoth) {
      closeStickerPicker();
    } else if (activeStickerSlot === 1) {
      setActiveStickerSlot(2);
    } else {
      setActiveStickerSlot(1);
    }
  };

  const handleNativeEmojiChange = (e) => {
    const val = e.target.value;
    setNativeEmojiInput(val);
    const found = extractFirstEmoji(val);
    if (found) {
      setNativeEmojiInput('');
      handleStickerSelected(found);
    }
  };

  const stickerPickerProps = {
    isBottomSheet,
    showEmojiPicker,
    showVisualEmojiGrid,
    setShowVisualEmojiGrid,
    activeStickerSlot,
    onSelectSlot: openStickerSlot,
    selectedSticker,
    setSelectedSticker,
    selectedSticker2,
    setSelectedSticker2,
    onSelectEmoji: handleStickerSelected,
    doodle: assoc?.doodle || null,
    doodle2: assoc?.doodle2 || null,
    onSaveDoodle: (nextDoodle, slot = 1) => {
      if (nextDoodle) {
        if (slot === 2) setSelectedSticker2('');
        else setSelectedSticker('');
      }
      updateWordDoodle(selectedWord.id, nextDoodle, userLearningLanguage, slot);

      if (nextDoodle) {
        const hasSlot2 = Boolean(selectedSticker2 || hasDoodleContent(assoc?.doodle2));
        const hasSlot1 = Boolean(selectedSticker || hasDoodleContent(assoc?.doodle));
        if (slot === 1 && !hasSlot2) {
          setActiveStickerSlot(2);
        } else if (slot === 2 && !hasSlot1) {
          setActiveStickerSlot(1);
        }
      }
    },
    onClose: closeStickerPicker,
    onBlurNativeInput: blurNativeEmojiInput,
    onLayoutChange: scrollToEmbeddedSticker,
    keyboardInset,
    isCenteredDesktop,
  };

  return (
    <>
      <aside
        aria-label="Word details"
        onTouchStart={handleSheetTouchStart}
        onTouchMove={handleSheetTouchMove}
        onTouchEnd={handleSheetTouchEnd}
        className={`fixed z-30 text-white transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isBottomSheet
            ? `bottom-0 left-0 right-0 ${
                sheetVisible
                  ? 'translate-y-0 opacity-100'
                  : 'translate-y-full opacity-0 pointer-events-none'
              }`
            : isCenteredDesktop
            ? `top-[calc(50%+3.5rem)] w-[27rem] ${
                sheetVisible
                  ? '-translate-y-1/2 opacity-100'
                  : 'translate-y-[calc(-50%+16px)] opacity-0 pointer-events-none'
              }`
            : `bottom-4 right-4 w-[25.5rem] ${
                sheetVisible
                  ? 'translate-y-0 opacity-100'
                  : 'translate-y-6 opacity-0 pointer-events-none'
              }`
        }`}
        style={
          isBottomSheet
            ? {
                ...(keyboardInset > 0 ? { bottom: `${keyboardInset}px` } : {}),
                ...(sheetDragY > 0
                  ? { transform: `translateY(${sheetDragY}px)`, transition: 'none' }
                  : {}),
              }
            : isCenteredDesktop
            ? { right: 'max(1.25rem, calc((100vw - 95rem) / 2))' }
            : undefined
        }
      >
        {/* Rising Highlighter Marker Palette */}
        <HighlightPicker
          show={showHighlightPicker}
          selectedHighlight={selectedHighlight}
          onSelect={setSelectedHighlight}
          animKey={selectedWord?.id}
        />

        {/* Desktop Sticker Picker popover (left of card); mobile renders embedded inside the card */}
        <StickerPicker {...stickerPickerProps} placement="inline" />

        {/* Inner Glass Card */}
        <div
          className={`relative z-10 bg-[rgb(var(--ww-card-bg)/0.95)] backdrop-blur-2xl border-white/15 overflow-hidden ${
            isBottomSheet
              ? 'border-t rounded-t-3xl shadow-[0_-12px_40px_rgba(0,0,0,0.65)] pb-[env(safe-area-inset-bottom)]'
              : 'border rounded-3xl shadow-[0_24px_60px_rgba(0,0,0,0.65)]'
          }`}
        >
          {/* Top Accent Strip */}
          <div
            className="h-1.5 w-full"
            style={{
              background: hasHighlight ? selectedHighlight : 'var(--ww-card-strip)',
            }}
          />

          {/* Top Action Bar: Memory Tools (left) + Pull Handle (mobile center) + Audio & Close (right) */}
          <div
            onTouchStart={handleSheetTouchStart}
            onTouchEnd={handleSheetTouchEnd}
            className={`flex items-center justify-between gap-2 ${
              isBottomSheet ? 'px-3.5 pt-2 pb-1.5' : 'px-4 pt-3 pb-1.5'
            } select-none`}
          >
            {/* Left: Horizontal Memory Tools (Highlighter, Emoji/Doodle Sticker, Memory Hook) */}
            <div className="relative flex items-center gap-1.5 shrink-0">
              <input
                ref={nativeEmojiInputRef}
                type="text"
                value={nativeEmojiInput}
                onChange={handleNativeEmojiChange}
                aria-label={t('card.nativeEmojiPlaceholder')}
                tabIndex={-1}
                className="opacity-0 absolute inset-0 w-full h-full pointer-events-none text-base"
              />

              {/* 1. Highlighter */}
              <button
                type="button"
                onClick={() => {
                  dismissCardTip();
                  setShowEmojiPicker(false);
                  setShowHighlightPicker((v) => !v);
                }}
                title={t('card.highlight')}
                aria-label={t('card.highlight')}
                className={`w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all ${
                  showHighlightPicker ? 'ring-2 ring-inset ring-white' : ''
                } ${hasHighlight ? '' : 'text-slate-300 hover:text-amber-200'}`}
                style={hasHighlight ? { color: selectedHighlight } : undefined}
              >
                <PiHighlighterDuotone className="w-[1.35em] h-[1.35em]" />
              </button>

              {/* 2. Emoji / Doodle Sticker */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => openStickerSlot(1)}
                  title={
                    selectedSticker
                      ? `${t('card.mainSticker')} (change)`
                      : `Add ${t('card.sticker').toLowerCase()}`
                  }
                  aria-label={t('card.sticker')}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                    hasDoodleContent(assoc?.doodle) || selectedSticker
                      ? 'bg-white/10 hover:bg-white/20 text-[1.45em] leading-none'
                      : showEmojiPicker && activeStickerSlot === 1
                      ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/60'
                      : 'bg-white/10 hover:bg-white/20 text-slate-300 hover:text-amber-200'
                  }`}
                >
                  {hasDoodleContent(assoc?.doodle) ? (
                    <DoodleSvg doodle={assoc.doodle} className="w-6 h-6" />
                  ) : selectedSticker ? (
                    selectedSticker
                  ) : (
                    <EmptyStickerHint
                      wordId={selectedWord.id}
                      active={
                        isCardOpen &&
                        interactionMode === 'explore' &&
                        !showEmojiPicker
                      }
                    />
                  )}
                </button>

                {!hasDoodleContent(assoc?.doodle) && !selectedSticker && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-slate-900/95 border border-white/30 text-amber-200 flex items-center justify-center z-10 shadow"
                  >
                    <FaPlus className="text-[7px]" />
                  </span>
                )}

                {(selectedSticker ||
                  selectedSticker2 ||
                  hasDoodleContent(assoc?.doodle) ||
                  hasDoodleContent(assoc?.doodle2)) && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openStickerSlot(2);
                    }}
                    title={t('card.secondSticker')}
                    aria-label={t('card.secondSticker')}
                    className={`absolute -top-1.5 -right-1.5 min-w-[1.2rem] h-[1.2rem] px-0.5 rounded-full border flex items-center justify-center transition-colors z-10 shadow ${
                      selectedSticker2 || hasDoodleContent(assoc?.doodle2)
                        ? 'bg-slate-900/95 border-amber-300/60 text-xs leading-none'
                        : 'bg-slate-900/95 border-white/30 text-slate-300 hover:text-amber-200 hover:border-amber-300/60'
                    }`}
                  >
                    {hasDoodleContent(assoc?.doodle2) ? (
                      <DoodleSvg doodle={assoc.doodle2} className="w-3.5 h-3.5" />
                    ) : (
                      selectedSticker2 || <FaPlus className="text-[8px]" />
                    )}
                  </button>
                )}
              </div>

              {/* 3. Memory Hook Toggle */}
              {interactionMode === 'explore' && (
                <button
                  type="button"
                  onMouseDown={(e) => {
                    if (isEditingNote) e.preventDefault();
                  }}
                  onClick={() => {
                    dismissCardTip();
                    if (isEditingNote) {
                      updateWordNote(selectedWord.id, noteDraft, userLearningLanguage);
                      setIsEditingNote(false);
                    } else {
                      setShowEmojiPicker(false);
                      setShowHighlightPicker(false);
                      setNoteDraft(assoc?.note || '');
                      setIsEditingNote(true);
                    }
                  }}
                  title={t('card.memoryHook')}
                  aria-label={t('card.memoryHook')}
                  aria-pressed={isEditingNote}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm leading-none transition-all ${
                    isEditingNote
                      ? 'bg-amber-400/20 ring-2 ring-inset ring-amber-300/70'
                      : assoc?.note
                      ? 'bg-indigo-500/25 hover:bg-indigo-500/35'
                      : 'bg-white/10 hover:bg-white/20 opacity-85 hover:opacity-100'
                  }`}
                >
                  <span aria-hidden="true">💭</span>
                </button>
              )}
            </div>

            {/* Center: Pull Handle for Mobile Bottom-Sheet Mode */}
            {isBottomSheet && (
              <div className="flex-1 self-stretch flex items-start justify-center touch-none pt-0.5">
                <span className="w-10 h-1.5 rounded-full bg-white/30" />
              </div>
            )}

            {/* Right: Horizontal Audio + Slow Audio + Close */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  playPronunciation(targetText, userLearningLanguage, 1.0, {
                    wordId: selectedWord.id,
                    kind: 'w',
                    playKey: `word:${selectedWord.id}`,
                  })
                }
                title={`${t('card.listen')} (Space)`}
                aria-label={t('card.listen')}
                className="w-9 h-9 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-semibold flex items-center justify-center transition-colors"
              >
                <AudioIcon
                  playKey={`word:${selectedWord.id}`}
                  className="w-[1.25em] h-[1.25em]"
                  playingClassName="text-amber-200"
                />
              </button>
              <button
                type="button"
                onClick={() =>
                  playPronunciation(targetText, userLearningLanguage, 0.72, {
                    wordId: selectedWord.id,
                    kind: 'w',
                    playKey: `word-slow:${selectedWord.id}`,
                  })
                }
                title={`${t('card.slow')} (0.7x)`}
                aria-label={t('card.slow')}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-[1.25em] leading-none flex items-center justify-center transition-colors"
              >
                {slowWordStatus === 'loading' ? (
                  <FaSpinner className="animate-spin text-sm text-amber-200" aria-hidden="true" />
                ) : (
                  <span className={slowWordStatus === 'playing' ? 'animate-pulse' : ''}>🐢</span>
                )}
              </button>
              <button
                type="button"
                onClick={closeCard}
                aria-label={t('card.closeEsc')}
                title={t('card.closeEsc')}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
              >
                <FaXmark className="text-sm" />
              </button>
            </div>
          </div>

          <div
            ref={cardScrollRef}
            className={`${
              isBottomSheet ? 'px-4 pb-2.5 pt-1 space-y-2.5' : 'px-5 pb-3.5 pt-1 space-y-3'
            } overflow-y-auto touch-pan-y transition-all duration-300 ${
              isBottomSheet
                ? showEmojiPicker
                  ? 'max-h-[78dvh]'
                  : 'max-h-[66dvh]'
                : isCenteredDesktop
                ? 'max-h-[calc(100dvh-11.5rem)]'
                : 'max-h-[calc(100dvh-9.5rem)]'
            }`}
            style={
              isBottomSheet && showEmojiPicker && keyboardInset > 0
                ? { maxHeight: `max(220px, calc(100dvh - ${keyboardInset + 104}px))` }
                : undefined
            }
          >
            {/* Step 2 Onboarding Tip: sits directly below memory tools, above the word, arrow pointing straight up */}
            {interactionMode === 'explore' && !onboardingTips?.cardTipDismissed && (
              <div className="mb-1 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-400/15 border border-amber-300/40 text-xs text-amber-100">
                <span className="leading-snug">
                  <strong className="text-amber-200">↑ {t('tips.cardTipPrefix')}</strong>{' '}
                  {t('tips.cardTipBody')}
                </span>
                <button
                  type="button"
                  onClick={dismissCardTip}
                  className="px-2 py-0.5 rounded-lg bg-amber-400/25 hover:bg-amber-400/40 text-amber-100 font-bold text-[11px] shrink-0 transition-colors"
                >
                  {t('tips.gotIt')}
                </button>
              </div>
            )}

            {/* Target Word + Reading/Romaji + Translation */}
            <div onTouchStart={handleSheetTouchStart} onTouchEnd={handleSheetTouchEnd}>
              <div className="min-w-0">
                <h3 className="text-xl sm:text-3xl font-extrabold tracking-tight break-words leading-snug">
                  <span
                    className={`relative inline-block max-w-full ${
                      hasHighlight ? 'text-slate-950 min-w-[3.2ch]' : 'text-white'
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

                {(selectedWord.translations.target.reading ||
                  selectedWord.translations.target.romaji) && (
                  <p className="mt-0.5 text-xs sm:text-sm font-medium text-amber-200/90 leading-snug break-words">
                    {[
                      selectedWord.translations.target.reading,
                      selectedWord.translations.target.romaji,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}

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

              {/* Embedded mobile Emoji & Doodle panel (close to word/translation, above memory hook) */}
              {isBottomSheet && showEmojiPicker && (
                <div
                  ref={embeddedStickerRef}
                  onTouchStart={(e) => e.stopPropagation()}
                  onTouchEnd={(e) => e.stopPropagation()}
                  className="mt-2.5"
                >
                  <StickerPicker {...stickerPickerProps} placement="embedded" />
                </div>
              )}

              {/* 1-Line Personal Memory Hook (above example sentence; shown only while editing or when saved) */}
              {interactionMode === 'explore' && (isEditingNote || Boolean(assoc?.note)) && (
                <div className="mt-2.5">
                  {isEditingNote ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 border border-amber-300/50">
                        <span className="text-xs shrink-0">💭</span>
                        <input
                          ref={noteInputRef}
                          type="text"
                          autoFocus
                          maxLength={120}
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          onBlur={() => {
                            updateWordNote(selectedWord.id, noteDraft, userLearningLanguage);
                            setIsEditingNote(false);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              updateWordNote(selectedWord.id, noteDraft, userLearningLanguage);
                              setIsEditingNote(false);
                            } else if (e.key === 'Escape') {
                              e.preventDefault();
                              e.stopPropagation();
                              setIsEditingNote(false);
                            }
                          }}
                          placeholder={(() => {
                            const examples =
                              MEMORY_HOOK_EXAMPLES[userLearningLanguage] ||
                              MEMORY_HOOK_EXAMPLES.en;
                            const idx = Math.abs(Number(selectedWord?.id) || 0) % examples.length;
                            return examples[idx];
                          })()}
                          aria-label={t('card.memoryHook')}
                          className="flex-1 min-w-0 bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none"
                        />
                      </div>
                      {!noteDraft.trim() && (
                        <div className="flex flex-wrap items-center gap-1">
                          {MEMORY_HOOK_STARTERS.map((starter) => {
                            const starterLabel = t(starter.labelKey);
                            const starterPrefix = t(starter.prefixKey);
                            return (
                              <button
                                key={starter.labelKey}
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => {
                                  setNoteDraft(starterPrefix);
                                  requestAnimationFrame(() => {
                                    const el = noteInputRef.current;
                                    if (el) {
                                      el.focus();
                                      el.setSelectionRange(
                                        starterPrefix.length,
                                        starterPrefix.length
                                      );
                                    }
                                  });
                                }}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/[0.07] hover:bg-amber-300/20 border border-white/10 hover:border-amber-300/40 text-[10.5px] font-medium text-slate-300 hover:text-amber-100 transition-colors"
                              >
                                <span aria-hidden="true">{starter.icon}</span>
                                <span>{starterLabel}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-indigo-500/15 border border-indigo-300/30 text-xs text-indigo-100">
                      <button
                        type="button"
                        onClick={() => {
                          setNoteDraft(assoc.note || '');
                          setIsEditingNote(true);
                        }}
                        title={t('card.memoryHook')}
                        className="flex items-center gap-1.5 min-w-0 text-left flex-1 hover:text-white transition-colors"
                      >
                        <span className="shrink-0">💭</span>
                        <span className="truncate font-medium">{assoc.note}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => updateWordNote(selectedWord.id, '', userLearningLanguage)}
                        aria-label={t('card.clear')}
                        className="p-0.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                      >
                        <FaXmark className="text-[10px]" />
                      </button>
                    </div>
                  )}
                </div>
              )}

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

                  {targetExample && (
                    <blockquote className="pl-3 pr-1 py-0 border-l-2 border-amber-300/55 space-y-0.5">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`text-xs sm:text-[13px] ${
                            userLearningLanguage === 'ja' ? 'not-italic' : 'italic'
                          } font-medium text-slate-100 leading-snug`}
                        >
                          “{targetExample}”
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            playPronunciation(targetExample, userLearningLanguage, 0.94, {
                              wordId: selectedWord.id,
                              kind: 'ex',
                              playKey: `ex:${selectedWord.id}`,
                            })
                          }
                          title={t('card.listenExampleTitle')}
                          className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-indigo-200 hover:text-white transition-colors shrink-0"
                        >
                          <AudioIcon
                            playKey={`ex:${selectedWord.id}`}
                            className="text-[10px]"
                            loadingClassName="text-amber-300"
                            playingClassName="text-amber-300"
                          />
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

            {/* EXPLORE MODE DUE NUDGE: launch active recall instead of rating with answer visible */}
            {interactionMode === 'explore' && isDue && (
              <div className="rounded-2xl bg-amber-400/10 border border-amber-300/35 px-3 py-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-200">
                  ⏰ {t('saved.dueNow')}
                </span>
                <button
                  type="button"
                  onClick={() => setInteractionMode('quiz')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition-colors shrink-0"
                >
                  <span>{t('quiz.practiceRecall')}</span>
                  <FaArrowRight className="text-[10px]" />
                </button>
              </div>
            )}

            {/* Metadata Badges Row (Level/POS + Theme Tags + Conjugation + Mastered + Next Review) */}
            <div className="flex items-center gap-1.5 flex-wrap empty:hidden">
              {interactionMode === 'explore' && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
                  {selectedWord.level.toUpperCase()} · {selectedWord.partOfSpeech}
                </span>
              )}

              {interactionMode === 'explore' &&
                wordThemes.slice(0, 2).map((thId) => (
                  <button
                    key={thId}
                    type="button"
                    onClick={() => handleOpenTheme(thId)}
                    title={`Browse ${t(`themes.${thId}`)} theme`}
                    className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[rgb(var(--ww-accent)/0.3)] hover:bg-[rgb(var(--ww-accent)/0.5)] text-slate-100 border border-[rgb(var(--ww-border)/0.3)] transition-colors items-center gap-1"
                  >
                    <span>{THEME_ICON_MAP[thId] || '🏷️'}</span>
                    <span>{t(`themes.${thId}`)}</span>
                  </button>
                ))}

              {isVerb && (interactionMode === 'explore' || quizResolved) && (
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

              {(interactionMode === 'explore' || quizResolved) && (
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

              {interactionMode === 'explore' && !isMastered && srs && !isDue && nextReviewLabel && (
                <span
                  title={t('saved.nextReviewTitle')}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/5 text-slate-300 border border-white/10"
                >
                  ⏰ {t('saved.nextReviewIn', { when: nextReviewLabel })}
                </span>
              )}
            </div>

            {/* PRACTICE / QUIZ MODE vs EXPLORE 6-LANGUAGE PEEK */}
            {interactionMode === 'quiz' ? (
              <PracticePanel
                selectedWord={selectedWord}
                currentWordList={currentWordList}
                userLanguage={userLanguage}
                userLearningLanguage={userLearningLanguage}
                activeQuizType={activeQuizType}
                setActiveQuizType={setActiveQuizType}
                isDue={isDue}
                srs={srs}
                isLastInQuizList={isLastInQuizList}
                isResolved={quizResolved}
                onResolvedChange={setQuizResolved}
                onRecordQuizResult={recordQuizResult}
                onReviewRating={handleReviewRating}
                onNextWord={jumpToNextQuizWord}
                onSpeak={playPronunciation}
                memoryHook={assoc?.note || ''}
              />
            ) : (
              <div className="space-y-3.5">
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
                      {polyglotLoading && !polyglotReady ? (
                        <div className="col-span-2 py-2 text-center text-xs text-slate-400">
                          Loading all 7 languages…
                        </div>
                      ) : (
                        (() => {
                          const allLangs = getAllLanguagesForWord(selectedWord.id);
                          return LANG_META.map((lm) => {
                            const entry = allLangs[lm.code];
                            if (!entry) return null;
                            return (
                              <button
                                key={lm.code}
                                type="button"
                                title={entry.romaji ? `${entry.reading || ''} (${entry.romaji})`.trim() : undefined}
                                onClick={() =>
                                  playPronunciation(entry.translation, lm.code, 1.0, {
                                    wordId: selectedWord.id,
                                    kind: 'w',
                                    playKey: `other:${selectedWord.id}:${lm.code}`,
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-left transition-colors flex items-center justify-between gap-1.5"
                              >
                                <span className="text-xs truncate">
                                  <span className="mr-1">{lm.flag}</span>
                                  <span className="font-medium text-white">
                                    {entry.translation}
                                  </span>
                                  {entry.reading && (
                                    <span className="ml-1 text-[10px] text-amber-200/80">
                                      {entry.reading}
                                    </span>
                                  )}
                                </span>
                                <AudioIcon
                                  playKey={`other:${selectedWord.id}:${lm.code}`}
                                  className="text-[10px] text-slate-400 shrink-0"
                                  loadingClassName="text-amber-300"
                                  playingClassName="text-amber-300"
                                />
                              </button>
                            );
                          });
                        })()
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Always-visible Prev / Next list navigation bar */}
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[rgb(var(--ww-accent))] hover:bg-[rgb(var(--ww-accent-hover))] text-xs font-bold text-white transition-colors"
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
