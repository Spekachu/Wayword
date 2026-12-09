import React from 'react';

const SHOOTING_STARS = [
  { top: '12%', left: '14%', angle: '28deg', width: 120, duration: '13s', delay: '1.5s' },
  { top: '26%', left: '54%', angle: '34deg', width: 105, duration: '17s', delay: '6.2s' },
  { top: '8%', left: '68%', angle: '31deg', width: 135, duration: '21s', delay: '12.4s' },
  { top: '42%', left: '8%', angle: '25deg', width: 95, duration: '19s', delay: '15.8s' },
];

const GOLD_SPECKS = [
  { top: '18%', left: '12%', size: 4, duration: '11s', delay: '0s' },
  { top: '34%', left: '84%', size: 3.5, duration: '13s', delay: '2.1s' },
  { top: '58%', left: '18%', size: 4.5, duration: '15s', delay: '4.4s' },
  { top: '74%', left: '78%', size: 3.5, duration: '12s', delay: '1.2s' },
  { top: '24%', left: '42%', size: 3, duration: '14s', delay: '6.5s' },
  { top: '66%', left: '52%', size: 4, duration: '16s', delay: '3.7s' },
  { top: '46%', left: '8%', size: 3.5, duration: '10.5s', delay: '5.3s' },
  { top: '82%', left: '28%', size: 4, duration: '13.5s', delay: '7.8s' },
  { top: '28%', left: '92%', size: 3, duration: '12.5s', delay: '9.1s' },
  { top: '62%', left: '88%', size: 4.5, duration: '14.5s', delay: '0.8s' },
];

const FALLING_LEAVES = [
  { left: '14%', size: 16, duration: '21s', delay: '1s', color: 'rgba(167, 209, 178, 0.28)' },
  { left: '44%', size: 14, duration: '25s', delay: '8.5s', color: 'rgba(217, 179, 120, 0.24)' },
  { left: '76%', size: 17, duration: '23s', delay: '14s', color: 'rgba(167, 209, 178, 0.25)' },
  { left: '88%', size: 13, duration: '19s', delay: '4.5s', color: 'rgba(206, 166, 126, 0.22)' },
];

const LeafGlyph = ({ size, color }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M16.5 3.5C11 3.5 6.2 6.8 4.4 12.2c-.5 1.4-.7 2.8-.7 4.3 1.5 0 2.9-.2 4.3-.7 5.4-1.8 8.7-6.6 8.5-12.3Z"
      fill={color}
    />
    <path
      d="M4.2 15.8L13.5 6.5"
      stroke={color}
      strokeWidth="1.2"
      strokeLinecap="round"
    />
  </svg>
);

const MapAmbientEffects = ({ colorScheme = 'space' }) => {
  if (colorScheme === 'forest') {
    return (
      <div
        aria-hidden="true"
        className="ww-ambient-layer fixed inset-0 pointer-events-none overflow-hidden z-0"
      >
        {GOLD_SPECKS.map((speck, idx) => (
          <span
            key={`speck-${idx}`}
            className="ww-firefly-speck"
            style={{
              top: speck.top,
              left: speck.left,
              width: `${speck.size}px`,
              height: `${speck.size}px`,
              animationDuration: speck.duration,
              animationDelay: speck.delay,
            }}
          />
        ))}
        {FALLING_LEAVES.map((leaf, idx) => (
          <span
            key={`leaf-${idx}`}
            className="ww-falling-leaf"
            style={{
              left: leaf.left,
              animationDuration: leaf.duration,
              animationDelay: leaf.delay,
            }}
          >
            <LeafGlyph size={leaf.size} color={leaf.color} />
          </span>
        ))}
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="ww-ambient-layer fixed inset-0 pointer-events-none overflow-hidden z-0"
    >
      {SHOOTING_STARS.map((star, idx) => (
        <span
          key={`star-${idx}`}
          className="ww-shooting-star"
          style={{
            top: star.top,
            left: star.left,
            width: `${star.width}px`,
            '--star-angle': star.angle,
            animationDuration: star.duration,
            animationDelay: star.delay,
          }}
        />
      ))}
    </div>
  );
};

export default React.memo(MapAmbientEffects);
