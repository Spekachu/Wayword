import React, { useContext, useState, useEffect, useMemo } from 'react';
import { AppContext } from '../contexts/AppContext';
import { WordMapContext } from '../contexts/WordMapContext';
import { useAuth } from '../contexts/AuthContext';
import EmojiPicker from 'emoji-picker-react';
import { useTranslation } from 'react-i18next';
import {
  FaVolumeHigh,
  FaXmark,
  FaCheck,
  FaLightbulb,
  FaArrowRight,
  FaFaceSmile,
} from 'react-icons/fa6';

const HIGHLIGHT_SWATCHES = [
  { color: '#ffffff', label: 'Ivory' },
  { color: '#fef08a', label: 'Solar' },
  { color: '#bbf7d0', label: 'Mint' },
  { color: '#bae6fd', label: 'Sky' },
  { color: '#ddd6fe', label: 'Iris' },
  { color: '#fbcfe8', label: 'Rose' },
  { color: '#fed7aa', label: 'Amber' },
  { color: '#99f6e4', label: 'Teal' },
];

const QUICK_STICKERS = ['⭐', '🔥', '💡', '❤️', '🧠', '🎯', '🗣️', '🌿'];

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

const ContentWindow = () => {
  const { t } = useTranslation();
  const {
    userWordAssociations,
    toggleMasteredWord,
    recordQuizResult,
  } = useAuth();
  const {
    selectedWord,
    setSelectedWord,
    activeContent,
    setActiveContent,
    selectedSticker,
    setSelectedSticker,
    showEmojiPicker,
    setShowEmojiPicker,
    selectedHighlight,
    setSelectedHighlight,
    userLearningLanguage,
    interactionMode,
    setFocusWordId,
  } = useContext(AppContext);
  const { currentWordList } = useContext(WordMapContext);

  const [showPolyglot, setShowPolyglot] = useState(false);
  const [wrongAttempts, setWrongAttempts] = useState({});
  const [answeredCorrectly, setAnsweredCorrectly] = useState(false);

  useEffect(() => {
    setWrongAttempts({});
    setAnsweredCorrectly(false);
    setShowEmojiPicker(false);
  }, [selectedWord?.id, interactionMode, setShowEmojiPicker]);

  const playPronunciation = (text, langCode = userLearningLanguage, rate = 1.0) => {
    if (!text || !('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = SPEECH_LOCALE[langCode] || langCode;
    utterance.rate = rate;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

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

    // Deterministic pseudo-shuffle seeded by word ID so layout doesn't jump mid-render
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

  if (!activeContent || !selectedWord) {
    return null;
  }

  const assoc = userWordAssociations[selectedWord.id];
  const isMastered =
    assoc?.masteredLanguages?.includes(userLearningLanguage) || false;

  const targetText = selectedWord.translations.target.translation;
  const sourceText = selectedWord.translations.source.translation;
  const literalText =
    selectedWord.translations.target.literal_translation ||
    selectedWord.translations.source.literal_translation ||
    null;

  const closeCard = () => {
    setActiveContent(false);
    setShowEmojiPicker(false);
    setSelectedWord(null);
  };

  const handleQuizChoice = (opt) => {
    if (answeredCorrectly) return;
    if (opt.isCorrect) {
      setAnsweredCorrectly(true);
      recordQuizResult(true, selectedWord.id, userLearningLanguage);
      playPronunciation(targetText, userLearningLanguage, 1.0);
    } else {
      if (!wrongAttempts[opt.id]) {
        recordQuizResult(false, selectedWord.id, userLearningLanguage);
      }
      setWrongAttempts((prev) => ({ ...prev, [opt.id]: true }));
    }
  };

  const jumpToNextQuizWord = () => {
    if (!currentWordList?.length) return;
    const unmastered = currentWordList.filter(
      (w) =>
        w.id !== selectedWord.id &&
        !userWordAssociations[w.id]?.masteredLanguages?.includes(userLearningLanguage)
    );
    const candidates = unmastered.length > 0 ? unmastered : currentWordList.filter((w) => w.id !== selectedWord.id);
    if (!candidates.length) return;
    const next = candidates[Math.floor(Math.random() * candidates.length)];
    setFocusWordId(next.id);
  };

  return (
    <aside
      aria-label="Word details"
      className="fixed bottom-3 right-3 left-3 sm:left-auto sm:bottom-5 sm:right-5 sm:w-[27rem] z-30 bg-[#0d1329]/95 backdrop-blur-2xl border border-white/15 rounded-3xl shadow-[0_24px_60px_rgba(0,0,0,0.65)] text-white overflow-hidden animate-in fade-in"
    >
      {/* Top Accent Strip */}
      <div
        className="h-1.5 w-full"
        style={{
          background:
            selectedHighlight && selectedHighlight !== '#ffffff'
              ? selectedHighlight
              : 'linear-gradient(90deg, #6366f1, #a855f7, #ec4899)',
        }}
      />

      <div className="p-5 space-y-4 max-h-[80dvh] overflow-y-auto">
        {/* Header Row: Badges + Close */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
              {selectedWord.level.toUpperCase()} · {selectedWord.partOfSpeech}
            </span>
            {interactionMode === 'explore' && (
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
          </div>

          <button
            type="button"
            onClick={closeCard}
            aria-label="Close card"
            className="p-1.5 rounded-full bg-white/10 text-slate-300 hover:text-white hover:bg-white/15 transition-colors"
          >
            <FaXmark className="text-sm" />
          </button>
        </div>

        {/* Target Word + Audio Buttons */}
        <div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {selectedSticker && <span className="text-2xl shrink-0">{selectedSticker}</span>}
              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white break-words">
                {targetText}
              </h3>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => playPronunciation(targetText, userLearningLanguage, 1.0)}
                title={t('card.listen')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-semibold transition-colors shadow-sm"
              >
                <FaVolumeHigh />
              </button>
              <button
                type="button"
                onClick={() => playPronunciation(targetText, userLearningLanguage, 0.68)}
                title={`${t('card.slow')} (0.7x)`}
                className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/12 text-xs font-semibold text-slate-200 transition-colors"
              >
                🐢
              </button>
            </div>
          </div>

          {/* EXPLORE MODE CONTENT */}
          {interactionMode === 'explore' && (
            <div className="mt-2.5 space-y-2.5">
              <p className="text-lg font-semibold text-indigo-100">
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

              {literalText && (
                <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-amber-400/12 border border-amber-300/25 text-amber-200 text-xs">
                  <FaLightbulb className="text-amber-300 mt-0.5 shrink-0" />
                  <span>
                    <strong className="font-semibold text-amber-100">
                      {t('card.literal')}:
                    </strong>{' '}
                    “{literalText}”
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* QUIZ MODE CHALLENGE */}
        {interactionMode === 'quiz' ? (
          <div className="space-y-2.5 pt-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t('card.quizPrompt')}
            </p>
            <div className="grid grid-cols-1 gap-2">
              {quizOptions.map((opt) => {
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
                        : 'bg-white/6 border-white/12 text-slate-100 hover:bg-white/12 hover:border-white/30'
                    }`}
                  >
                    <span>{opt.sourceText}</span>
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
                  {t('card.nextWord')}
                  <FaArrowRight />
                </button>
              </div>
            )}
          </div>
        ) : (
          /* EXPLORE MODE MEMORY TOOLS & 6-LANGUAGE PEEK */
          <>
            {/* Highlight Color Swatches */}
            <div className="pt-2 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {t('card.highlight')}
                </span>
                <div className="flex items-center gap-1.5">
                  {HIGHLIGHT_SWATCHES.map((swatch) => {
                    const active = selectedHighlight === swatch.color;
                    return (
                      <button
                        key={swatch.color}
                        type="button"
                        title={swatch.label}
                        onClick={() => setSelectedHighlight(swatch.color)}
                        className={`w-5 h-5 rounded-full transition-transform ${
                          active
                            ? 'scale-125 ring-2 ring-white ring-offset-2 ring-offset-[#0d1329]'
                            : 'opacity-80 hover:opacity-100 hover:scale-110'
                        }`}
                        style={{ backgroundColor: swatch.color }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Quick Emoji Stickers */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
                  {t('card.sticker')}
                </span>
                <div className="flex items-center gap-1 flex-wrap justify-end">
                  {QUICK_STICKERS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() =>
                        setSelectedSticker(selectedSticker === emoji ? '' : emoji)
                      }
                      className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center transition-colors ${
                        selectedSticker === emoji
                          ? 'bg-indigo-500/40 border border-indigo-300'
                          : 'bg-white/6 hover:bg-white/15'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowEmojiPicker((v) => !v)}
                    title={t('card.moreEmojis')}
                    className="h-7 px-2 rounded-lg bg-white/8 hover:bg-white/15 border border-white/12 text-xs text-slate-200 inline-flex items-center gap-1"
                  >
                    <FaFaceSmile className="text-amber-300" />+
                  </button>
                  {selectedSticker && (
                    <button
                      type="button"
                      onClick={() => setSelectedSticker('')}
                      className="h-7 px-2 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-[11px] text-rose-200"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {showEmojiPicker && (
                <div className="pt-2 rounded-2xl overflow-hidden">
                  <EmojiPicker
                    onEmojiClick={(emojiData) => {
                      setSelectedSticker(emojiData.emoji);
                      setShowEmojiPicker(false);
                    }}
                    width="100%"
                    height={280}
                    theme="dark"
                    autoFocusSearch={false}
                    skinTonesDisabled
                    previewConfig={{ showPreview: false }}
                  />
                </div>
              )}
            </div>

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
                    {showPolyglot ? 'Hide' : 'Show'}
                  </span>
                </button>

                {showPolyglot && (
                  <div className="mt-2.5 grid grid-cols-2 gap-1.5">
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
                          className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/12 border border-white/8 text-left transition-colors flex items-center justify-between gap-1.5"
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
          </>
        )}
      </div>
    </aside>
  );
};

export default ContentWindow;
