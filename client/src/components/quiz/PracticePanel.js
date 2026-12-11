import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FaArrowRight,
  FaCheck,
  FaEye,
  FaLightbulb,
  FaRotateRight,
} from 'react-icons/fa6';
import AudioIcon from '../AudioIcon';
import SrsRatingBar from './SrsRatingBar';
import {
  QUIZ_TYPES,
  buildQuizOptions,
  buildTypingHint,
  gradeTypedMeaning,
} from './quizUtils';

/**
 * Unified Practice / Quiz panel supporting Smart (Adaptive), Flashcard, Multiple Choice,
 * and Type Meaning — all designed to work seamlessly with the visible target-language Word Map.
 * Shows the SRS rating bar (Again / Good / Easy) only when reviewing due words.
 */
const PracticePanel = ({
  selectedWord,
  currentWordList,
  userLanguage,
  userLearningLanguage,
  activeQuizType,
  setActiveQuizType,
  isDue,
  srs,
  isLastInQuizList,
  isResolved,
  onResolvedChange,
  onRecordQuizResult,
  onReviewRating,
  onNextWord,
  onSpeak,
  memoryHook = '',
}) => {
  const { t } = useTranslation();

  const [wrongAttempts, setWrongAttempts] = useState({});
  const [typedValue, setTypedValue] = useState('');
  const [typedFeedback, setTypedFeedback] = useState(null); // null | 'exact' | 'accent' | 'wrong' | 'revealed'
  const [matchedAnswer, setMatchedAnswer] = useState('');
  const [hintLevel, setHintLevel] = useState(0);
  const [hadMistake, setHadMistake] = useState(false);
  const [gaveUp, setGaveUp] = useState(false);
  const [showHookHint, setShowHookHint] = useState(false);

  const typingInputRef = useRef(null);

  const targetText = selectedWord?.translations?.target?.translation || '';
  const sourceText = selectedWord?.translations?.source?.translation || '';
  const targetExample = selectedWord?.translations?.target?.example || '';
  const sourceExample = selectedWord?.translations?.source?.example || '';
  const literalText = selectedWord?.translations?.target?.literal || '';
  const altSourceText = (selectedWord?.translations?.source?.alternateTranslations || [])
    .map((a) => a.translation)
    .filter(Boolean)
    .join(', ');

  // Reset per-word state when switching word or challenge type
  useEffect(() => {
    setWrongAttempts({});
    setTypedValue('');
    setTypedFeedback(null);
    setMatchedAnswer('');
    setHintLevel(0);
    setHadMistake(false);
    setGaveUp(false);
    setShowHookHint(false);
    onResolvedChange(false);
  }, [selectedWord?.id, activeQuizType, onResolvedChange]);

  // Auto-focus typing input on desktop (avoid jarring virtual keyboard pop on phones)
  useEffect(() => {
    const isCoarse =
      typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    if (activeQuizType === 'typing' && !isResolved && !isCoarse) {
      const timer = setTimeout(() => typingInputRef.current?.focus(), 60);
      return () => clearTimeout(timer);
    }
  }, [activeQuizType, selectedWord?.id, isResolved]);

  const quizOptions = useMemo(
    () => buildQuizOptions(selectedWord, currentWordList),
    [selectedWord, currentWordList]
  );

  // Recommended SRS rating for due words
  const recommendedRating = useMemo(() => {
    if (gaveUp || hadMistake) return 'again';
    if (hintLevel > 0 || typedFeedback === 'accent') return 'good';
    return 'good';
  }, [gaveUp, hadMistake, hintLevel, typedFeedback]);

  // Multiple Choice handler
  const handleChoice = useCallback(
    (opt) => {
      if (!selectedWord || !opt || isResolved) return;
      if (opt.isCorrect) {
        onResolvedChange(true);
        onRecordQuizResult(true, selectedWord.id, userLearningLanguage, isDue);
        onSpeak(targetText, userLearningLanguage, 1.0, {
          wordId: selectedWord.id,
          kind: 'w',
        });
      } else {
        setHadMistake(true);
        setWrongAttempts((prev) => {
          if (!prev[opt.id]) {
            onRecordQuizResult(false, selectedWord.id, userLearningLanguage, isDue);
          }
          return { ...prev, [opt.id]: true };
        });
      }
    },
    [
      selectedWord,
      isResolved,
      onResolvedChange,
      onRecordQuizResult,
      userLearningLanguage,
      isDue,
      targetText,
      onSpeak,
    ]
  );

  // Flashcard handlers
  const handleFlashcardReveal = useCallback(() => {
    if (isResolved) return;
    onResolvedChange(true);
    onSpeak(targetText, userLearningLanguage, 1.0, {
      wordId: selectedWord?.id,
      kind: 'w',
    });
  }, [isResolved, onResolvedChange, onSpeak, targetText, userLearningLanguage, selectedWord?.id]);

  const handleFlashcardSelfGrade = useCallback(
    (knewIt) => {
      if (!selectedWord) return;
      onRecordQuizResult(knewIt, selectedWord.id, userLearningLanguage, false);
      onNextWord();
    },
    [selectedWord, onRecordQuizResult, userLearningLanguage, onNextWord]
  );

  // Type Meaning handlers
  const handleTypingSubmit = useCallback(
    (e) => {
      if (e) e.preventDefault();
      if (!selectedWord || isResolved || !typedValue.trim()) return;
      const result = gradeTypedMeaning(typedValue, selectedWord, userLanguage);
      if (result.status === 'exact' || result.status === 'accent') {
        setTypedFeedback(result.status);
        setMatchedAnswer(result.matchedAnswer);
        onResolvedChange(true);
        onRecordQuizResult(true, selectedWord.id, userLearningLanguage, isDue);
        onSpeak(targetText, userLearningLanguage, 1.0, {
          wordId: selectedWord.id,
          kind: 'w',
        });
      } else {
        setTypedFeedback('wrong');
        setHadMistake(true);
        onRecordQuizResult(false, selectedWord.id, userLearningLanguage, isDue);
      }
    },
    [
      selectedWord,
      isResolved,
      typedValue,
      userLanguage,
      userLearningLanguage,
      onResolvedChange,
      onRecordQuizResult,
      isDue,
      onSpeak,
      targetText,
    ]
  );

  const handleTypingReveal = useCallback(() => {
    if (!selectedWord || isResolved) return;
    setTypedFeedback('revealed');
    setGaveUp(true);
    onResolvedChange(true);
    onRecordQuizResult(false, selectedWord.id, userLearningLanguage, isDue);
    onSpeak(targetText, userLearningLanguage, 1.0, {
      wordId: selectedWord.id,
      kind: 'w',
    });
  }, [
    selectedWord,
    isResolved,
    onResolvedChange,
    onRecordQuizResult,
    userLearningLanguage,
    isDue,
    onSpeak,
    targetText,
  ]);

  // Keyboard shortcuts specific to Practice mode (1-4 for options, Enter to advance/rate, Space to flip)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (!selectedWord) return;
      const tag = e.target?.tagName;
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable;

      if (isResolved) {
        if (e.key === 'Enter' && !isInput) {
          e.preventDefault();
          if (isDue) {
            onReviewRating(recommendedRating);
          } else if (activeQuizType === 'flashcard') {
            handleFlashcardSelfGrade(true);
          } else {
            onNextWord();
          }
        }
        return;
      }

      if (isInput) return;

      if (activeQuizType === 'flashcard' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleFlashcardReveal();
        return;
      }

      if (activeQuizType === 'choice' && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (quizOptions[idx]) {
          e.preventDefault();
          handleChoice(quizOptions[idx]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    selectedWord,
    isResolved,
    isDue,
    recommendedRating,
    onReviewRating,
    activeQuizType,
    handleFlashcardSelfGrade,
    handleFlashcardReveal,
    onNextWord,
    quizOptions,
    handleChoice,
  ]);

  return (
    <div className="space-y-2.5 pt-1">
      {/* Compact Quiz Type Switcher Bar (auto-selected per word, user can switch anytime) */}
      <div className="flex items-center gap-1.5">
        {QUIZ_TYPES.map((qt) => {
          const active = activeQuizType === qt.id;
          return (
            <button
              key={qt.id}
              type="button"
              onClick={() => setActiveQuizType(qt.id)}
              title={t(`quiz.type_${qt.id}`)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                active
                  ? 'bg-amber-400/20 border-amber-300/60 text-amber-100 shadow-sm'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span>{qt.icon}</span>
              <span>{t(`quiz.short_${qt.id}`)}</span>
            </button>
          );
        })}
      </div>

      {/* Revealable Personal Memory Hook Hint (before answer is revealed) */}
      {memoryHook && !isResolved && (
        <div>
          {showHookHint ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-500/15 border border-indigo-300/35 text-xs text-indigo-100">
              <span className="shrink-0">💭</span>
              <span className="font-medium leading-snug break-words">{memoryHook}</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowHookHint(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/12 hover:bg-indigo-500/22 border border-indigo-300/25 hover:border-indigo-300/45 text-[11px] font-semibold text-indigo-200 hover:text-white transition-colors"
            >
              <span>💭</span>
              <span>{t('quiz.showMyHook')}</span>
            </button>
          )}
        </div>
      )}

      {/* === 1. FLASHCARD (FLIP & RATE) === */}
      {activeQuizType === 'flashcard' && (
        <div className="space-y-2.5">
          {!isResolved ? (
            <div className="rounded-2xl bg-white/[0.04] border border-white/12 px-3.5 py-4 text-center space-y-3">
              <p className="text-xs text-slate-300">{t('quiz.flashcardPrompt')}</p>
              <button
                type="button"
                onClick={handleFlashcardReveal}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <FaEye />
                <span>{t('quiz.revealAnswer')} (↵)</span>
              </button>
            </div>
          ) : (
            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/30 px-3.5 py-3 space-y-1">
              <p className="text-base sm:text-lg font-bold text-emerald-100 leading-snug">
                {sourceText}
              </p>
              {altSourceText && (
                <p className="text-xs text-slate-300">{altSourceText}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* === 2. MULTIPLE CHOICE === */}
      {activeQuizType === 'choice' && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {t('card.quizPrompt')}
          </p>

          <div className="grid grid-cols-1 gap-2">
            {quizOptions.map((opt, idx) => {
              const isWrong = !!wrongAttempts[opt.id];
              const showCorrect = isResolved && opt.isCorrect;

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleChoice(opt)}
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
                    <span className="text-xs font-bold text-emerald-300 shrink-0">
                      ✓ {t('card.correct')}
                    </span>
                  )}
                  {isWrong && (
                    <span className="text-xs font-normal text-rose-200/90 text-right">
                      {t('card.tryAgain')} “{opt.targetText}”
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* === 3. TYPE MEANING (NATIVE LANGUAGE RECALL) === */}
      {activeQuizType === 'typing' && (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {t('quiz.typePrompt')}
          </p>

          {!isResolved ? (
            <form onSubmit={handleTypingSubmit} className="space-y-2">
              {hintLevel > 0 && (
                <div className="px-3 py-1.5 rounded-xl bg-amber-400/10 border border-amber-300/25 text-amber-200 font-mono text-xs tracking-wider">
                  💡 {buildTypingHint(sourceText, userLanguage, hintLevel)}
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  ref={typingInputRef}
                  type="text"
                  value={typedValue}
                  onChange={(e) => {
                    setTypedValue(e.target.value);
                    if (typedFeedback === 'wrong') setTypedFeedback(null);
                  }}
                  placeholder={t('quiz.typePlaceholder')}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="done"
                  className={`flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-white/10 border text-sm font-semibold text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                    typedFeedback === 'wrong'
                      ? 'border-rose-400 focus:ring-rose-400/50'
                      : 'border-white/20 focus:border-amber-300 focus:ring-amber-300/40'
                  }`}
                />
                <button
                  type="submit"
                  disabled={!typedValue.trim()}
                  className="px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-xs shrink-0 transition-colors"
                >
                  {t('quiz.check')}
                </button>
              </div>

              {typedFeedback === 'wrong' && (
                <p className="text-xs text-rose-300 font-medium">
                  ✕ {t('quiz.notQuite')}
                </p>
              )}

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => setHintLevel((n) => Math.min(n + 1, 3))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] font-semibold text-slate-300 hover:text-amber-200 transition-colors"
                >
                  <FaLightbulb className="text-[10px]" />
                  <span>{t('quiz.hint')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleTypingReveal}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] font-semibold text-slate-300 hover:text-white transition-colors"
                >
                  <FaEye className="text-[10px]" />
                  <span>{t('quiz.revealAnswer')}</span>
                </button>
              </div>
            </form>
          ) : (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-sm font-semibold space-y-0.5 ${
                typedFeedback === 'revealed'
                  ? 'bg-rose-500/15 border-rose-400/40 text-rose-100'
                  : typedFeedback === 'accent'
                  ? 'bg-amber-400/15 border-amber-300/45 text-amber-100'
                  : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
              }`}
            >
              {typedFeedback === 'exact' && (
                <p className="text-xs font-bold text-emerald-300">
                  ✓ {t('card.correct')} — {matchedAnswer || sourceText}
                </p>
              )}
              {typedFeedback === 'accent' && (
                <p className="text-xs font-bold text-amber-200">
                  ✓ {t('quiz.watchAccent', { answer: matchedAnswer || sourceText })}
                </p>
              )}
              {typedFeedback === 'revealed' && (
                <p className="text-xs font-bold text-rose-200">
                  {t('quiz.correctAnswer')}: <span className="text-white">{sourceText}</span>
                </p>
              )}
              {altSourceText && (
                <p className="text-[11px] font-normal text-slate-300">{altSourceText}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* === POST-REVEAL CONTEXT + RATING / NEXT FOOTER === */}
      {isResolved && (
        <div className="pt-1 space-y-2">
          {targetExample && (
            <div className="flex items-start justify-between gap-2 text-xs text-slate-200 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
              <div className="space-y-0.5">
                <p>💬 “{targetExample}”</p>
                {sourceExample && (
                  <p className="text-[11px] text-slate-400">{sourceExample}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  onSpeak(targetExample, userLearningLanguage, 0.94, {
                    wordId: selectedWord.id,
                    kind: 'ex',
                    playKey: `quiz-ex:${selectedWord.id}`,
                  })
                }
                title={t('quiz.listenExample')}
                className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-indigo-200 hover:text-white shrink-0"
              >
                <AudioIcon
                  playKey={`quiz-ex:${selectedWord.id}`}
                  className="text-[10px]"
                  loadingClassName="text-amber-300"
                  playingClassName="text-amber-300"
                />
              </button>
            </div>
          )}

          {memoryHook && (
            <p className="text-xs text-indigo-100 bg-indigo-500/15 border border-indigo-300/30 rounded-xl px-3 py-1.5">
              💭 {memoryHook}
            </p>
          )}

          {literalText && (
            <p className="text-xs text-amber-200 bg-amber-400/10 border border-amber-300/20 rounded-xl px-3 py-1.5">
              💡 {t('card.literal')}: “{literalText}”
            </p>
          )}

          {isDue ? (
            <SrsRatingBar
              srs={srs}
              recommendedRating={recommendedRating}
              onRate={onReviewRating}
            />
          ) : activeQuizType === 'flashcard' ? (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300/85 text-center">
                {t('quiz.didYouGetIt', 'Did you get it right?')}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleFlashcardSelfGrade(false)}
                  className="py-2.5 px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-100 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <FaRotateRight className="text-[11px]" />
                  <span>{t('quiz.stillLearning')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleFlashcardSelfGrade(true)}
                  className="py-2.5 px-3 rounded-xl bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-100 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <FaCheck className="text-[11px]" />
                  <span>{t('quiz.gotIt')} (↵)</span>
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={onNextWord}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>
                {isLastInQuizList ? t('card.nextListButton') : t('card.nextWord')} (↵)
              </span>
              <FaArrowRight />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default PracticePanel;
