import { forwardRef, useContext, useEffect, useRef, useCallback, useState } from 'react';
import { AppContext } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { WordMapContext } from '../contexts/WordMapContext';
import { useAnimationFrame } from '../hooks/useAnimationFrame';
import { FaCheck } from 'react-icons/fa6';
import { isWordDueForReview } from '../utils/srs';

const Word = forwardRef(({ word, index, position, dimensions, isRelatedToSelected, isTrailStart }, ref) => {
  const { userWordAssociations, updateUserWordAssociation } = useAuth();
  const {
    selectedWord,
    setSelectedWord,
    activeContent,
    setActiveContent,
    selectedSticker,
    setSelectedSticker,
    isDragging,
    setShowEmojiPicker,
    selectedHighlight,
    setSelectedHighlight,
    setShowHighlightPicker,
    userLearningLanguage,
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
  const highlight = assoc?.highlightColor || '#ffffff';
  const discoveredThisLanguage =
    assoc?.languageCodes?.includes(userLearningLanguage) || false;
  const isMastered =
    assoc?.masteredLanguages?.includes(userLearningLanguage) || false;
  const isSelected = selectedWord?.id === word.id && activeContent;
  const hasCustomHighlight = Boolean(highlight && highlight !== '#ffffff');
  const isPermanentlyMarked = Boolean(sticker || hasCustomHighlight || isMastered);
  const isDueForReview = isWordDueForReview(assoc, userLearningLanguage);

  // Ephemeral footprint: casually clicked words fade back to undiscovered (~9s)
  // unless the user adds a highlight color, sticker, or marks them learned.
  const [fadeStage, setFadeStage] = useState(0); // 2 = bright footprint, 1 = soft echo, 0 = undiscovered
  const wasSelectedRef = useRef(false);
  const fadeTimersRef = useRef([]);

  const clearFadeTimers = useCallback(() => {
    fadeTimersRef.current.forEach((id) => clearTimeout(id));
    fadeTimersRef.current = [];
  }, []);

  useEffect(() => {
    if (isSelected || isPermanentlyMarked) {
      clearFadeTimers();
      setFadeStage(0);
    } else if (wasSelectedRef.current) {
      clearFadeTimers();
      setFadeStage(2);
      const t1 = setTimeout(() => setFadeStage(1), 4500);
      const t2 = setTimeout(() => setFadeStage(0), 9000);
      fadeTimersRef.current = [t1, t2];
    }
    wasSelectedRef.current = isSelected;
    return () => {};
  }, [isSelected, isPermanentlyMarked, clearFadeTimers]);

  useEffect(() => clearFadeTimers, [clearFadeTimers]);

  const hasLiteral = !!(
    word.translations.target?.literal_translation ||
    word.translations.source?.literal_translation
  );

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
    setShowHighlightPicker(false);

    if (selectedWord?.id === word.id && activeContent) {
      setActiveContent(false);
      setSelectedWord(null);
      setPinPosition(null);
      resetHoverPinPosition();
      return;
    }

    queueUpdate(() => {
      const targetX = Number(-position.centerX * zoomLevel);
      const targetY = Number(-position.centerY * zoomLevel);
      if (window.innerWidth <= 768) {
        setPanOffset({ x: targetX, y: targetY - 78 });
      } else {
        const maxDriftX = window.innerWidth * 0.24;
        const maxDriftY = window.innerHeight * 0.2;
        let nextX = panOffset.x;
        let nextY = panOffset.y;
        if (Math.abs(panOffset.x - targetX) > maxDriftX) {
          nextX = targetX;
        }
        if (Math.abs(panOffset.y - targetY) > maxDriftY) {
          nextY = targetY;
        }
        setPanOffset({ x: nextX, y: nextY });
      }
      setPinPosition(computePinAnchor());
    });

    setSelectedSticker(sticker);
    setSelectedHighlight(highlight);
    if (!discoveredThisLanguage) {
      updateUserWordAssociation(word.id, sticker, highlight, userLearningLanguage);
    }
    setSelectedWord(word);
    setActiveContent(true);
  }, [
    selectedWord,
    word,
    activeContent,
    sticker,
    highlight,
    discoveredThisLanguage,
    userLearningLanguage,
    zoomLevel,
    position,
    panOffset,
    queueUpdate,
    computePinAnchor,
    setPanOffset,
    setPinPosition,
    resetHoverPinPosition,
    setSelectedSticker,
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
      if (selectedSticker !== sticker || selectedHighlight !== highlight) {
        updateUserWordAssociation(
          word.id,
          selectedSticker,
          selectedHighlight,
          userLearningLanguage
        );
      }
    }
  }, [
    selectedWord,
    activeContent,
    selectedSticker,
    selectedHighlight,
    sticker,
    highlight,
    word.id,
    userLearningLanguage,
    updateUserWordAssociation,
  ]);

  const pointerStartRef = useRef({ time: 0, x: 0, y: 0 });

  const handlePointerDown = (e) => {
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
      if (elapsed < 320 && moved < 12 && !isDragging) {
        handleWordClick();
      }
    }
    pointerStartRef.current = { time: 0, x: 0, y: 0 };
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

  const isVisuallyLit = isSelected || isPermanentlyMarked || fadeStage === 2;

  return (
    <>
      {isTrailStart && (
        <div
          className="absolute pointer-events-none z-10 -translate-x-1/2 -translate-y-1/2 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/45 text-[10px] font-extrabold uppercase tracking-wider text-amber-200 whitespace-nowrap"
          style={{
            top: `calc(50% + ${position.centerY - (dimensions.height || 52) / 2 - 18}px)`,
            left: `calc(50% + ${position.centerX}px)`,
          }}
        >
          ✦ Trailhead #{index + 1}
        </div>
      )}

      <div
        ref={ref}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerEnter={handleWordHover}
        onPointerLeave={handleWordHoverEnd}
        className={`word select-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-5 py-2 whitespace-nowrap font-bold tracking-tight transition-all ${
          fadeStage > 0 ? 'duration-1000' : 'duration-500'
        } ${
          isSelected
            ? 'bg-white text-slate-950 ring-4 ring-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.55)] z-20 scale-105'
            : isRelatedToSelected
            ? isPermanentlyMarked || fadeStage === 2
              ? 'bg-white text-slate-900 ring-2 ring-amber-300/90 shadow-[0_0_22px_rgba(251,191,36,0.38)] hover:scale-105 z-[15]'
              : 'bg-[#2b1930]/90 backdrop-blur-md text-amber-100 border-2 border-amber-300/75 shadow-[0_0_22px_rgba(251,191,36,0.32)] hover:scale-105 z-[15]'
            : isPermanentlyMarked
            ? 'bg-white/95 text-slate-900 border-2 border-white shadow-lg shadow-black/30 hover:scale-105 z-10'
            : fadeStage === 2
            ? 'bg-white/85 text-slate-900 border-2 border-white/80 shadow-md shadow-black/25 hover:scale-105 z-10'
            : fadeStage === 1
            ? 'bg-white/25 backdrop-blur-md text-white border border-white/45 hover:border-white hover:scale-105 z-10'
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
        <span className="inline-flex items-center gap-2">
          <span>{word.translations.target?.translation}</span>
          {isRelatedToSelected && (
            <span
              title="Connected word — click to wander next!"
              className="text-xs text-amber-400 font-extrabold"
            >
              ✦
            </span>
          )}
          {hasLiteral && !isVisuallyLit && !isRelatedToSelected && (
            <span
              title="Includes literal compound breakdown"
              className="w-2 h-2 rounded-full bg-amber-300/80 inline-block"
            />
          )}
        </span>

        {isDueForReview && !isSelected && (
          <span
            aria-hidden="true"
            className="absolute -inset-1.5 rounded-full ring-2 ring-amber-300/80 shadow-[0_0_20px_rgba(251,191,36,0.55)] animate-pulse pointer-events-none"
          />
        )}

        {isDueForReview ? (
          <span
            title="Due for review"
            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-md border border-white text-[10px] leading-none"
          >
            ⏰
          </span>
        ) : (
          isMastered && (
            <span
              title="Mastered"
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md border border-white"
            >
              <FaCheck className="text-[10px]" />
            </span>
          )
        )}
      </div>

      {sticker && (
        <div
          className="absolute pointer-events-none z-30 -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]"
          style={{
            top: `calc(50% + ${position.centerY - (dimensions.height || 52) / 2 + 4}px)`,
            left: `calc(50% + ${position.centerX - (dimensions.width || 140) / 2 + 8}px)`,
            fontSize: '1.65rem',
          }}
        >
          {sticker}
        </div>
      )}
    </>
  );
});

export default Word;
