import React from 'react';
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
const HighlightPicker = ({ show, selectedHighlight, onSelect, animKey = 'open' }) => (
  <div
    className={`absolute bottom-[calc(100%-16px)] left-5 right-5 h-[72px] pt-2 overflow-hidden z-0 ${
      show ? 'pointer-events-auto' : 'pointer-events-none'
    }`}
  >
    <div
      className={`flex h-full items-end gap-1.5 transition-transform duration-200 ease-out will-change-transform ${
        show ? 'translate-y-0' : 'translate-y-full'
      }`}
    >
      {HIGHLIGHT_SWATCHES.map((swatch, idx) => {
        const active = selectedHighlight === swatch.color;
        const isClear = swatch.color === '#ffffff';
        return (
          <button
            key={show ? `${swatch.color}-${animKey}` : swatch.color}
            type="button"
            title={swatch.label}
            aria-label={swatch.label}
            onClick={() => onSelect(swatch.color)}
            className={`flex-1 rounded-t-full transition-[height] duration-150 cursor-pointer flex items-start justify-center pt-3 ${
              show ? 'ww-swatch-wave' : ''
            } ${active ? 'h-[60px]' : 'h-[46px] hover:h-[53px]'}`}
            style={{
              backgroundColor: swatch.color,
              animationDelay: show ? `${idx * 28}ms` : undefined,
            }}
          >
            {isClear && <FaXmark className="text-[10px] text-slate-500" />}
          </button>
        );
      })}
    </div>
  </div>
);

export default HighlightPicker;
