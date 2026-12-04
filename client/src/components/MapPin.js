import React, { useContext, useEffect, useState, useRef, useLayoutEffect } from 'react';
import gsap from 'gsap';
import { IoLocationSharp } from 'react-icons/io5';
import { AppContext } from '../contexts/AppContext';

const MapPin = () => {
  const { selectedWord, pinPosition, setPinPosition } = useContext(AppContext);

  const [displayPos, setDisplayPos] = useState(null);
  const [instantMove, setInstantMove] = useState(true);

  const pinRef = useRef(null);
  const iconRef = useRef(null);
  const wasShowingRef = useRef(false);
  const lastPosRef = useRef(null);
  const tlRef = useRef(null);

  useEffect(() => {
    if (!selectedWord) {
      setPinPosition(null);
    }
  }, [selectedWord, setPinPosition]);

  useLayoutEffect(() => {
    if (tlRef.current) {
      tlRef.current.kill();
      tlRef.current = null;
    }

    if (pinPosition) {
      const sameSpot =
        lastPosRef.current &&
        lastPosRef.current.x === pinPosition.x &&
        lastPosRef.current.y === pinPosition.y;

      if (!wasShowingRef.current) {
        // First selection: snap silently into exact calc(50% + ...px) spot, then fade in cleanly!
        setInstantMove(true);
        setDisplayPos(pinPosition);

        requestAnimationFrame(() => {
          const pinEl = pinRef.current;
          const iconEl = iconRef.current;
          if (!pinEl || !iconEl) return;

          gsap.set(pinEl, { marginTop: 0, opacity: 0 });
          gsap.set(iconEl, { scaleX: 0.9, scaleY: 0.9 });

          const tl = gsap.timeline();
          tl.to(pinEl, { opacity: 1, duration: 0.18, ease: 'power2.out' }, 0);
          tl.to(
            iconEl,
            { scaleX: 1, scaleY: 1, duration: 0.24, ease: 'back.out(1.7)' },
            0
          );
          tlRef.current = tl;
        });
      } else if (!sameSpot) {
        // Already visible: CSS smoothly interpolates calc(50% + ...px) left/top while GSAP drives the parabolic arc + elastic landing!
        setInstantMove(false);
        setDisplayPos(pinPosition);

        const pinEl = pinRef.current;
        const iconEl = iconRef.current;
        if (pinEl && iconEl) {
          const tl = gsap.timeline();
          tl.to(pinEl, { opacity: 1, duration: 0.1, ease: 'none' }, 0);
          // Parabolic lift & touchdown via marginTop (keeps animate-wobble transform untouched)
          tl.to(pinEl, { marginTop: -34, duration: 0.16, ease: 'power2.out' }, 0);
          tl.to(pinEl, { marginTop: 0, duration: 0.18, ease: 'power2.in' }, 0.16);

          // Subtle stretch in air, squash on touchdown, elastic settle
          tl.to(iconEl, { scaleX: 0.88, scaleY: 1.15, duration: 0.15, ease: 'power2.out' }, 0);
          tl.to(iconEl, { scaleX: 1.16, scaleY: 0.84, duration: 0.08, ease: 'power2.in' }, 0.3);
          tl.to(
            iconEl,
            { scaleX: 1, scaleY: 1, duration: 0.42, ease: 'elastic.out(1, 0.45)' },
            0.38
          );
          tlRef.current = tl;
        }
      }

      lastPosRef.current = pinPosition;
      wasShowingRef.current = true;
    } else if (wasShowingRef.current) {
      // Deselected: hold last coordinates, lift upward and fade away!
      const pinEl = pinRef.current;
      const iconEl = iconRef.current;
      if (pinEl && iconEl) {
        const tl = gsap.timeline();
        tl.to(
          pinEl,
          {
            marginTop: -26,
            opacity: 0,
            duration: 0.2,
            ease: 'power2.out',
          },
          0
        );
        tl.to(iconEl, { scaleX: 0.92, scaleY: 1.06, duration: 0.2, ease: 'power2.out' }, 0);
        tlRef.current = tl;
      }
      wasShowingRef.current = false;
    }

    return () => {
      if (tlRef.current) tlRef.current.kill();
    };
  }, [pinPosition]);

  if (!displayPos) return null;

  return (
    <div
      ref={pinRef}
      className="absolute z-30 text-5xl text-orange-500 origin-bottom drop-shadow-[1px_-1px_0_#fff] pointer-events-none animate-wobble will-change-transform"
      style={{
        left: displayPos.x,
        top: displayPos.y,
        opacity: 0,
        transition: instantMove
          ? 'none'
          : 'left 0.34s cubic-bezier(.4,0,.2,1), top 0.34s cubic-bezier(.4,0,.2,1)',
      }}
    >
      <span ref={iconRef} className="inline-block origin-bottom">
        <IoLocationSharp />
      </span>
    </div>
  );
};

export default MapPin;
