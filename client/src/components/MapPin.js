import React, { useContext, useEffect, useState, useRef, useLayoutEffect } from 'react';
import { IoLocationSharp } from 'react-icons/io5';
import { AppContext } from '../contexts/AppContext';

const MapPin = () => {
  const { selectedWord, pinPosition, setPinPosition } = useContext(AppContext);

  const [displayPos, setDisplayPos] = useState(null);
  const [visible, setVisible] = useState(false);
  const [offsetY, setOffsetY] = useState(0);
  const [instantMove, setInstantMove] = useState(false);

  const wasShowingRef = useRef(false);
  const rafRef = useRef(null);

  useEffect(() => {
    if (!selectedWord) {
      setPinPosition(null);
    }
  }, [selectedWord, setPinPosition]);

  useLayoutEffect(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (pinPosition) {
      if (!wasShowingRef.current) {
        // First selection: snap silently into place on the word, then fade in cleanly!
        setInstantMove(true);
        setDisplayPos(pinPosition);
        setOffsetY(0);
        setVisible(false);

        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = requestAnimationFrame(() => {
            setInstantMove(false);
            setVisible(true);
          });
        });
      } else {
        // Already visible: classic bouncy hop from word to word!
        setInstantMove(false);
        setDisplayPos(pinPosition);
        setOffsetY(0);
        setVisible(true);
      }
      wasShowingRef.current = true;
    } else if (wasShowingRef.current) {
      // Deselected: hold last coordinates, lift upward and fade away!
      setInstantMove(false);
      setOffsetY(-26);
      setVisible(false);
      wasShowingRef.current = false;
    }

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [pinPosition]);

  if (!displayPos) return null;

  return (
    <div
      className="absolute z-30 text-5xl text-orange-500 origin-bottom drop-shadow-[1px_-1px_0_#fff] pointer-events-none animate-wobble will-change-transform"
      style={{
        top: displayPos.y,
        left: displayPos.x,
        marginTop: `${offsetY}px`,
        transition: instantMove
          ? 'none'
          : `
            top 0.28s cubic-bezier(.5,2,.8,1),
            left 0.28s cubic-bezier(.4,0,.2,1),
            margin-top 0.22s ease-out,
            opacity 0.18s ease-out
          `,
        opacity: visible ? '1' : '0',
      }}
    >
      <IoLocationSharp />
    </div>
  );
};

export default MapPin;
