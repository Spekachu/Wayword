import React, { useContext, useEffect, useState, useRef, useLayoutEffect } from 'react';
import gsap from 'gsap';
import { IoLocationSharp } from 'react-icons/io5';
import { AppContext } from '../contexts/AppContext';

const MapPin = () => {
  const { selectedWord, pinPosition, setPinPosition } = useContext(AppContext);

  const pinX = pinPosition?.x ?? null;
  const pinY = pinPosition?.y ?? null;

  const [displayPos, setDisplayPos] = useState(null);
  const [instantMove, setInstantMove] = useState(true);

  const pinRef = useRef(null);
  const iconRef = useRef(null);
  const wasShowingRef = useRef(false);
  const tlRef = useRef(null);

  useEffect(() => {
    if (!selectedWord) {
      setPinPosition(null);
    }
  }, [selectedWord, setPinPosition]);

  // Depend only on primitive pinX / pinY strings so duplicate { x, y } objects never kill a running hop!
  useLayoutEffect(() => {
    const pinEl = pinRef.current;
    const iconEl = iconRef.current;
    if (!pinEl || !iconEl) return;

    if (tlRef.current) {
      tlRef.current.kill();
      tlRef.current = null;
    }

    if (pinX && pinY) {
      if (!wasShowingRef.current) {
        // First selection: snap silently into exact calc(50% + ...px) spot, then fade in cleanly!
        setInstantMove(true);
        setDisplayPos({ x: pinX, y: pinY });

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
      } else {
        // Already visible: CSS smoothly interpolates calc(50% + ...px) left/top while GSAP drives the parabolic arc + elastic landing!
        setInstantMove(false);
        setDisplayPos({ x: pinX, y: pinY });

        const tl = gsap.timeline();
        tl.to(pinEl, { opacity: 1, duration: 0.08, ease: 'none' }, 0);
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

      wasShowingRef.current = true;
    } else if (wasShowingRef.current) {
      // Deselected: hold last coordinates, lift upward and fade away!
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
      wasShowingRef.current = false;
    }
  }, [pinX, pinY]);

  useEffect(() => {
    return () => {
      if (tlRef.current) tlRef.current.kill();
    };
  }, []);

  return (
    <div
      ref={pinRef}
      className="absolute z-30 text-5xl text-orange-500 origin-bottom drop-shadow-[1px_-1px_0_#fff] pointer-events-none animate-wobble will-change-transform"
      style={{
        left: displayPos?.x ?? '50%',
        top: displayPos?.y ?? '50%',
        visibility: displayPos ? 'visible' : 'hidden',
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
