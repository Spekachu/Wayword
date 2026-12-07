import { forwardRef, useContext, useEffect, useRef, useCallback, useState } from 'react';
import { AppContext } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { WordMapContext } from '../contexts/WordMapContext';
import { useAnimationFrame } from '../hooks/useAnimationFrame';
import { FaCheck } from 'react-icons/fa6';
import { useTranslation } from 'react-i18next';
import { isWordDueForReview } from '../utils/srs';
import { computePanForSelectedWord } from '../utils/wordMapCalculations';
import { getNounGenderTextColor } from '../utils/nounGender';

const TrailFlagIcon = ({ className = 'w-2.5 h-2.5 shrink-0' }) => (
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

const Word = forwardRef(({ word, index, pageOffset = 0, position, dimensions, isRelatedToSelected, isTrailStart, isTrailMilestone }, ref) => {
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
  const { panOffset, setPanOffset } = useContext(WordMapContext);

  const queueUpdate = useAnimationFrame();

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
  const isDueForReview = isWordDueForReview(assoc, userLearningLanguage);

  // Ephemeral footprint: casually clicked words smoothly dissolve back to undiscovered (8s)
  // unless the user adds a highlight color, sticker, or marks them learned.
  const [isFadingFootstep, setIsFadingFootstep] = useState(false);
  const wasSelectedRef = useRef(false);
  const fadeTimerRef = useRef(null);

  const nounGender =
    word.partOfSpeech === 'noun' ? word.translations?.target?.gender || null : null;
  const isLightPillSurface = isSelected || isPermanentlyMarked;
  const genderTextColor =
    !isFadingFootstep || isLightPillSurface
      ? getNounGenderTextColor(nounGender, isLightPillSurface)
      : undefined;

  const clearFadeTimer = useCallback(() => {
    if (fadeTimerRef.current) {
      clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (isSelected || isPermanentlyMarked) {
      clearFadeTimer();
      setIsFadingFootstep(false);
    } else if (wasSelectedRef.current) {
      clearFadeTimer();
      setIsFadingFootstep(true);
      fadeTimerRef.current = setTimeout(() => setIsFadingFootstep(false), 8000);
    }
    wasSelectedRef.current = isSelected;
  }, [isSelected, isPermanentlyMarked, clearFadeTimer]);

  useEffect(() => clearFadeTimer, [clearFadeTimer]);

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
      setShowHighlightPicker(false);
      setActiveContent(false);
      setSelectedWord(null);
      setPinPosition(null);
      resetHoverPinPosition();
      return;
    }

    const wordHasHighlight = Boolean(highlight && highlight !== '#ffffff');
    if (interactionMode === 'explore') {
      setShowHighlightPicker((prev) => prev || !wordHasHighlight);
    } else {
      setShowHighlightPicker(false);
    }

    setPinPosition(computePinAnchor());
    queueUpdate(() => {
      setPanOffset(
        computePanForSelectedWord(position, zoomLevel, panOffset, false)
      );
    });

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
    panOffset,
    queueUpdate,
    computePinAnchor,
    setPanOffset,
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

  const trailGlobalIndex = pageOffset + index + 1;

  return (
    <>
      {isTrailStart && (
        <div
          className="absolute pointer-events-none z-10 -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/50 text-[10px] font-extrabold uppercase tracking-wider text-amber-200 whitespace-nowrap shadow-sm"
          style={{
            top: `calc(50% + ${position.centerY - (dimensions.height || 52) / 2 - 20}px)`,
            left: `calc(50% + ${position.centerX}px)`,
          }}
        >
          <TrailFlagIcon className="w-5 h-5 -mt-3 -ml-0.5 text-amber-300 shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]" />
          <span>{t('trail.trailhead', { number: trailGlobalIndex })}</span>
        </div>
      )}

      {!isTrailStart && isTrailMilestone && (
        <div
          className="absolute pointer-events-none z-10 -translate-y-1/2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-400/20 border border-rose-200/45 text-[10px] font-bold tracking-wide text-rose-100 whitespace-nowrap shadow-sm backdrop-blur-sm"
          style={{
            top: `calc(50% + ${position.centerY}px)`,
            left: `calc(50% + ${position.centerX + (dimensions.width || 140) / 2 + 16}px)`,
          }}
        >
          <TrailFlagIcon className="w-5 h-5 -mt-3 -ml-0.5 text-amber-300 shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]" />
          <span>{t('trail.wordsWandered', { count: trailGlobalIndex })}</span>
        </div>
      )}

      <div
        ref={ref}
        data-flip-id={`word-${word.id}`}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onPointerEnter={handleWordHover}
        onPointerLeave={handleWordHoverEnd}
        className={`word select-none touch-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-5 py-2 whitespace-nowrap font-bold tracking-tight transition-[background-color,border-color,color,box-shadow,transform] duration-300 ${
          isSelected
            ? 'bg-white text-slate-950 ring-4 ring-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.55)] z-20 scale-105'
            : isRelatedToSelected
            ? isPermanentlyMarked
              ? 'bg-white text-slate-900 ring-2 ring-amber-300/90 shadow-[0_0_22px_rgba(251,191,36,0.38)] hover:scale-105 z-[15]'
              : 'bg-[#2b1930]/90 backdrop-blur-md text-amber-100 border-2 border-amber-300/75 shadow-[0_0_22px_rgba(251,191,36,0.32)] hover:scale-105 z-[15]'
            : isPermanentlyMarked
            ? 'bg-white/95 text-slate-900 border-2 border-white shadow-lg shadow-black/30 hover:scale-105 z-10'
            : isFadingFootstep
            ? 'word-footstep-fade backdrop-blur-md border border-dashed hover:border-white hover:scale-105 z-10'
            : 'bg-[#1a1326]/75 backdrop-blur-md text-slate-100 border border-dashed border-rose-200/35 hover:border-white hover:bg-white/15 hover:scale-105'
        }`}
        style={{
          top: `calc(50% + ${position.centerY}px)`,
          left: `calc(50% + ${position.centerX}px)`,
          fontSize: '1.65rem',
          ...(hasCustomHighlight &&
            (isPermanentlyMarked || isSelected) && {
              backgroundColor: highlight,
              borderColor: highlight,
              color: '#0f172a',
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

        {/* Connected word diamond: outer wrapper orbits path only; inner glyph breathes fade/scale */}
        {isRelatedToSelected && (
          <span
            title={t('trail.connectedHint')}
            className="word-related-sparkle text-base text-amber-300 font-extrabold drop-shadow-[0_0_8px_rgba(251,191,36,0.95)]"
          >
            <span className="word-related-sparkle-glyph">✦</span>
          </span>
        )}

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
          className="absolute pointer-events-none z-30 -translate-x-1/2 -translate-y-1/2 leading-none drop-shadow-[0_3px_8px_rgba(0,0,0,0.55)]"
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
          className="absolute pointer-events-none z-30 -translate-x-1/2 -translate-y-1/2 leading-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]"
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
