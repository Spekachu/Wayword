import React from 'react';

/**
 * Convert an array of [x, y] points in 0..100 SVG space into a compact,
 * smooth quadratic Bezier SVG path string (~150-300 bytes per sketch).
 */
export function pointsToSmoothSvgPath(points) {
  if (!points || points.length === 0) return '';
  const r = (n) => Math.round(n * 10) / 10;

  if (points.length === 1) {
    const [x, y] = points[0];
    return `M${r(x)} ${r(y)} L${r(x + 0.1)} ${r(y + 0.1)}`;
  }

  // Light distance decimation so stored paths stay tiny and smooth
  const filtered = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const prev = filtered[filtered.length - 1];
    const [x, y] = points[i];
    if (Math.hypot(x - prev[0], y - prev[1]) >= 2.2 || i === points.length - 1) {
      filtered.push([x, y]);
    }
  }

  if (filtered.length === 2) {
    return `M${r(filtered[0][0])} ${r(filtered[0][1])} L${r(filtered[1][0])} ${r(filtered[1][1])}`;
  }

  let d = `M${r(filtered[0][0])} ${r(filtered[0][1])}`;
  for (let i = 1; i < filtered.length - 1; i++) {
    const [x1, y1] = filtered[i];
    const [x2, y2] = filtered[i + 1];
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    d += ` Q${r(x1)} ${r(y1)} ${r(mx)} ${r(my)}`;
  }
  const last = filtered[filtered.length - 1];
  d += ` L${r(last[0])} ${r(last[1])}`;
  return d;
}

/** Normalize both new per-stroke doodles (`strokes`) and legacy single-color (`paths`) doodles. */
export function getDoodleStrokes(doodle) {
  if (!doodle || typeof doodle !== 'object') return [];
  if (Array.isArray(doodle.strokes) && doodle.strokes.length > 0) {
    return doodle.strokes;
  }
  if (Array.isArray(doodle.paths) && doodle.paths.length > 0) {
    const c = doodle.stroke || '#fde68a';
    const w = doodle.strokeWidth || 7;
    const f = doodle.fill && doodle.fill !== 'none' ? doodle.fill : 'none';
    return doodle.paths.map((d) => ({ d, c, w, f }));
  }
  return [];
}

export const hasDoodleContent = (doodle) => getDoodleStrokes(doodle).length > 0;

/**
 * Lightweight vector renderer for a user's saved multi-color hand-drawn SVG mnemonic doodle.
 */
const DoodleSvg = ({ doodle, className = 'w-10 h-10' }) => {
  const strokes = getDoodleStrokes(doodle);
  if (!strokes.length) return null;

  return (
    <svg
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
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
    </svg>
  );
};

export default React.memo(DoodleSvg);
