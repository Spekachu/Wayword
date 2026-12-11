import React from 'react';
import DoodleSvg, { hasDoodleContent } from '../DoodleSvg';
import { localizeStreamGloss } from '../../utils/streamI18n';

export const hasColor = (c) => Boolean(c && c !== '#ffffff' && c !== '#fff');

/** Single word pill inside a drifting or closed-class lane (matching Map pill mnemonic placement) */
const StreamWordPill = React.memo(function StreamWordPill({
  step,
  option,
  assoc,
  showGloss,
  uiLang,
  isSelected,
  onSelectOption,
  fadeDelayMs = 0,
}) {
  const bg = hasColor(assoc?.highlightColor) ? assoc.highlightColor : null;
  const hasD1 = hasDoodleContent(assoc?.doodle);
  const hasD2 = hasDoodleContent(assoc?.doodle2);
  const emoji1 = !hasD1 ? assoc?.emoji : '';
  const emoji2 = !hasD2 ? assoc?.emoji2 : '';
  const hasMain = hasD1 || Boolean(emoji1);
  const hasSub = hasD2 || Boolean(emoji2);
  const rawGloss = option.wordId ? option.gloss : localizeStreamGloss(option.gloss, uiLang);
  const displayGloss =
    rawGloss && rawGloss.trim().toLowerCase() !== (option.text || '').trim().toLowerCase()
      ? rawGloss
      : '';

  return (
    <button
      type="button"
      onClick={() => onSelectOption(step, option)}
      style={{
        ...(bg ? { backgroundColor: bg } : {}),
        animationDelay: `${fadeDelayMs}ms`,
      }}
      className={`stream-fade-in group relative shrink-0 inline-flex items-center justify-center min-w-[5.25rem] text-center ${
        hasMain ? 'ml-2 pl-5 pr-3.5 sm:pl-5 sm:pr-4' : 'px-3.5 sm:px-4'
      } py-2 sm:py-2.5 rounded-full border transition-all duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer select-none ${
        bg
          ? 'text-slate-950 border-white/60 shadow-md shadow-black/25 hover:shadow-lg'
          : isSelected
          ? 'bg-amber-300/20 border-amber-300/70 text-white shadow-md shadow-amber-500/15'
          : 'bg-slate-900/75 hover:bg-slate-800/90 border-white/15 hover:border-amber-300/50 text-white shadow-sm shadow-black/30'
      }`}
    >
      {/* Main mnemonic sticker / doodle — perched on outer left rim (matching Word.js) */}
      {hasMain && (
        <span className="pointer-events-none absolute top-1/2 -left-1 -translate-x-1/2 -translate-y-1/2 z-20 drop-shadow-[0_3px_6px_rgba(0,0,0,0.55)]">
          {hasD1 ? (
            <DoodleSvg doodle={assoc.doodle} className="w-7 h-7" />
          ) : (
            <span className="text-[1.45rem] leading-none block">{emoji1}</span>
          )}
        </span>
      )}

      {/* Secondary mnemonic sticker / doodle — perched top-left (matching Word.js) */}
      {hasSub && (
        <span className="pointer-events-none absolute -top-0.5 left-2.5 -translate-x-1/2 -translate-y-1/2 z-20 drop-shadow-[0_2px_5px_rgba(0,0,0,0.5)]">
          {hasD2 ? (
            <DoodleSvg doodle={assoc.doodle2} className="w-5 h-5" />
          ) : (
            <span className="text-[0.95rem] leading-none block">{emoji2}</span>
          )}
        </span>
      )}

      <span className="flex flex-col leading-tight">
        <span className="text-sm sm:text-[15px] font-bold whitespace-nowrap">
          {option.text}
          {option.sepPrefix && (
            <span
              className={`ml-1 text-[11px] font-bold ${
                bg ? 'text-slate-700' : 'text-emerald-300/90'
              }`}
            >
              …{option.sepPrefix}
            </span>
          )}
          {option.reading && option.reading !== option.text && (
            <span
              className={`ml-1.5 text-[11px] font-medium ${
                bg ? 'text-slate-700' : 'text-amber-200/85'
              }`}
            >
              {option.reading}
            </span>
          )}
        </span>
        {showGloss && displayGloss && (
          <span
            className={`text-[11px] font-medium whitespace-nowrap ${
              bg ? 'text-slate-700/90' : 'text-slate-300/80'
            }`}
          >
            {displayGloss}
          </span>
        )}
      </span>
    </button>
  );
});

export default StreamWordPill;
