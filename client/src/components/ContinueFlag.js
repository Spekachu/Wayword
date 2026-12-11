import React, { useEffect, useState, useRef, useLayoutEffect } from 'react';
import gsap from 'gsap';

const ContinueFlag = ({ targetX, targetY, label }) => {
  const [displayPos, setDisplayPos] = useState(null);
  const wrapRef = useRef(null);
  const iconRef = useRef(null);
  const wasShowingRef = useRef(false);
  const tlRef = useRef(null);

  useLayoutEffect(() => {
    const wrapEl = wrapRef.current;
    const iconEl = iconRef.current;
    if (!wrapEl || !iconEl) return;

    if (tlRef.current) {
      tlRef.current.kill();
      tlRef.current = null;
    }

    const hasTarget = targetX !== null && targetY !== null;

    if (hasTarget) {
      const dropIn = (delaySec = 0) => {
        setDisplayPos({ x: targetX, y: targetY });
        gsap.set(wrapEl, { marginTop: -36, opacity: 0 });
        gsap.set(iconEl, { scaleX: 0.9, scaleY: 1.14 });

        const tl = gsap.timeline({ delay: delaySec });
        tl.to(wrapEl, { marginTop: 0, opacity: 1, duration: 0.24, ease: 'power2.in' }, 0);
        tl.to(iconEl, { scaleX: 1.16, scaleY: 0.84, duration: 0.08, ease: 'power2.in' }, 0.21);
        tl.to(
          iconEl,
          { scaleX: 1, scaleY: 1, duration: 0.42, ease: 'elastic.out(1, 0.48)' },
          0.29
        );
        tlRef.current = tl;
      };

      if (!wasShowingRef.current) {
        // First appearance (load/refresh/list switch): wait for initial pan to settle, then drop in!
        dropIn(1.05);
      } else {
        // Moving from a previous word: lift off smoothly, then drop into the new word
        const liftTl = gsap.timeline({
          onComplete: () => {
            dropIn(0);
          },
        });
        liftTl.to(
          wrapEl,
          { marginTop: -34, opacity: 0, duration: 0.18, ease: 'power2.in' },
          0
        );
        liftTl.to(iconEl, { scaleX: 0.9, scaleY: 1.12, duration: 0.18, ease: 'power2.in' }, 0);
        tlRef.current = liftTl;
      }

      wasShowingRef.current = true;
    } else if (wasShowingRef.current) {
      // No longer needed (list completed or #1 unmarked): lift off and fade away
      const tl = gsap.timeline({
        onComplete: () => {
          setDisplayPos(null);
        },
      });
      tl.to(wrapEl, { marginTop: -34, opacity: 0, duration: 0.22, ease: 'power2.out' }, 0);
      tl.to(iconEl, { scaleX: 0.92, scaleY: 1.1, duration: 0.22, ease: 'power2.out' }, 0);
      tlRef.current = tl;
      wasShowingRef.current = false;
    }
  }, [targetX, targetY]);

  useEffect(() => {
    return () => {
      if (tlRef.current) tlRef.current.kill();
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      title={label}
      aria-label={label}
      className="absolute z-50 -translate-x-1/4 -translate-y-full pointer-events-none select-none will-change-transform"
      style={{
        left: displayPos ? `calc(50% + ${displayPos.x}px)` : '50%',
        top: displayPos ? `calc(50% + ${displayPos.y}px)` : '50%',
        visibility: displayPos ? 'visible' : 'hidden',
        opacity: 0,
      }}
    >
      <span ref={iconRef} className="inline-block origin-bottom relative z-10">
        <svg
          viewBox="0 0 36 38"
          className="w-10 h-10 overflow-visible [filter:drop-shadow(1px_-1px_0_#fff)_drop-shadow(0_5px_10px_rgba(0,0,0,0.72))]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="ww-pennant-burgundy" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#b94462" />
              <stop offset="100%" stopColor="#6f2238" />
            </linearGradient>
            <linearGradient id="ww-pole-gold" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
          </defs>

          {/* Fluttering two-tone burgundy & gold swallowtail pennant */}
          <g className="ww-flag-flutter">
            {/* Burgundy pennant body */}
            <path
              d="M9 5.5 C15 4.2, 23 7.2, 32 5.8 L26.5 12.2 L32 18.6 C23 19.6, 15 16.8, 9 18.2 Z"
              fill="url(#ww-pennant-burgundy)"
              stroke="#fcd34d"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            {/* Gold inner stripe / chevron accent */}
            <path
              d="M9.6 9.8 C15 8.8, 21.5 11.2, 27.6 10.6 L25 12.3 L27.6 14 C21.5 14.5, 15 12.4, 9.6 13.4 Z"
              fill="#fcd34d"
              opacity="0.95"
            />
          </g>

          {/* Planted warm gold flagpole + finial ball (rect avoids zero-width line gradient bbox bug) */}
          <rect
            x="6.8"
            y="5"
            width="2.8"
            height="31"
            rx="1.4"
            fill="url(#ww-pole-gold)"
          />
          <circle cx="8.2" cy="4.2" r="2.3" fill="#fef08a" stroke="#b45309" strokeWidth="0.8" />
        </svg>
      </span>
    </div>
  );
};

export default ContinueFlag;
