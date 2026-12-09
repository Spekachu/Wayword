import React, { useId } from 'react';

/**
 * Word Wanderer winding Pacifico-inspired "W" trail mark.
 * Enters from the left edge as progressive short-to-wider dashes (never breaking on bends),
 * includes a clean trail gap on the rising segment after the first valley, and flows
 * unbroken through the center crest, second valley, and Pacifico's upper-right cursive loop
 * out to the center-right edge.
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
        d="M -3 25 C 3 21, 9 19, 12 24 C 15 29, 13 40, 15.5 46 C 18 51.5, 24 51, 27 42 C 29.5 34.5, 30.5 24, 33 24 C 35 24, 34 37, 36.5 45 C 38.5 51.5, 44.5 50.5, 48.5 40 C 51.5 31.5, 54.5 20, 51.5 16.5 C 49 13.5, 44.5 17, 46.5 22.5 C 48.5 28.5, 56 32, 67 32"
        stroke={`url(#${gradId})`}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength="100"
        strokeDasharray="2.5 4.5 2.4 4.5 3.4 4.5 11.2 4.8 62.2"
      />
    </svg>
  );
};

export default WordWandererLogo;
