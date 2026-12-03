import React, { useContext, useState, useRef, useLayoutEffect } from 'react';
import { IoLocationSharp } from 'react-icons/io5';
import { AppContext } from '../contexts/AppContext';

const HoverMapPin = () => {
  const { pinPosition, hoverPinPosition } = useContext(AppContext);

  const isOverSelected =
    Boolean(hoverPinPosition && pinPosition) &&
    hoverPinPosition.x === pinPosition.x &&
    hoverPinPosition.y === pinPosition.y;

  const shouldShow = Boolean(hoverPinPosition && !isOverSelected);

  const [displayPos, setDisplayPos] = useState(null);
  const [visible, setVisible] = useState(false);
  const [offsetY, setOffsetY] = useState(-22);
  const [instantMove, setInstantMove] = useState(false);

  const wasShowingRef = useRef(false);
  const rafRef = useRef(null);

  useLayoutEffect(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (shouldShow && hoverPinPosition) {
      if (!wasShowingRef.current) {
        // First appearance: snap silently right above the hovered word, then drop in!
        setInstantMove(true);
        setDisplayPos(hoverPinPosition);
        setOffsetY(-22);
        setVisible(false);

        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = requestAnimationFrame(() => {
            setInstantMove(false);
            setOffsetY(0);
            setVisible(true);
          });
        });
      } else {
        // Already visible: classic bouncy hop from word to word!
        setInstantMove(false);
        setDisplayPos(hoverPinPosition);
        setOffsetY(0);
        setVisible(true);
      }
      wasShowingRef.current = true;
    } else {
      // Leaving hover or hovering the active word: lift gently & fade out in place
      if (wasShowingRef.current) {
        setInstantMove(false);
        setOffsetY(-18);
        setVisible(false);
      }
      wasShowingRef.current = false;
    }

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [shouldShow, hoverPinPosition]);

  if (!displayPos) return null;

  return (
    <div
      className="hidden md:block absolute z-20 text-5xl text-orange-400/55 origin-bottom drop-shadow-[1px_-1px_0_rgba(255,255,255,0.8)] pointer-events-none animate-wobble will-change-transform"
      style={{
        top: displayPos.y,
        left: displayPos.x,
        marginTop: `${offsetY}px`,
        transition: instantMove
          ? 'none'
          : `
            top 0.25s cubic-bezier(.5,2,.8,1),
            left 0.25s cubic-bezier(.4,0,.2,1),
            margin-top 0.24s cubic-bezier(.5,2,.8,1),
            opacity 0.18s ease-out
          `,
        opacity: visible ? '1' : '0',
      }}
    >
      <IoLocationSharp />
    </div>
  );
};

export default HoverMapPin;
