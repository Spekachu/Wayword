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

/**
 * Lightweight vector renderer for a user's saved hand-drawn SVG mnemonic doodle.
 */
const DoodleSvg = ({ doodle, className = 'w-10 h-10' }) => {
  if (!doodle?.paths?.length) return null;
  const hasBg = Boolean(doodle.bg && doodle.bg !== 'none');
  const fill = doodle.fill && doodle.fill !== 'none' ? doodle.fill : 'none';
  const stroke = doodle.stroke || '#fde68a';
  const strokeWidth = doodle.strokeWidth || 7;

  return (
    <svg
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${className} ${hasBg ? 'rounded-xl shadow-md border border-white/20' : ''}`}
      style={hasBg ? { backgroundColor: doodle.bg } : undefined}
    >
      {doodle.paths.map((d, i) => (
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
    </svg>
  );
};

export default React.memo(DoodleSvg);
