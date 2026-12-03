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
  layoutMode
) =>
  `${language}-${learningLanguage}-${browseMode}-${
    browseMode === 'theme' ? `${selectedTheme}-${themeTier}` : `${cefrLevel}-${partOfSpeech}`
  }-${layoutMode}`;

const useWordListCache = (
  fetchFunction,
  language,
  learningLanguage,
  cefrLevel,
  partOfSpeech,
  browseMode = 'grammar',
  selectedTheme = 'kitchen',
  themeTier = 'all',
  layoutMode = 'island'
) => {
  const [data, setData] = useState([]);
  const [positions, setPositions] = useState([]);
  const [wordDimensions, setWordDimensions] = useState([]);
  const [edges, setEdges] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const cacheKey = generateCacheKey(
    language,
    learningLanguage,
    cefrLevel,
    partOfSpeech,
    browseMode,
    selectedTheme,
    themeTier,
    layoutMode
  );

  useEffect(() => {
    let active = true;
    const existing = cache.get(cacheKey);

    if (existing) {
      setData(existing.data);
      setPositions(existing.positions || []);
      setWordDimensions(existing.wordDimensions || []);
      setEdges(existing.edges || []);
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
          layoutMode
        );
        if (!active) return;

        cache.set(cacheKey, {
          data: newData,
          positions: [],
          wordDimensions: [],
          edges: [],
        });

        setData(newData);
        setPositions([]);
        setWordDimensions([]);
        setEdges([]);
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
    fetchFunction,
  ]);

  const updatePositionsAndDimensions = useCallback(
    (newPositions, newWordDimensions, newEdges = []) => {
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
        });
        if (positionsChanged) setPositions(newPositions);
        if (dimensionsChanged) setWordDimensions(newWordDimensions);
        setEdges(newEdges);
      }
    },
    [cacheKey, positions, wordDimensions]
  );

  return {
    data,
    positions,
    wordDimensions,
    edges,
    isLoading,
    error,
    updatePositionsAndDimensions,
  };
};

export default useWordListCache;
