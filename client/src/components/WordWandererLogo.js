import React, { useId } from 'react';

/**
 * Word Wanderer winding Pacifico-inspired "W" trail mark.
 * Enters from the left edge as short-to-wider dashes along the lead-in stroke,
 * then flows unbroken through both rounded valleys, the center crest, and
 * Pacifico's signature upper-right cursive loop out to the right edge.
 * Place inside an `overflow-hidden` rounded container so both ends meet the edges cleanly.
 */
const WordWandererLogo = ({ className = 'w-full h-full' }) => {
  const gradId = useId();
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="32" x2="64" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#fef3c7" />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>
      </defs>
      <path
        d="M -3 25 C 3 21, 9 19, 12 24 C 15 29, 13 40, 15.5 46 C 18 51.5, 24 51, 27 42 C 29.5 34.5, 30.5 24, 33 24 C 35 24, 34 37, 36.5 45 C 38.5 51.5, 44.5 50.5, 48.5 40 C 52 30.5, 55.5 18.5, 52.5 14.5 C 50 11.5, 45.5 14.5, 47.2 19.5 C 49 24.5, 56.5 24, 67 20"
        stroke={`url(#${gradId})`}
        strokeWidth="4.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength="100"
        strokeDasharray="3.5 5.2 6.8 5.2 79.3"
      />
    </svg>
  );
};

export default WordWandererLogo;
