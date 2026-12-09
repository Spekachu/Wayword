import React, { useId } from 'react';

/**
 * Word Wanderer winding Pacifico-inspired "W" trail mark.
 * Enters from the left edge as short dashes, widens into longer dashes,
 * and flows into a full continuous brush path out to the right edge.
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
          <stop offset="45%" stopColor="#fffbeb" />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>
      </defs>
      <path
        d="M -3 23 C 4 18, 9 17, 12 25 C 15 33, 13 46, 20 46 C 27 46, 28 21, 34 21 C 39 21, 37 46, 44 46 C 51 46, 53 24, 59 19 C 62 16.5, 65 16.5, 67 17"
        stroke={`url(#${gradId})`}
        strokeWidth="6.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength="100"
        strokeDasharray="6.5 7.5 10.5 7.5 15 7.5 45.5"
      />
    </svg>
  );
};

export default WordWandererLogo;
