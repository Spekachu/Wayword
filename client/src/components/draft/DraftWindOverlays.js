import React from 'react';

/** Compact curling white wind swirls drifting gently behind the active Draft step */
export const ActiveStepWind = React.memo(function ActiveStepWind() {
  return (
    <svg
      viewBox="0 0 800 180"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-0 overflow-visible"
    >
      {/* Left upper curl (curls up) */}
      <path
        d="M 28 54 C 66 56, 98 50, 122 38 C 138 30, 140 14, 124 12 C 110 10, 102 22, 112 31 C 118 36, 127 33, 126 25"
        fill="none"
        stroke="white"
        strokeWidth="1.7"
        strokeLinecap="round"
        className="ww-wind-gust"
        style={{ '--wind-duration': '5.2s', '--wind-delay': '0s', '--wind-opacity': '0.18' }}
      />
      {/* Mid-left lower curl (curls down) */}
      <path
        d="M 155 126 C 194 122, 228 128, 250 140 C 266 148, 266 164, 250 166 C 236 168, 230 156, 239 148 C 245 143, 253 146, 252 153"
        fill="none"
        stroke="white"
        strokeWidth="1.6"
        strokeLinecap="round"
        className="ww-wind-gust"
        style={{ '--wind-duration': '6.0s', '--wind-delay': '-2.2s', '--wind-opacity': '0.16' }}
      />
      {/* Center breeze curl (curls up) */}
      <path
        d="M 332 92 C 374 96, 410 88, 434 74 C 452 64, 452 48, 435 46 C 420 44, 413 56, 423 66 C 429 71, 439 68, 438 60"
        fill="none"
        stroke="white"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="ww-wind-gust"
        style={{ '--wind-duration': '5.6s', '--wind-delay': '-3.8s', '--wind-opacity': '0.17' }}
      />
      {/* Mid-right upper curl (curls up) */}
      <path
        d="M 520 58 C 556 60, 588 52, 610 40 C 625 32, 626 17, 611 15 C 598 13, 591 24, 600 33 C 606 38, 614 35, 613 28"
        fill="none"
        stroke="white"
        strokeWidth="1.6"
        strokeLinecap="round"
        className="ww-wind-gust"
        style={{ '--wind-duration': '4.9s', '--wind-delay': '-1.1s', '--wind-opacity': '0.17' }}
      />
      {/* Right lower curl (curls down) */}
      <path
        d="M 628 130 C 668 126, 702 132, 724 144 C 740 152, 740 167, 725 169 C 712 171, 705 159, 714 151 C 720 146, 728 149, 727 156"
        fill="none"
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="ww-wind-gust"
        style={{ '--wind-duration': '5.8s', '--wind-delay': '-4.5s', '--wind-opacity': '0.16' }}
      />
    </svg>
  );
});

/** Compact white wind swirls on the left & right edges of the header river, both curling inward toward center */
export const HeroEdgeWind = React.memo(function HeroEdgeWind() {
  return (
    <>
      {/* Left edge — short breezy gusts curling inward (left → right) */}
      <svg
        viewBox="0 0 220 96"
        preserveAspectRatio="xMinYMid slice"
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-[30%] sm:w-[24%] h-full z-10 overflow-visible"
      >
        <path
          d="M 8 34 C 36 36, 62 31, 80 21 C 92 14, 93 4, 81 3 C 71 2, 66 10, 73 17 C 78 21, 84 19, 83 13"
          fill="none"
          stroke="white"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="ww-wind-edge"
          style={{ '--wind-duration': '4.6s', '--wind-delay': '0s', '--wind-opacity': '0.26' }}
        />
        <path
          d="M 38 56 C 68 58, 96 52, 114 42 C 127 35, 128 24, 116 23 C 106 22, 101 30, 108 37 C 113 41, 119 39, 118 33"
          fill="none"
          stroke="white"
          strokeWidth="1.65"
          strokeLinecap="round"
          className="ww-wind-edge"
          style={{ '--wind-duration': '5.3s', '--wind-delay': '-1.9s', '--wind-opacity': '0.22' }}
        />
        <path
          d="M 14 70 C 44 68, 70 72, 88 80 C 100 86, 100 94, 89 94 C 80 94, 75 87, 82 81 C 86 78, 92 80, 91 85"
          fill="none"
          stroke="white"
          strokeWidth="1.4"
          strokeLinecap="round"
          className="ww-wind-edge"
          style={{ '--wind-duration': '4.9s', '--wind-delay': '-3.4s', '--wind-opacity': '0.22' }}
        />
      </svg>

      {/* Right edge — mirrored so gusts curl inward (right → left) */}
      <svg
        viewBox="0 0 220 96"
        preserveAspectRatio="xMinYMid slice"
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-[30%] sm:w-[24%] h-full z-10 -scale-x-100 overflow-visible"
      >
        <path
          d="M 8 34 C 36 36, 62 31, 80 21 C 92 14, 93 4, 81 3 C 71 2, 66 10, 73 17 C 78 21, 84 19, 83 13"
          fill="none"
          stroke="white"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="ww-wind-edge"
          style={{ '--wind-duration': '5.0s', '--wind-delay': '-1.4s', '--wind-opacity': '0.32' }}
        />
        <path
          d="M 38 56 C 68 58, 96 52, 114 42 C 127 35, 128 24, 116 23 C 106 22, 101 30, 108 37 C 113 41, 119 39, 118 33"
          fill="none"
          stroke="white"
          strokeWidth="1.65"
          strokeLinecap="round"
          className="ww-wind-edge"
          style={{ '--wind-duration': '5.6s', '--wind-delay': '-3.3s', '--wind-opacity': '0.26' }}
        />
        <path
          d="M 14 70 C 44 68, 70 72, 88 80 C 100 86, 100 94, 89 94 C 80 94, 75 87, 82 81 C 86 78, 92 80, 91 85"
          fill="none"
          stroke="white"
          strokeWidth="1.4"
          strokeLinecap="round"
          className="ww-wind-edge"
          style={{ '--wind-duration': '4.5s', '--wind-delay': '-0.6s', '--wind-opacity': '0.28' }}
        />
      </svg>
    </>
  );
});
