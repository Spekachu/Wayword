import { createContext, useState, useCallback } from 'react';

const WordMapContext = createContext();

const WordMapProvider = ({ children }) => {
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [currentWordList, setCurrentWordList] = useState([]);

  const recenterMap = useCallback(() => {
    setPanOffset({ x: 0, y: 0 });
  }, []);

  return (
    <WordMapContext.Provider
      value={{
        panOffset,
        setPanOffset,
        recenterMap,
        currentWordList,
        setCurrentWordList,
      }}
    >
      {children}
    </WordMapContext.Provider>
  );
};

export { WordMapProvider, WordMapContext };