import React, { useRef, useEffect } from 'react';
import { FaXmark } from 'react-icons/fa6';

export const HIGHLIGHT_SWATCHES = [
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

/**
 * Rising highlighter marker palette tucked behind the top edge of the detail card.
 */
const HighlightPicker = ({ show, selectedHighlight, onSelect, animKey = 'open' }) => {
  const wasOpenRef = useRef(false);
  const animMode = show ? (wasOpenRef.current ? 'nudge' : 'open') : 'closed';

  useEffect(() => {
    wasOpenRef.current = show;
  }, [show, animKey]);

  return (
    <div
      className={`absolute bottom-[calc(100%-16px)] left-5 right-5 h-[72px] pt-2 overflow-hidden z-0 ${
        show ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      <div
        className={`flex h-full items-end gap-1.5 will-change-transform transition-transform ${
          show
            ? 'translate-y-0 duration-200 ease-out'
            : 'translate-y-full duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
        }`}
      >
        {HIGHLIGHT_SWATCHES.map((swatch, idx) => {
          const active = selectedHighlight === swatch.color;
          const isClear = swatch.color === '#ffffff';
          const animClass =
            animMode === 'open'
              ? 'ww-swatch-wave'
              : animMode === 'nudge'
              ? 'ww-swatch-nudge'
              : '';
          const staggerMs = animMode === 'nudge' ? idx * 22 : idx * 28;
          return (
            <button
              key={show ? `${swatch.color}-${animKey}` : swatch.color}
              type="button"
              title={swatch.label}
              aria-label={swatch.label}
              onClick={() => onSelect(swatch.color)}
              className={`flex-1 rounded-t-full transition-[height] duration-150 cursor-pointer flex items-start justify-center pt-3 ${animClass} ${
                active ? 'h-[60px]' : 'h-[46px] hover:h-[53px]'
              }`}
              style={{
                backgroundColor: swatch.color,
                animationDelay: show ? `${staggerMs}ms` : undefined,
              }}
            >
              {isClear && <FaXmark className="text-[10px] text-slate-500" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default HighlightPicker;
