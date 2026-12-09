import React, { useState, useRef, useEffect } from 'react';
import { FaRotateLeft, FaTrashCan, FaCheck } from 'react-icons/fa6';
import { pointsToSmoothSvgPath } from './DoodleSvg';

const STROKE_COLORS = [
  '#ffffff',
  '#fde68a',
  '#fda4af',
  '#86efac',
  '#7dd3fc',
  '#d8b4fe',
  '#fdba74',
  '#0f172a',
];

const STROKE_WIDTHS = [
  { value: 4, dot: 'w-1.5 h-1.5', label: 'Thin' },
  { value: 7, dot: 'w-2.5 h-2.5', label: 'Medium' },
  { value: 11, dot: 'w-3.5 h-3.5', label: 'Bold' },
];

const FILL_COLORS = [
  { value: 'none', label: 'No fill' },
  { value: 'rgba(253,230,138,0.45)', swatch: '#fde68a', label: 'Gold fill' },
  { value: 'rgba(253,164,175,0.45)', swatch: '#fda4af', label: 'Coral fill' },
  { value: 'rgba(134,239,172,0.45)', swatch: '#86efac', label: 'Mint fill' },
  { value: 'rgba(125,211,252,0.45)', swatch: '#7dd3fc', label: 'Sky fill' },
  { value: 'rgba(216,180,254,0.45)', swatch: '#d8b4fe', label: 'Lavender fill' },
];

const BG_COLORS = [
  { value: 'none', label: 'Transparent' },
  { value: '#1e183a', label: 'Midnight' },
  { value: '#4c1d32', label: 'Burgundy' },
  { value: '#fef9c3', label: 'Cream' },
  { value: '#dcfce7', label: 'Mint' },
  { value: '#e0f2fe', label: 'Sky' },
];

/**
 * Compact rounded-corner SVG doodle pad for drawing quick visual mnemonics.
 */
const DoodlePad = ({ initialDoodle, onSave, onCancel }) => {
  const [paths, setPaths] = useState(() => initialDoodle?.paths || []);
  const [stroke, setStroke] = useState(() => initialDoodle?.stroke || '#fde68a');
  const [strokeWidth, setStrokeWidth] = useState(() => initialDoodle?.strokeWidth || 7);
  const [fill, setFill] = useState(() => initialDoodle?.fill || 'none');
  const [bg, setBg] = useState(() => initialDoodle?.bg || 'none');
  const [livePath, setLivePath] = useState('');

  const svgRef = useRef(null);
  const drawingRef = useRef(false);
  const pointsRef = useRef([]);

  useEffect(() => {
    setPaths(initialDoodle?.paths || []);
    setStroke(initialDoodle?.stroke || '#fde68a');
    setStrokeWidth(initialDoodle?.strokeWidth || 7);
    setFill(initialDoodle?.fill || 'none');
    setBg(initialDoodle?.bg || 'none');
    setLivePath('');
  }, [initialDoodle]);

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
      setPaths((prev) => [...prev.slice(-14), d]);
    }
  };

  const handleSave = () => {
    if (!paths.length) {
      onSave(null);
    } else {
      onSave({ paths, stroke, strokeWidth, fill, bg });
    }
    onCancel?.();
  };

  const hasBg = bg && bg !== 'none';

  return (
    <div className="p-3 space-y-2.5 select-none">
      {/* Rounded-corner SVG drawing canvas */}
      <div className="flex justify-center">
        <div
          className="relative w-44 h-44 rounded-2xl overflow-hidden border border-white/20 shadow-inner"
          style={
            hasBg
              ? { backgroundColor: bg }
              : {
                  backgroundColor: 'rgba(15, 23, 42, 0.55)',
                  backgroundImage:
                    'radial-gradient(rgba(255,255,255,0.1) 1px, transparent 1px)',
                  backgroundSize: '14px 14px',
                }
          }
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
            {paths.map((d, i) => (
              <path
                key={i}
                d={d}
                fill={fill}
                stroke={stroke}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
            {livePath && (
              <path
                d={livePath}
                fill={fill}
                stroke={stroke}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>
          {paths.length === 0 && !livePath && (
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] font-medium text-slate-400/75">
              Draw here…
            </span>
          )}
        </div>
      </div>

      {/* Stroke Color + Stroke Width */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          {STROKE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setStroke(c)}
              aria-label={`Stroke ${c}`}
              className={`w-5 h-5 rounded-full border transition-transform ${
                stroke === c
                  ? 'border-amber-300 scale-115 ring-2 ring-amber-300/40'
                  : 'border-white/25 hover:scale-110'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>

        <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-lg p-0.5 shrink-0">
          {STROKE_WIDTHS.map((sw) => (
            <button
              key={sw.value}
              type="button"
              title={sw.label}
              onClick={() => setStrokeWidth(sw.value)}
              className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors ${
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

      {/* Fill & Tile BG rows */}
      <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
        <div className="flex items-center gap-1">
          <span className="uppercase tracking-wider font-bold mr-0.5">Fill</span>
          {FILL_COLORS.map((f) => (
            <button
              key={f.value}
              type="button"
              title={f.label}
              onClick={() => setFill(f.value)}
              className={`w-4 h-4 rounded-full border flex items-center justify-center transition-transform ${
                fill === f.value
                  ? 'border-amber-300 scale-115 ring-1 ring-amber-300/50'
                  : 'border-white/25 hover:scale-110'
              }`}
              style={
                f.value === 'none'
                  ? { background: 'linear-gradient(135deg, transparent 45%, #f87171 45%, #f87171 55%, transparent 55%)' }
                  : { backgroundColor: f.swatch }
              }
            />
          ))}
        </div>

        <div className="flex items-center gap-1">
          <span className="uppercase tracking-wider font-bold mr-0.5">BG</span>
          {BG_COLORS.map((b) => (
            <button
              key={b.value}
              type="button"
              title={b.label}
              onClick={() => setBg(b.value)}
              className={`w-4 h-4 rounded-md border flex items-center justify-center transition-transform ${
                bg === b.value
                  ? 'border-amber-300 scale-115 ring-1 ring-amber-300/50'
                  : 'border-white/25 hover:scale-110'
              }`}
              style={
                b.value === 'none'
                  ? { background: 'linear-gradient(135deg, transparent 45%, #94a3b8 45%, #94a3b8 55%, transparent 55%)' }
                  : { backgroundColor: b.value }
              }
            />
          ))}
        </div>
      </div>

      {/* Undo / Clear / Save */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!paths.length}
            onClick={() => setPaths((prev) => prev.slice(0, -1))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-40 text-[11px] font-semibold text-slate-200 transition-colors"
          >
            <FaRotateLeft className="text-[10px]" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            disabled={!paths.length}
            onClick={() => setPaths([])}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-rose-500/25 disabled:opacity-40 text-[11px] font-semibold text-slate-200 hover:text-rose-200 transition-colors"
          >
            <FaTrashCan className="text-[10px]" />
            <span>Clear</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shadow transition-colors"
        >
          <FaCheck className="text-[10px]" />
          <span>{paths.length ? 'Save' : 'Remove'}</span>
        </button>
      </div>
    </div>
  );
};

export default DoodlePad;
