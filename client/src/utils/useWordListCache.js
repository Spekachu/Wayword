import { useState, useEffect, useCallback } from 'react';

const cache = new Map();

const generateCacheKey = (
  language,
  learningLanguage,
  cefrLevel,
  partOfSpeech,
  browseMode,
  selectedTheme,
  themeTier,
  layoutMode,
  markedSignature,
  page
) =>
  `${language}-${learningLanguage}-${browseMode}-${
    browseMode === 'marked'
      ? `ids:${markedSignature}`
      : browseMode === 'theme'
      ? `${selectedTheme}-${themeTier}`
      : `${cefrLevel}-${partOfSpeech}`
  }-${layoutMode}-p${page}`;

const useWordListCache = (
  fetchFunction,
  language,
  learningLanguage,
  cefrLevel,
  partOfSpeech,
  browseMode = 'grammar',
  selectedTheme = 'kitchen',
  themeTier = 'all',
  layoutMode = 'island',
  markedIds = null,
  page = 1
) => {
  const [data, setData] = useState([]);
  const [positions, setPositions] = useState([]);
  const [wordDimensions, setWordDimensions] = useState([]);
  const [edges, setEdges] = useState([]);
  const [islandHalos, setIslandHalos] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Stable signature of the user's marked word ids ("My Words" constellation)
  const markedSignature = browseMode === 'marked' ? (markedIds || []).join(',') : '';

  const cacheKey = generateCacheKey(
    language,
    learningLanguage,
    cefrLevel,
    partOfSpeech,
    browseMode,
    selectedTheme,
    themeTier,
    layoutMode,
    markedSignature,
    page
  );

  useEffect(() => {
    let active = true;
    const existing = cache.get(cacheKey);

    if (existing) {
      setData(existing.data);
      setPositions(existing.positions || []);
      setWordDimensions(existing.wordDimensions || []);
      setEdges(existing.edges || []);
      setIslandHalos(existing.islandHalos || []);
      return () => {
        active = false;
      };
    }

    const load = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const newData = await fetchFunction(
          language,
          learningLanguage,
          cefrLevel,
          partOfSpeech,
          browseMode,
          selectedTheme,
          themeTier,
          layoutMode,
          markedSignature ? markedSignature.split(',').map(Number) : [],
          page
        );
        if (!active) return;

        cache.set(cacheKey, {
          data: newData,
          positions: [],
          wordDimensions: [],
          edges: [],
          islandHalos: [],
        });

        setData(newData);
        setPositions([]);
        setWordDimensions([]);
        setEdges([]);
        setIslandHalos([]);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setIsLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [
    cacheKey,
    language,
    learningLanguage,
    cefrLevel,
    partOfSpeech,
    browseMode,
    selectedTheme,
    themeTier,
    layoutMode,
    markedSignature,
    page,
    fetchFunction,
  ]);

  const updatePositionsAndDimensions = useCallback(
    (newPositions, newWordDimensions, newEdges = [], newIslandHalos = []) => {
      const cachedData = cache.get(cacheKey);

      const positionsChanged =
        JSON.stringify(positions) !== JSON.stringify(newPositions);
      const dimensionsChanged =
        JSON.stringify(wordDimensions) !== JSON.stringify(newWordDimensions);

      if (cachedData && (positionsChanged || dimensionsChanged)) {
        cache.set(cacheKey, {
          ...cachedData,
          positions: newPositions,
          wordDimensions: newWordDimensions,
          edges: newEdges,
          islandHalos: newIslandHalos,
        });
        if (positionsChanged) setPositions(newPositions);
        if (dimensionsChanged) setWordDimensions(newWordDimensions);
        setEdges(newEdges);
        setIslandHalos(newIslandHalos);
      }
    },
    [cacheKey, positions, wordDimensions]
  );

  const injectWord = useCallback(
    (wordObj) => {
      if (!wordObj) return;
      setData((prev) => {
        if (prev.some((w) => w.id === wordObj.id)) return prev;
        const next = [...prev, wordObj];
        const cachedData = cache.get(cacheKey);
        if (cachedData) {
          cache.set(cacheKey, {
            ...cachedData,
            data: next,
            positions: [],
            wordDimensions: [],
            edges: [],
            islandHalos: [],
          });
        }
        return next;
      });
      setPositions([]);
      setWordDimensions([]);
      setEdges([]);
      setIslandHalos([]);
    },
    [cacheKey]
  );

  return {
    data,
    positions,
    wordDimensions,
    edges,
    islandHalos,
    isLoading,
    error,
    updatePositionsAndDimensions,
    injectWord,
  };
};

export default useWordListCache;
