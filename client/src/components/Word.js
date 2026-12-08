import { forwardRef, useContext, useEffect, useRef, useCallback } from 'react';
import { AppContext } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { WordMapContext } from '../contexts/WordMapContext';
import { FaCheck } from 'react-icons/fa6';
import { useTranslation } from 'react-i18next';
import { isWordDueForReview } from '../utils/srs';
import { computePanForSelectedWord } from '../utils/wordMapCalculations';
import { getNounGenderTextColor } from '../utils/nounGender';

export const TrailFlagIcon = ({ className = 'w-2.5 h-2.5 shrink-0' }) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M3 1.5v13"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M3.6 2.2l8.9 2.4c.7.2.7 1.1 0 1.4L3.6 8.6V2.2z"
      fill="currentColor"
    />
  </svg>
);

const Word = forwardRef(({ word, position, dimensions }, ref) => {
  const { t } = useTranslation();
  const { userWordAssociations, updateUserWordAssociation } = useAuth();
  const {
    selectedWord,
    setSelectedWord,
    activeContent,
    setActiveContent,
    selectedSticker,
    setSelectedSticker,
    selectedSticker2,
    setSelectedSticker2,
    isDragging,
    setShowEmojiPicker,
    selectedHighlight,
    setSelectedHighlight,
    setShowHighlightPicker,
    userLearningLanguage,
    interactionMode,
    zoomLevel,
    setPinPosition,
    setHoverPinPosition,
    setIsHovering,
    resetHoverPinPosition,
    holdHoverPinPosition,
  } = useContext(AppContext);
  const { scheduleAutoPan, cancelAutoPan } = useContext(WordMapContext);

  const assoc = userWordAssociations[word.id];
  const sticker = assoc?.emoji || '';
  const sticker2 = assoc?.emoji2 || '';
  const highlight = assoc?.highlightColor || '#ffffff';
  const discoveredThisLanguage =
    assoc?.languageCodes?.includes(userLearningLanguage) || false;
  const isMastered =
    assoc?.masteredLanguages?.includes(userLearningLanguage) || false;
  const isSelected = selectedWord?.id === word.id && activeContent;
  const hasCustomHighlight = Boolean(highlight && highlight !== '#ffffff');
  const isPermanentlyMarked = Boolean(sticker || sticker2 || hasCustomHighlight || isMastered);
  const isExploredMarked = isPermanentlyMarked && discoveredThisLanguage;
  const isCarriedOver = isPermanentlyMarked && !discoveredThisLanguage;
  const isDueForReview = isWordDueForReview(assoc, userLearningLanguage);

  const nounGender =
    word.partOfSpeech === 'noun' ? word.translations?.target?.gender || null : null;
  const isLightPillSurface = isSelected || isExploredMarked;
  const genderTextColor = getNounGenderTextColor(nounGender, isLightPillSurface);

  const computePinAnchor = useCallback(() => {
    const w = dimensions.width || 140;
    const h = dimensions.height || 50;
    return {
      x: `calc(50% + ${position.centerX + w * 0.28}px)`,
      y: `calc(50% + ${position.centerY - h * 0.24}px)`,
    };
  }, [position, dimensions]);

  const handleWordClick = useCallback(() => {
    setShowEmojiPicker(false);

    if (selectedWord?.id === word.id && activeContent) {
      cancelAutoPan();
      setShowHighlightPicker(false);
      setActiveContent(false);
      setSelectedWord(null);
      setPinPosition(null);
      resetHoverPinPosition();
      return;
    }

    const wordHasHighlight = Boolean(highlight && highlight !== '#ffffff');
    setShowHighlightPicker(interactionMode === 'explore' && !wordHasHighlight);

    const pinDelay = activeContent && selectedWord ? 400 : 240;
    setPinPosition(computePinAnchor());
    scheduleAutoPan(
      (prevPan) => computePanForSelectedWord(position, zoomLevel, prevPan, false),
      pinDelay
    );

    setSelectedSticker(sticker);
    setSelectedSticker2(sticker2);
    setSelectedHighlight(highlight);
    if (!discoveredThisLanguage) {
      updateUserWordAssociation(word.id, sticker, highlight, userLearningLanguage, sticker2);
    }
    setSelectedWord(word);
    setActiveContent(true);
  }, [
    selectedWord,
    word,
    activeContent,
    sticker,
    sticker2,
    highlight,
    discoveredThisLanguage,
    userLearningLanguage,
    interactionMode,
    zoomLevel,
    position,
    computePinAnchor,
    scheduleAutoPan,
    cancelAutoPan,
    setPinPosition,
    resetHoverPinPosition,
    setSelectedSticker,
    setSelectedSticker2,
    setSelectedHighlight,
    setSelectedWord,
    setActiveContent,
    setShowEmojiPicker,
    setShowHighlightPicker,
    updateUserWordAssociation,
  ]);

  // Keep pin anchored if word dimensions/positions update while selected
  useEffect(() => {
    if (selectedWord?.id === word.id && activeContent) {
      setPinPosition(computePinAnchor());
    }
  }, [selectedWord?.id, word.id, activeContent, computePinAnchor, setPinPosition]);

  // Sync sticker / highlight edits from ContentWindow back to localStorage
  useEffect(() => {
    if (selectedWord?.id === word.id && activeContent) {
      if (
        selectedSticker !== sticker ||
        selectedSticker2 !== sticker2 ||
        selectedHighlight !== highlight
      ) {
        updateUserWordAssociation(
          word.id,
          selectedSticker,
          selectedHighlight,
          userLearningLanguage,
          selectedSticker2
        );
      }
    }
  }, [
    selectedWord,
    activeContent,
    selectedSticker,
    selectedSticker2,
    selectedHighlight,
    sticker,
    sticker2,
    highlight,
    word.id,
    userLearningLanguage,
    updateUserWordAssociation,
  ]);

  const pointerStartRef = useRef({ time: 0, x: 0, y: 0 });

  const handlePointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointerStartRef.current = {
      time: Date.now(),
      x: e.clientX,
      y: e.clientY,
    };
  };

  const handlePointerUp = (e) => {
    const start = pointerStartRef.current;
    if (start.time) {
      const elapsed = Date.now() - start.time;
      const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      if (elapsed < 450 && moved < 14 && !isDragging) {
        handleWordClick();
      }
    }
    if (e.pointerType !== 'mouse') {
      setIsHovering(false);
      resetHoverPinPosition();
    }
    pointerStartRef.current = { time: 0, x: 0, y: 0 };
  };

  const handlePointerCancel = () => {
    pointerStartRef.current = { time: 0, x: 0, y: 0 };
    setIsHovering(false);
    resetHoverPinPosition();
  };

  const handleWordHover = (e) => {
    if (e.pointerType === 'touch') return;
    setIsHovering(true);
    holdHoverPinPosition();
    setHoverPinPosition(computePinAnchor());
  };

  const handleWordHoverEnd = (e) => {
    if (e.pointerType === 'touch') return;
    setIsHovering(false);
    resetHoverPinPosition();
  };

  return (
    <>
      <div
        ref={ref}
        data-flip-id={`word-${word.id}`}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onPointerEnter={handleWordHover}
        onPointerLeave={handleWordHoverEnd}
        className={`word select-none touch-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full min-w-[5.75rem] text-center px-5 py-2 whitespace-nowrap font-bold tracking-tight transition-[background-color,border-color,color,box-shadow,transform] duration-300 ${
          isSelected
            ? 'bg-white text-slate-950 ring-4 ring-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.55)] z-20 scale-105'
            : isExploredMarked
            ? 'bg-white/95 text-slate-900 border-2 border-white shadow-lg shadow-black/30 hover:scale-105 z-10'
            : isCarriedOver
            ? 'bg-[rgb(var(--ww-pill-bg)/0.75)] backdrop-blur-md text-slate-100 border-2 border-dashed border-[rgb(var(--ww-border)/0.6)] hover:border-white hover:bg-white/15 hover:scale-105'
            : 'bg-[rgb(var(--ww-pill-bg)/0.75)] backdrop-blur-md text-slate-100 border border-dashed border-[rgb(var(--ww-border)/0.4)] hover:border-white hover:bg-white/15 hover:scale-105'
        }`}
        style={{
          top: `calc(50% + ${position.centerY}px)`,
          left: `calc(50% + ${position.centerX}px)`,
          fontSize: '1.65rem',
          ...(hasCustomHighlight &&
            (isExploredMarked || isSelected) && {
              backgroundColor: highlight,
              borderColor: highlight,
              color: '#0f172a',
            }),
          ...(hasCustomHighlight &&
            isCarriedOver &&
            !isSelected && {
              borderColor: highlight,
              boxShadow: `0 0 14px ${highlight}33`,
            }),
          cursor: isDragging ? 'grabbing' : 'pointer',
        }}
      >
        <span
          className="relative z-10"
          style={genderTextColor ? { color: genderTextColor } : undefined}
        >
          {word.translations.target?.translation}
        </span>

        {isDueForReview && !isSelected && (
          <span
            aria-hidden="true"
            className="absolute -inset-1.5 rounded-full ring-2 ring-amber-300/80 shadow-[0_0_20px_rgba(251,191,36,0.55)] animate-pulse pointer-events-none"
          />
        )}

        {isDueForReview ? (
          <span
            title={t('saved.dueNow')}
            className="absolute -top-1.5 -right-1.5 z-20 w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-md border border-white text-[10px] leading-none"
          >
            ⏰
          </span>
        ) : (
          isMastered && (
            <span
              title={t('card.mastered')}
              className="absolute -top-1.5 -right-1.5 z-20 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md border border-white"
            >
              <FaCheck className="text-[10px]" />
            </span>
          )
        )}
      </div>

      {sticker && (
        <div
          className={`absolute pointer-events-none z-30 -translate-x-1/2 -translate-y-1/2 leading-none drop-shadow-[0_3px_8px_rgba(0,0,0,0.55)] transition-opacity duration-300 ${
            isCarriedOver && !isSelected ? 'opacity-75' : 'opacity-100'
          }`}
          style={{
            top: `calc(50% + ${position.centerY}px)`,
            left: `calc(50% + ${position.centerX - (dimensions.width || 140) / 2 - 2}px)`,
            fontSize: '2.1rem',
          }}
        >
          {sticker}
        </div>
      )}

      {sticker2 && (
        <div
          className={`absolute pointer-events-none z-30 -translate-x-1/2 -translate-y-1/2 leading-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] transition-opacity duration-300 ${
            isCarriedOver && !isSelected ? 'opacity-75' : 'opacity-100'
          }`}
          style={{
            top: `calc(50% + ${position.centerY - (dimensions.height || 52) / 2 + 2}px)`,
            left: `calc(50% + ${position.centerX - (dimensions.width || 140) / 2 + 14}px)`,
            fontSize: '1.35rem',
          }}
        >
          {sticker2}
        </div>
      )}
    </>
  );
});

export default Word;
