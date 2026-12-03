import React, { useContext, useEffect } from 'react';
import { IoLocationSharp } from 'react-icons/io5';
import { AppContext } from '../contexts/AppContext';

const MapPin = () => {
  const { selectedWord, pinPosition, setPinPosition } = useContext(AppContext);

  useEffect(() => {
    if (!selectedWord) {
      setPinPosition(null);
    }
  }, [selectedWord, setPinPosition]);

  return (
    <div
      className="absolute z-30 text-5xl text-orange-500 origin-bottom drop-shadow-[1px_-1px_0_#fff] pointer-events-none animate-wobble will-change-transform"
      style={{
        top: pinPosition ? `${pinPosition.y}` : '50%',
        left: pinPosition ? `${pinPosition.x}` : '50%',
        transition: `
          top 0.28s cubic-bezier(.5,2,.8,1),
          left 0.28s cubic-bezier(.4,0,.2,1),
          opacity 0.12s linear
        `,
        opacity: pinPosition ? '1' : '0',
      }}
    >
      <IoLocationSharp />
    </div>
  );
};

export default MapPin;
