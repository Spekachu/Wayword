import React, { useEffect, useState, useRef, useLayoutEffect } from 'react';
import gsap from 'gsap';
import { TrailFlagIcon } from './Word';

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
      className="absolute z-50 -translate-x-1/2 -translate-y-full pointer-events-none select-none will-change-transform"
      style={{
        left: displayPos ? `calc(50% + ${displayPos.x}px)` : '50%',
        top: displayPos ? `calc(50% + ${displayPos.y}px)` : '50%',
        visibility: displayPos ? 'visible' : 'hidden',
        opacity: 0,
      }}
    >
      {/* Ephemeral animated white footprints stepping gently toward the flag */}
      <svg
        viewBox="0 0 64 46"
        className="absolute -left-11 -top-5 w-14 h-10 pointer-events-none overflow-visible"
        aria-hidden="true"
      >
        {/* Step 1 (furthest back) */}
        <g className="ww-trail-step" style={{ animationDelay: '0s', transformOrigin: '10px 10px' }}>
          <ellipse cx="10" cy="8" rx="3.1" ry="4.5" transform="rotate(-38 10 8)" fill="white" />
          <circle cx="13.5" cy="12.5" r="1.7" fill="white" />
        </g>
        {/* Step 2 (middle) */}
        <g className="ww-trail-step" style={{ animationDelay: '0.45s', transformOrigin: '26px 17px' }}>
          <ellipse cx="26" cy="15" rx="3.1" ry="4.5" transform="rotate(-24 26 15)" fill="white" />
          <circle cx="28.5" cy="20.2" r="1.7" fill="white" />
        </g>
        {/* Step 3 (closest to flag) */}
        <g className="ww-trail-step" style={{ animationDelay: '0.9s', transformOrigin: '41px 28px' }}>
          <ellipse cx="41" cy="26" rx="3.1" ry="4.5" transform="rotate(-36 41 26)" fill="white" />
          <circle cx="44.2" cy="30.6" r="1.7" fill="white" />
        </g>
      </svg>

      <span ref={iconRef} className="inline-block origin-bottom relative z-10">
        <TrailFlagIcon className="w-10 h-10 text-amber-300 drop-shadow-[1px_-1px_0_#fff] [filter:drop-shadow(1px_-1px_0_#fff)_drop-shadow(0_5px_10px_rgba(0,0,0,0.72))]" />
      </span>
    </div>
  );
};

export default ContinueFlag;
