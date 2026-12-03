import React, { useEffect, useState, useRef, useCallback, useContext } from 'react';
import Word from './Word';
import { AppContext } from '../contexts/AppContext';
import { WordMapContext } from '../contexts/WordMapContext';
import { useAuth } from '../contexts/AuthContext';
import { fetchWords } from '../api/fetchWords';
import { useAnimationFrame } from '../hooks/useAnimationFrame';
import { useGesture } from '@use-gesture/react';
import useWordListCache from '../utils/useWordListCache';
import MapPin from './MapPin';
import HoverMapPin from './HoverMapPin';
import {
  calculateWordPositions,
  calculateZoom,
  calculatePan,
} from '../utils/wordMapCalculations';
import { FaPlus, FaMinus, FaCrosshairs } from 'react-icons/fa6';

const WordMap = () => {
  const { userWordAssociations, updateUserWordAssociation } = useAuth();
  const {
    isDragging,
    setIsDragging,
    partOfSpeech,
    cefrLevel,
    userLanguage,
    userLearningLanguage,
    zoomLevel,
    setZoomLevel,
    focusWordId,
    setFocusWordId,
    setSelectedWord,
    setActiveContent,
    setSelectedSticker,
    setSelectedHighlight,
  } = useContext(AppContext);

  const { panOffset, setPanOffset, recenterMap, setCurrentWordList } =
    useContext(WordMapContext);

  const wordRefs = useRef([]);
  const mapRef = useRef(null);
  const zoomMin = 0.45;
  const zoomMax = 1.25;
  const [dragStartTime, setDragStartTime] = useState(null);
  const dragThreshold = 90;

  const {
    data: wordList,
    positions,
    wordDimensions,
    edges,
    updatePositionsAndDimensions,
    isLoading,
    error,
  } = useWordListCache(
    fetchWords,
    userLanguage,
    userLearningLanguage,
    cefrLevel,
    partOfSpeech
  );

  useEffect(() => {
    setCurrentWordList(wordList || []);
  }, [wordList, setCurrentWordList]);

  // Recenter smoothly when constellation changes (unless flying to a searched word)
  useEffect(() => {
    if (!focusWordId) {
      setPanOffset({ x: 0, y: 0 });
    }
  }, [cefrLevel, partOfSpeech, userLanguage, userLearningLanguage]); // eslint-disable-line react-hooks/exhaustive-deps

  const queueUpdate = useAnimationFrame();

  const bind = useGesture(
    {
      onWheel: ({ delta: [, dy] }) => {
        handleZoom(-dy * 0.001);
      },
      onDragStart: () => {
        setDragStartTime(performance.now());
      },
      onDrag: ({ delta: [dx, dy], timeStamp }) => {
        if (dragStartTime && timeStamp - dragStartTime > dragThreshold) {
          setIsDragging(true);
        }
        handlePan(dx, dy);
      },
      onDragEnd: () => {
        setIsDragging(false);
        setDragStartTime(null);
      },
    },
    {
      eventOptions: { passive: false },
    }
  );

  const handleZoom = useCallback(
    (zoomDelta) => {
      queueUpdate(() => {
        const nextZoom = calculateZoom(zoomDelta, zoomLevel, zoomMin, zoomMax);
        setZoomLevel(nextZoom);
      });
    },
    [zoomLevel, queueUpdate, setZoomLevel]
  );

  const handlePan = useCallback(
    (deltaX, deltaY) => {
      queueUpdate(() => {
        if (!mapRef.current) return;
        const mapRect = mapRef.current.getBoundingClientRect();
        const newOffset = calculatePan(deltaX, deltaY, panOffset, mapRect);
        setPanOffset(newOffset);
      });
    },
    [panOffset, queueUpdate, setPanOffset]
  );

  useEffect(() => {
    if (!wordList?.length || !mapRef.current) return;
    wordRefs.current = wordRefs.current.slice(0, wordList.length);

    const frame = requestAnimationFrame(() => {
      if (!mapRef.current) return;
      const {
        positions: newPositions,
        wordDimensions: newWordDimensions,
        edges: newEdges,
      } = calculateWordPositions(wordList, wordRefs, mapRef);

      if (newPositions.length) {
        updatePositionsAndDimensions(newPositions, newWordDimensions, newEdges);
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [wordList, updatePositionsAndDimensions]);

  // Fly to searched or quiz-advanced word once positions are computed
  useEffect(() => {
    if (!focusWordId || !wordList?.length || !positions?.length) return;
    const idx = wordList.findIndex((w) => w.id === focusWordId);
    if (idx === -1 || !positions[idx]) return;

    const targetWord = wordList[idx];
    const pos = positions[idx];
    setPanOffset({
      x: Math.round(-pos.centerX * zoomLevel),
      y: Math.round(-pos.centerY * zoomLevel),
    });

    const assoc = userWordAssociations[targetWord.id];
    const sticker = assoc?.emoji || '';
    const highlight = assoc?.highlightColor || '#ffffff';
    if (!assoc?.languageCodes?.includes(userLearningLanguage)) {
      updateUserWordAssociation(
        targetWord.id,
        sticker,
        highlight,
        userLearningLanguage
      );
    }

    setSelectedSticker(sticker);
    setSelectedHighlight(highlight);
    setSelectedWord(targetWord);
    setActiveContent(true);
    setFocusWordId(null);
  }, [
    focusWordId,
    wordList,
    positions,
    zoomLevel,
    userWordAssociations,
    userLearningLanguage,
    setPanOffset,
    setSelectedSticker,
    setSelectedHighlight,
    setSelectedWord,
    setActiveContent,
    setFocusWordId,
    updateUserWordAssociation,
  ]);

  if (error) {
    return (
      <div className="fixed inset-0 flex items-center justify-center text-rose-300">
        Error: {error}
      </div>
    );
  }

  const totalCount = wordList?.length || 0;
  const discoveredCount = (wordList || []).filter((w) =>
    userWordAssociations[w.id]?.languageCodes?.includes(userLearningLanguage)
  ).length;
  const masteredCount = (wordList || []).filter((w) =>
    userWordAssociations[w.id]?.masteredLanguages?.includes(userLearningLanguage)
  ).length;

  const mapWidth = parseInt(mapRef.current?.style?.width || '2000', 10) || 2000;
  const mapHeight = parseInt(mapRef.current?.style?.height || '1600', 10) || 1600;

  return (
    <>
      <div
        className="word-map celestial-backdrop text-white w-full h-dvh overflow-hidden fixed top-0 left-0 touch-none"
        style={{
          cursor: isDragging ? 'grabbing' : 'grab',
        }}
        {...bind()}
      >
        {isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-12 h-12 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="absolute left-1/2 top-1/2 transform-gpu -translate-x-1/2 -translate-y-1/2">
            <div
              ref={mapRef}
              className="relative will-change-transform"
              style={{
                transform: `translate3d(${panOffset.x}px, ${panOffset.y}px, 0) scale(${zoomLevel})`,
                transition: isDragging ? 'none' : 'transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* Constellation Lines */}
              {positions.length > 1 && (
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
                  viewBox={`${-mapWidth / 2} ${-mapHeight / 2} ${mapWidth} ${mapHeight}`}
                >
                  {edges.map(([i, j]) => {
                    const p1 = positions[i];
                    const p2 = positions[j];
                    if (!p1 || !p2) return null;
                    return (
                      <line
                        key={`${i}-${j}`}
                        x1={p1.centerX}
                        y1={p1.centerY}
                        x2={p2.centerX}
                        y2={p2.centerY}
                        stroke="rgba(165, 180, 252, 0.14)"
                        strokeWidth="1.5"
                        strokeDasharray="4 5"
                      />
                    );
                  })}
                </svg>
              )}

              {wordList?.map((word, index) => (
                <Word
                  key={word.id}
                  index={index}
                  word={word}
                  position={positions[index] || { centerX: 0, centerY: 0 }}
                  dimensions={wordDimensions[index] || { width: 150, height: 52 }}
                  ref={(el) => (wordRefs.current[index] = el)}
                />
              ))}
              <HoverMapPin />
              <MapPin />
            </div>
          </div>
        )}
      </div>

      {/* Bottom-left Map HUD: Constellation Stats + Zoom/Recenter */}
      <div className="fixed left-3 sm:left-5 bottom-4 z-20 flex flex-wrap items-center gap-2 pointer-events-auto">
        <div className="flex items-center gap-1 bg-[#261420]/85 backdrop-blur-xl border border-[#b07282]/30 rounded-2xl p-1 shadow-xl">
          <button
            type="button"
            onClick={() => handleZoom(-0.12)}
            aria-label="Zoom out"
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <FaMinus className="text-xs" />
          </button>
          <span className="font-mono text-[11px] text-slate-200 min-w-[3rem] text-center">
            {Math.round(zoomLevel * 100)}%
          </span>
          <button
            type="button"
            onClick={() => handleZoom(0.12)}
            aria-label="Zoom in"
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <FaPlus className="text-xs" />
          </button>
          <div className="w-px h-4 bg-white/15 mx-0.5" />
          <button
            type="button"
            onClick={recenterMap}
            title="Recenter constellation"
            className="p-2 rounded-xl text-indigo-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <FaCrosshairs className="text-xs" />
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-2.5 bg-[#0b1024]/85 backdrop-blur-xl border border-white/15 rounded-2xl px-3.5 py-2 text-xs text-slate-200 shadow-xl">
          <span>
            <strong className="text-white">{discoveredCount}</strong>/{totalCount} explored
          </span>
          <span className="text-white/20">·</span>
          <span className="text-emerald-300 font-semibold">
            ✓ {masteredCount} mastered
          </span>
        </div>
      </div>
    </>
  );
};

export default WordMap;
