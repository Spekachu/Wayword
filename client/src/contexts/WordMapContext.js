import { createContext, useState, useCallback, useRef, useEffect, useMemo } from 'react';

const WordMapContext = createContext({
  panOffset: { x: 0, y: 0 },
  setPanOffset: () => {},
  currentWordList: [],
  setCurrentWordList: () => {},
  cancelAutoPan: () => {},
  scheduleAutoPan: () => {},
  recenterMap: () => {},
});

const WordMapProvider = ({ children }) => {
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [currentWordList, setCurrentWordList] = useState([]);
  const autoPanTimerRef = useRef(null);

  const cancelAutoPan = useCallback(() => {
    if (autoPanTimerRef.current) {
      clearTimeout(autoPanTimerRef.current);
      autoPanTimerRef.current = null;
    }
  }, []);

  /**
   * Schedule a relaxed auto-pan after the MapPin finishes landing on the target word.
   * Cancels any in-flight scheduled pan so rapid taps/clicks across multiple words
   * only pan once to the latest selected word.
   */
  const scheduleAutoPan = useCallback(
    (computeNextPan, delayMs = 400) => {
      cancelAutoPan();
      autoPanTimerRef.current = setTimeout(() => {
        autoPanTimerRef.current = null;
        setPanOffset((prev) => computeNextPan(prev));
      }, delayMs);
    },
    [cancelAutoPan]
  );

  const recenterMap = useCallback(() => {
    cancelAutoPan();
    setPanOffset({ x: 0, y: 0 });
  }, [cancelAutoPan]);

  useEffect(() => cancelAutoPan, [cancelAutoPan]);

  const contextValue = useMemo(
    () => ({
      panOffset,
      setPanOffset,
      recenterMap,
      scheduleAutoPan,
      cancelAutoPan,
      currentWordList,
      setCurrentWordList,
    }),
    [panOffset, recenterMap, scheduleAutoPan, cancelAutoPan, currentWordList]
  );

  return (
    <WordMapContext.Provider value={contextValue}>
      {children}
    </WordMapContext.Provider>
  );
};

export { WordMapProvider, WordMapContext };
