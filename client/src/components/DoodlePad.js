import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { FaRotateLeft, FaTrashCan, FaCheck, FaXmark } from 'react-icons/fa6';
import DoodleSvg, { pointsToSmoothSvgPath, getDoodleStrokes, hasDoodleContent } from './DoodleSvg';

const HUE_STOPS = [0, 28, 52, 95, 145, 185, 215, 255, 290, 330];
const SAT_STOPS = [0, 12, 25, 38, 50, 62, 74, 84, 92, 100];
const LIGHT_STOPS = [8, 18, 28, 38, 48, 58, 68, 78, 88, 97];

const STROKE_WIDTHS = [
  { value: 4, dot: 'w-1.5 h-1.5', key: 'doodle.thin', label: 'Thin' },
  { value: 7, dot: 'w-2.5 h-2.5', key: 'doodle.medium', label: 'Medium' },
  { value: 11, dot: 'w-3.5 h-3.5', key: 'doodle.bold', label: 'Bold' },
];

const toHsl = ({ h, s, l }) => `hsl(${h}, ${s}%, ${l}%)`;

/**
 * Compact rounded-corner SVG doodle pad with slot selector (Main / 2nd),
 * per-stroke color, width, and opaque fill via 10-stop H/S/B swatch bars.
 */
const DoodlePad = ({
  activeSlot = 1,
  onSelectSlot,
  onClearSlot,
  doodle,
  doodle2,
  selectedSticker,
  selectedSticker2,
  onSave,
  onCancel,
}) => {
  const { t } = useTranslation();
  const slotDoodle = activeSlot === 2 ? doodle2 : doodle;
  const hasDoodle1 = hasDoodleContent(doodle);
  const hasDoodle2 = hasDoodleContent(doodle2);

  const [strokes, setStrokes] = useState(() => getDoodleStrokes(slotDoodle));
  const [strokeHsl, setStrokeHsl] = useState({ h: 52, s: 92, l: 78 });
  const [fillHsl, setFillHsl] = useState({ h: 52, s: 92, l: 78 });
  const [fillEnabled, setFillEnabled] = useState(false);
  const [colorTarget, setColorTarget] = useState('stroke'); // 'stroke' | 'fill'
  const [strokeWidth, setStrokeWidth] = useState(7);
  const [livePath, setLivePath] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  const svgRef = useRef(null);
  const drawingRef = useRef(false);
  const pointsRef = useRef([]);
  const savedTimerRef = useRef(null);

  useEffect(() => {
    setStrokes(getDoodleStrokes(slotDoodle));
    setLivePath('');
    setJustSaved(false);
  }, [activeSlot, slotDoodle]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  const activeStrokeColor = toHsl(strokeHsl);
  const activeFillColor = fillEnabled ? toHsl(fillHsl) : 'none';
  const activeHsl = colorTarget === 'fill' ? fillHsl : strokeHsl;

  const updateActiveHsl = (patch) => {
    if (colorTarget === 'fill') {
      setFillEnabled(true);
      setFillHsl((prev) => ({ ...prev, ...patch }));
    } else {
      setStrokeHsl((prev) => ({ ...prev, ...patch }));
    }
  };

  const toSvgPoint = (e) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return [50, 50];
    const x = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(2, Math.min(98, ((e.clientY - rect.top) / rect.height) * 100));
    return [x, y];
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    e.stopPropagation();
    svgRef.current?.setPointerCapture?.(e.pointerId);
    drawingRef.current = true;
    setJustSaved(false);
    const pt = toSvgPoint(e);
    pointsRef.current = [pt];
    setLivePath(pointsToSmoothSvgPath(pointsRef.current));
  };

  const handlePointerMove = (e) => {
    if (!drawingRef.current) return;
    e.preventDefault();
    const pt = toSvgPoint(e);
    pointsRef.current.push(pt);
    setLivePath(pointsToSmoothSvgPath(pointsRef.current));
  };

  const finishStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const d = pointsToSmoothSvgPath(pointsRef.current);
    pointsRef.current = [];
    setLivePath('');
    if (d) {
      setStrokes((prev) => [
        ...prev.slice(-19),
        { d, c: activeStrokeColor, w: strokeWidth, f: activeFillColor },
      ]);
    }
  };

  const handleSave = () => {
    if (!strokes.length) {
      onSave(null, activeSlot);
    } else {
      onSave({ strokes }, activeSlot);
      setJustSaved(true);
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      savedTimerRef.current = setTimeout(() => setJustSaved(false), 1200);
    }
  };

  const handleClearSlot = (e, slot) => {
    e.stopPropagation();
    onClearSlot?.(slot);
    if (slot === activeSlot) {
      setStrokes([]);
      setLivePath('');
    }
  };

  return (
    <div className="p-3 space-y-2.5 select-none">
      {/* Slot target selector right above the drawing canvas (Main | 2nd) */}
      <div className="flex items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={() => onSelectSlot?.(1, { focusNative: false })}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-colors ${
            activeSlot === 1
              ? 'bg-amber-400/20 border-amber-300/70 ring-1 ring-amber-300/35 text-amber-100'
              : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
          }`}
        >
          {hasDoodle1 ? (
            <DoodleSvg doodle={doodle} className="w-4 h-4" />
          ) : selectedSticker ? (
            <span className="text-sm leading-none">{selectedSticker}</span>
          ) : null}
          <span>{t('card.mainSticker')}</span>
          {(selectedSticker || hasDoodle1) && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => handleClearSlot(e, 1)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleClearSlot(e, 1);
              }}
              className="ml-0.5 p-0.5 rounded-full hover:bg-rose-500/40 text-slate-300 hover:text-white"
              aria-label="Clear main sticker"
            >
              <FaXmark className="text-[9px]" />
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onSelectSlot?.(2, { focusNative: false })}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-colors ${
            activeSlot === 2
              ? 'bg-amber-400/20 border-amber-300/70 ring-1 ring-amber-300/35 text-amber-100'
              : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
          }`}
        >
          {hasDoodle2 ? (
            <DoodleSvg doodle={doodle2} className="w-4 h-4" />
          ) : selectedSticker2 ? (
            <span className="text-sm leading-none">{selectedSticker2}</span>
          ) : null}
          <span>{t('card.secondSticker')}</span>
          {(selectedSticker2 || hasDoodle2) && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => handleClearSlot(e, 2)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleClearSlot(e, 2);
              }}
              className="ml-0.5 p-0.5 rounded-full hover:bg-rose-500/40 text-slate-300 hover:text-white"
              aria-label="Clear secondary sticker"
            >
              <FaXmark className="text-[9px]" />
            </span>
          )}
        </button>
      </div>

      {/* Rounded-corner SVG drawing canvas */}
      <div className="flex justify-center">
        <div
          className="relative w-44 h-44 rounded-2xl overflow-hidden border border-white/20 shadow-inner"
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.1) 1px, transparent 1px)',
            backgroundSize: '14px 14px',
          }}
        >
          <svg
            ref={svgRef}
            viewBox="0 0 100 100"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            className="w-full h-full touch-none cursor-crosshair"
          >
            {strokes.map((s, i) => (
              <path
                key={i}
                d={s.d}
                fill={s.f && s.f !== 'none' ? s.f : 'none'}
                stroke={s.c || '#fde68a'}
                strokeWidth={s.w || 7}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
            {livePath && (
              <path
                d={livePath}
                fill={activeFillColor}
                stroke={activeStrokeColor}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>
          {strokes.length === 0 && !livePath && (
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] font-medium text-slate-400/75">
              {t('doodle.drawHere')}
            </span>
          )}
        </div>
      </div>

      {/* Stroke / Fill target switcher + Stroke Width */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 bg-white/5 border border-white/10 rounded-xl p-0.5 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setColorTarget('stroke')}
            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg transition-colors ${
              colorTarget === 'stroke'
                ? 'bg-white/15 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span
              className="w-3 h-3 rounded-full border border-white/40 shrink-0"
              style={{ backgroundColor: activeStrokeColor }}
            />
            <span>{t('doodle.stroke')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!fillEnabled) {
                setFillHsl({ ...strokeHsl });
                setFillEnabled(true);
              }
              setColorTarget('fill');
            }}
            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg transition-colors ${
              colorTarget === 'fill'
                ? 'bg-white/15 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span
              className="w-3 h-3 rounded-full border border-white/40 shrink-0"
              style={
                fillEnabled
                  ? { backgroundColor: toHsl(fillHsl) }
                  : {
                      background:
                        'linear-gradient(135deg, transparent 43%, #f87171 43%, #f87171 57%, transparent 57%)',
                    }
              }
            />
            <span>{t('doodle.fill')}</span>
          </button>

          {fillEnabled && (
            <button
              type="button"
              onClick={() => setFillEnabled(false)}
              title={t('doodle.turnOffFill')}
              className="px-1.5 py-1 rounded-lg text-[10px] text-rose-300 hover:bg-rose-500/20 transition-colors"
            >
              {t('doodle.off')}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-xl p-0.5 shrink-0">
          {STROKE_WIDTHS.map((sw) => (
            <button
              key={sw.value}
              type="button"
              title={t(sw.key, sw.label)}
              onClick={() => setStrokeWidth(sw.value)}
              className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${
                strokeWidth === sw.value
                  ? 'bg-amber-400/25 text-amber-200'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <span className={`${sw.dot} rounded-full bg-current`} />
            </button>
          ))}
        </div>
      </div>

      {/* 10-Stop Hue / Saturation / Brightness Swatch Bars */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5">
          <span className="w-3 text-[10px] font-bold text-slate-400 text-center">H</span>
          <div className="grid grid-cols-10 gap-1 flex-1">
            {HUE_STOPS.map((h) => {
              const selected = activeHsl.h === h && (colorTarget === 'stroke' || fillEnabled);
              return (
                <button
                  key={h}
                  type="button"
                  onClick={() =>
                    updateActiveHsl({ h, ...(activeHsl.s === 0 ? { s: 84 } : {}) })
                  }
                  aria-label={`Hue ${h}`}
                  className={`h-4 rounded-md border transition-transform ${
                    selected
                      ? 'border-white scale-110 ring-1 ring-amber-300 z-10'
                      : 'border-white/15 hover:scale-105'
                  }`}
                  style={{ backgroundColor: `hsl(${h}, 85%, 60%)` }}
                />
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="w-3 text-[10px] font-bold text-slate-400 text-center">S</span>
          <div className="grid grid-cols-10 gap-1 flex-1">
            {SAT_STOPS.map((s) => {
              const selected = activeHsl.s === s && (colorTarget === 'stroke' || fillEnabled);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => updateActiveHsl({ s })}
                  aria-label={`Saturation ${s}%`}
                  className={`h-4 rounded-md border transition-transform ${
                    selected
                      ? 'border-white scale-110 ring-1 ring-amber-300 z-10'
                      : 'border-white/15 hover:scale-105'
                  }`}
                  style={{ backgroundColor: `hsl(${activeHsl.h}, ${s}%, ${activeHsl.l}%)` }}
                />
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="w-3 text-[10px] font-bold text-slate-400 text-center">B</span>
          <div className="grid grid-cols-10 gap-1 flex-1">
            {LIGHT_STOPS.map((l) => {
              const selected = activeHsl.l === l && (colorTarget === 'stroke' || fillEnabled);
              return (
                <button
                  key={l}
                  type="button"
                  onClick={() => updateActiveHsl({ l })}
                  aria-label={`Brightness ${l}%`}
                  className={`h-4 rounded-md border transition-transform ${
                    selected
                      ? 'border-white scale-110 ring-1 ring-amber-300 z-10'
                      : 'border-white/15 hover:scale-105'
                  }`}
                  style={{ backgroundColor: `hsl(${activeHsl.h}, ${activeHsl.s}%, ${l}%)` }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Undo / Clear / Save */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!strokes.length}
            onClick={() => setStrokes((prev) => prev.slice(0, -1))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-40 text-[11px] font-semibold text-slate-200 transition-colors"
          >
            <FaRotateLeft className="text-[10px]" />
            <span>{t('doodle.undo')}</span>
          </button>
          <button
            type="button"
            disabled={!strokes.length}
            onClick={() => setStrokes([])}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-rose-500/25 disabled:opacity-40 text-[11px] font-semibold text-slate-200 hover:text-rose-200 transition-colors"
          >
            <FaTrashCan className="text-[10px]" />
            <span>{t('doodle.clear')}</span>
          </button>
        </div>

        <button
          type="button"
          disabled={!strokes.length && !hasDoodleContent(slotDoodle)}
          onClick={handleSave}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-extrabold shadow transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
            justSaved
              ? 'bg-emerald-400 text-slate-950'
              : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
          }`}
        >
          <FaCheck className="text-[10px]" />
          <span>{justSaved ? t('doodle.saved') : t('doodle.save')}</span>
        </button>
      </div>
    </div>
  );
};

export default DoodlePad;
