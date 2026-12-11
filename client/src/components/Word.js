import { forwardRef, memo, useId, useRef } from 'react';
import { FaCheck } from 'react-icons/fa6';
import { isWordDueForReview } from '../utils/srs';
import { getNounGenderTextColor } from '../utils/nounGender';
import DoodleSvg, { hasDoodleContent } from './DoodleSvg';

export const TrailFlagIcon = ({ className = 'w-5 h-5 shrink-0', flutter = false }) => {
  const uid = useId();
  const pennantId = `ww-pennant-${uid}`;
  const poleId = `ww-pole-${uid}`;
  return (
    <svg
      viewBox="0 0 36 38"
      fill="none"
      aria-hidden="true"
      className={`overflow-visible ${className}`}
    >
      <defs>
        <linearGradient id={pennantId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#b94462" />
          <stop offset="100%" stopColor="#6f2238" />
        </linearGradient>
        <linearGradient id={poleId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>

      <g className={flutter ? 'ww-flag-flutter' : undefined}>
        <path
          d="M9 5.5 C15 4.2, 23 7.2, 32 5.8 L26.5 12.2 L32 18.6 C23 19.6, 15 16.8, 9 18.2 Z"
          fill={`url(#${pennantId})`}
          stroke="#fcd34d"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path
          d="M9.6 9.8 C15 8.8, 21.5 11.2, 27.6 10.6 L25 12.3 L27.6 14 C21.5 14.5, 15 12.4, 9.6 13.4 Z"
          fill="#fcd34d"
          opacity="0.95"
        />
      </g>

      <rect x="6.8" y="5" width="2.8" height="31" rx="1.4" fill={`url(#${poleId})`} />
      <circle cx="8.2" cy="4.2" r="2.3" fill="#fef08a" stroke="#b45309" strokeWidth="0.8" />
    </svg>
  );
};

const DEFAULT_POSITION = { centerX: 0, centerY: 0 };
const DEFAULT_DIMENSIONS = { width: 150, height: 52 };

/**
 * Pure, memoized word pill on the constellation map.
 * Subscribes to zero React contexts so panning, zooming, dragging, and hovering
 * never re-render all 120 word pills at 60fps.
 */
const Word = memo(
  forwardRef(
    (
      {
        word,
        index,
        position = DEFAULT_POSITION,
        dimensions = DEFAULT_DIMENSIONS,
        assoc,
        isSelected,
        userLearningLanguage,
        dueLabel,
        masteredLabel,
        onTapWord,
        onHoverWord,
        onHoverEndWord,
      },
      ref
    ) => {
      const pointerStartRef = useRef({ time: 0, x: 0, y: 0 });

      const sticker = assoc?.emoji || '';
      const sticker2 = assoc?.emoji2 || '';
      const note = assoc?.note || '';
      const doodle = hasDoodleContent(assoc?.doodle) ? assoc.doodle : null;
      const doodle2 = hasDoodleContent(assoc?.doodle2) ? assoc.doodle2 : null;
      const highlight = assoc?.highlightColor || '#ffffff';
      const discoveredThisLanguage =
        assoc?.languageCodes?.includes(userLearningLanguage) || false;
      const isMastered =
        assoc?.masteredLanguages?.includes(userLearningLanguage) || false;
      const hasCustomHighlight = Boolean(highlight && highlight !== '#ffffff');
      const isPermanentlyMarked = Boolean(
        sticker || sticker2 || doodle || doodle2 || hasCustomHighlight || note || isMastered
      );
      const isExploredMarked = isPermanentlyMarked && discoveredThisLanguage;
      const isCarriedOver = isPermanentlyMarked && !discoveredThisLanguage;
      const isDueForReview = isWordDueForReview(assoc, userLearningLanguage);

      const nounGender =
        word.partOfSpeech === 'noun' ? word.translations?.target?.gender || null : null;
      const isLightPillSurface = isSelected || isExploredMarked;
      const genderTextColor = getNounGenderTextColor(nounGender, isLightPillSurface);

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
          if (elapsed < 450 && moved < 14) {
            onTapWord(index);
          }
        }
        if (e.pointerType !== 'mouse') {
          onHoverEndWord();
        }
        pointerStartRef.current = { time: 0, x: 0, y: 0 };
      };

      const handlePointerCancel = () => {
        pointerStartRef.current = { time: 0, x: 0, y: 0 };
        onHoverEndWord();
      };

      const handleWordHover = (e) => {
        if (e.pointerType === 'touch') return;
        onHoverWord(index);
      };

      const handleWordHoverEnd = (e) => {
        if (e.pointerType === 'touch') return;
        onHoverEndWord();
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
            className={`word select-none touch-none cursor-pointer absolute -translate-x-1/2 -translate-y-1/2 rounded-full min-w-[6.25rem] text-center ${
              doodle || sticker ? 'pl-7 pr-6' : 'px-6'
            } py-2 whitespace-nowrap font-bold tracking-tight transition-[background-color,border-color,color,box-shadow,transform] duration-300 ${
              isSelected
                ? 'bg-white text-slate-950 ring-4 ring-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.55)] z-20 scale-105'
                : isExploredMarked
                ? 'bg-white/95 text-slate-900 border-2 border-white shadow-lg shadow-black/30 hover:scale-105 z-10'
                : isCarriedOver
                ? 'bg-[rgb(var(--ww-pill-bg)/0.88)] text-slate-100 border-2 border-dashed border-[rgb(var(--ww-border)/0.6)] hover:border-white hover:bg-white/15 hover:scale-105'
                : 'bg-[rgb(var(--ww-pill-bg)/0.88)] text-slate-100 border border-dashed border-[rgb(var(--ww-border)/0.4)] hover:border-white hover:bg-white/15 hover:scale-105'
            }`}
            style={{
              top: `calc(50% + ${position.centerY}px)`,
              left: `calc(50% + ${position.centerX}px)`,
              fontSize: '1.65rem',
              contain: 'layout style',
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
            }}
          >
            <span
              className="relative z-10"
              style={genderTextColor ? { color: genderTextColor } : undefined}
            >
              {word.translations.target?.translation}
            </span>

            {isDueForReview ? (
              <span
                title={dueLabel}
                className="absolute -top-0.5 -right-1.5 z-20 text-[17px] leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)] pointer-events-none select-none"
              >
                ⏰
              </span>
            ) : (
              isMastered && (
                <span
                  title={masteredLabel}
                  className="absolute -top-1.5 -right-1.5 z-20 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md border border-white"
                >
                  <FaCheck className="text-[10px]" />
                </span>
              )
            )}

            {note && (
              <span
                title={note}
                className="absolute -bottom-1.5 -right-1 z-20 w-5 h-5 rounded-full bg-slate-900/90 text-[10px] leading-none flex items-center justify-center shadow-md border border-amber-300/55"
              >
                💭
              </span>
            )}
          </div>

          {doodle ? (
            <div
              className={`absolute pointer-events-none z-30 -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_4px_10px_rgba(0,0,0,0.6)] transition-opacity duration-300 ${
                isCarriedOver && !isSelected ? 'opacity-75' : 'opacity-100'
              }`}
              style={{
                top: `calc(50% + ${position.centerY}px)`,
                left: `calc(50% + ${position.centerX - (dimensions.width || 140) / 2 - 6}px)`,
              }}
            >
              <DoodleSvg doodle={doodle} className="w-11 h-11" />
            </div>
          ) : (
            sticker && (
              <div
                className={`absolute pointer-events-none z-30 -translate-x-1/2 -translate-y-1/2 leading-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.6)] transition-opacity duration-300 ${
                  isCarriedOver && !isSelected ? 'opacity-75' : 'opacity-100'
                }`}
                style={{
                  top: `calc(50% + ${position.centerY}px)`,
                  left: `calc(50% + ${position.centerX - (dimensions.width || 140) / 2 - 5}px)`,
                  fontSize: '2.55rem',
                }}
              >
                {sticker}
              </div>
            )
          )}

          {doodle2 ? (
            <div
              className={`absolute pointer-events-none z-30 -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_3px_7px_rgba(0,0,0,0.5)] transition-opacity duration-300 ${
                isCarriedOver && !isSelected ? 'opacity-75' : 'opacity-100'
              }`}
              style={{
                top: `calc(50% + ${position.centerY - (dimensions.height || 52) / 2 - 2}px)`,
                left: `calc(50% + ${position.centerX - (dimensions.width || 140) / 2 + 12}px)`,
              }}
            >
              <DoodleSvg doodle={doodle2} className="w-7 h-7" />
            </div>
          ) : (
            sticker2 && (
              <div
                className={`absolute pointer-events-none z-30 -translate-x-1/2 -translate-y-1/2 leading-none drop-shadow-[0_3px_7px_rgba(0,0,0,0.5)] transition-opacity duration-300 ${
                  isCarriedOver && !isSelected ? 'opacity-75' : 'opacity-100'
                }`}
                style={{
                  top: `calc(50% + ${position.centerY - (dimensions.height || 52) / 2 - 2}px)`,
                  left: `calc(50% + ${position.centerX - (dimensions.width || 140) / 2 + 12}px)`,
                  fontSize: '1.65rem',
                }}
              >
                {sticker2}
              </div>
            )
          )}
        </>
      );
    }
  )
);

export default Word;
