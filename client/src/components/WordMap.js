import React, {
  useEffect,
  useLayoutEffect,
  useState,
  useRef,
  useCallback,
  useContext,
  useMemo,
} from 'react';
import gsap from 'gsap';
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
  computePanForSelectedWord,
} from '../utils/wordMapCalculations';
import { useTranslation } from 'react-i18next';
import { FaPlus, FaMinus, FaCrosshairs, FaRoute } from 'react-icons/fa6';
import {
  isWordMarked,
  isWordMastered,
  isWordDueForReview,
  getSrs,
} from '../utils/srs';

const WordMap = () => {
  const { t } = useTranslation();
  const { userWordAssociations, updateUserWordAssociation } = useAuth();
  const {
    isDragging,
    setIsDragging,
    partOfSpeech,
    cefrLevel,
    browseMode,
    setBrowseMode,
    selectedTheme,
    themeTier,
    markedFilter,
    setMarkedFilter,
    layoutMode,
    setLayoutMode,
    userLanguage,
    userLearningLanguage,
    zoomLevel,
    setZoomLevel,
    focusWordId,
    setFocusWordId,
    selectedWord,
    setSelectedWord,
    activeContent,
    setActiveContent,
    setSelectedSticker,
    setSelectedHighlight,
    setPinPosition,
    setShowEmojiPicker,
    setShowHighlightPicker,
  } = useContext(AppContext);

  const { panOffset, setPanOffset, recenterMap, setCurrentWordList } =
    useContext(WordMapContext);

  const wordRefs = useRef([]);
  const mapRef = useRef(null);
  const zoomMin = 0.42;
  const zoomMax = 1.25;
  const [dragStartTime, setDragStartTime] = useState(null);
  const dragThreshold = 90;

  // Re-evaluate "due for review" once a minute so stars light up on time
  const [nowTick, setNowTick] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  // Words due for spaced-repetition review in the active learning language (oldest first)
  const dueWordIds = useMemo(() => {
    return Object.entries(userWordAssociations || {})
      .filter(([, a]) => isWordDueForReview(a, userLearningLanguage, nowTick))
      .sort(
        ([, a], [, b]) =>
          (getSrs(a, userLearningLanguage)?.nextReviewAt || 0) -
          (getSrs(b, userLearningLanguage)?.nextReviewAt || 0)
      )
      .map(([id]) => Number(id));
  }, [userWordAssociations, userLearningLanguage, nowTick]);
  const dueCount = dueWordIds.length;

  // "My Words" constellation: only intentionally marked words (optionally due / mastered)
  const markedIds = useMemo(() => {
    if (browseMode !== 'marked') return null;
    if (markedFilter === 'due') return [...dueWordIds].sort((a, b) => a - b);
    return Object.entries(userWordAssociations || {})
      .filter(([, a]) =>
        markedFilter === 'mastered'
          ? isWordMastered(a, userLearningLanguage)
          : isWordMarked(a, userLearningLanguage)
      )
      .map(([id]) => Number(id))
      .sort((a, b) => a - b);
  }, [browseMode, markedFilter, dueWordIds, userWordAssociations, userLearningLanguage]);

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
    partOfSpeech,
    browseMode,
    selectedTheme,
    themeTier,
    layoutMode,
    markedIds
  );

  useEffect(() => {
    setCurrentWordList(wordList || []);
  }, [wordList, setCurrentWordList]);

  const focusWordIdRef = useRef(focusWordId);
  focusWordIdRef.current = focusWordId;

  // Recenter smoothly when constellation/theme/layout changes (unless flying to a specific word)
  useEffect(() => {
    if (!focusWordIdRef.current) {
      setPanOffset({ x: 0, y: 0 });
    }
  }, [
    cefrLevel,
    partOfSpeech,
    browseMode,
    selectedTheme,
    themeTier,
    markedFilter,
    layoutMode,
    userLanguage,
    userLearningLanguage,
    setPanOffset,
  ]);

  const startReview = useCallback(() => {
    if (!dueWordIds.length) return;
    setShowEmojiPicker(false);
    setShowHighlightPicker(false);
    setBrowseMode('marked');
    setMarkedFilter('due');
    const firstId = dueWordIds[0];
    setTimeout(() => setFocusWordId(firstId), 60);
  }, [
    dueWordIds,
    setShowEmojiPicker,
    setShowHighlightPicker,
    setBrowseMode,
    setMarkedFilter,
    setFocusWordId,
  ]);

  const queueUpdate = useAnimationFrame();

  const bind = useGesture(
    {
      onWheel: ({ delta: [, dy] }) => {
        handleZoom(-dy * 0.001);
      },
      onPinch: ({ delta: [dScale] }) => {
        handleZoom(dScale * 0.45);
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

  const prevCoordsRef = useRef(null);

  const switchLayoutMode = useCallback(
    (nextMode) => {
      if (nextMode === layoutMode) return;
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (!prefersReduced && wordList?.length && positions.length === wordList.length) {
        const coords = new Map();
        wordList.forEach((w, i) => {
          if (positions[i]) coords.set(w.id, { x: positions[i].centerX, y: positions[i].centerY });
        });
        prevCoordsRef.current = { targetMode: nextMode, coords };
      } else {
        prevCoordsRef.current = null;
      }
      setLayoutMode(nextMode);
    },
    [layoutMode, setLayoutMode, wordList, positions]
  );

  // Smoothly fly stars from Island ↔ Path using exact local map-space deltas (immune to svgBounds resize)
  useLayoutEffect(() => {
    const pending = prevCoordsRef.current;
    if (
      !pending ||
      pending.targetMode !== layoutMode ||
      !wordList?.length ||
      positions.length !== wordList.length
    ) {
      return;
    }

    // Ensure positions have actually updated for the new layout before consuming the saved coordinates
    let anyMoved = false;
    for (let i = 0; i < wordList.length; i++) {
      const oldPos = pending.coords.get(wordList[i].id);
      const newPos = positions[i];
      if (
        oldPos &&
        newPos &&
        (Math.abs(oldPos.x - newPos.centerX) > 1 || Math.abs(oldPos.y - newPos.centerY) > 1)
      ) {
        anyMoved = true;
        break;
      }
    }
    if (!anyMoved) return;

    prevCoordsRef.current = null;

    wordList.forEach((w, i) => {
      const el = wordRefs.current[i];
      const oldPos = pending.coords.get(w.id);
      const newPos = positions[i];
      if (!el || !oldPos || !newPos) return;

      const dx = oldPos.x - newPos.centerX;
      const dy = oldPos.y - newPos.centerY;
      gsap.killTweensOf(el);
      gsap.fromTo(
        el,
        { x: dx, y: dy, xPercent: -50, yPercent: -50 },
        {
          x: 0,
          y: 0,
          xPercent: -50,
          yPercent: -50,
          duration: 0.72,
          delay: Math.min(i * 0.003, 0.14),
          ease: 'power3.inOut',
          clearProps: 'transform',
        }
      );
    });
  }, [positions, layoutMode, wordList]);

  useEffect(() => {
    if (!wordList?.length || !mapRef.current) return;
    wordRefs.current = wordRefs.current.slice(0, wordList.length);

    const frame = requestAnimationFrame(() => {
      if (!mapRef.current) return;
      const {
        positions: newPositions,
        wordDimensions: newWordDimensions,
        edges: newEdges,
      } = calculateWordPositions(wordList, wordRefs, mapRef, layoutMode);

      if (newPositions.length) {
        updatePositionsAndDimensions(newPositions, newWordDimensions, newEdges);
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [wordList, layoutMode, updatePositionsAndDimensions]);

  const selectWordAtIndex = useCallback(
    (idx, centerAlways = false) => {
      if (!wordList?.[idx] || !positions?.[idx]) return;
      const targetWord = wordList[idx];
      const pos = positions[idx];
      const dims = wordDimensions?.[idx] || { width: 150, height: 52 };

      setShowEmojiPicker(false);
      setShowHighlightPicker(false);

      setPanOffset(
        computePanForSelectedWord(pos, zoomLevel, panOffset, centerAlways)
      );

      setPinPosition({
        x: `calc(50% + ${pos.centerX + (dims.width || 140) * 0.28}px)`,
        y: `calc(50% + ${pos.centerY - (dims.height || 50) * 0.24}px)`,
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
    },
    [
      wordList,
      positions,
      wordDimensions,
      zoomLevel,
      panOffset,
      userWordAssociations,
      userLearningLanguage,
      setShowEmojiPicker,
      setShowHighlightPicker,
      setPanOffset,
      setPinPosition,
      updateUserWordAssociation,
      setSelectedSticker,
      setSelectedHighlight,
      setSelectedWord,
      setActiveContent,
    ]
  );

  // Fly to searched, quiz-advanced, or "Wander Next" word once positions are computed
  useEffect(() => {
    if (!focusWordId || !wordList?.length || !positions?.length) return;
    const idx = wordList.findIndex((w) => w.id === focusWordId);
    if (idx !== -1 && positions[idx]) {
      selectWordAtIndex(idx, true);
      setFocusWordId(null);
      return;
    }

    // If the searched word is beyond the top-120 canvas slice, open its card directly
    const { getWordById } = require('../api/fetchWords');
    const directWord = getWordById(focusWordId, userLanguage, userLearningLanguage);
    if (directWord) {
      const assoc = userWordAssociations[directWord.id];
      setSelectedSticker(assoc?.emoji || '');
      setSelectedHighlight(assoc?.highlightColor || '#ffffff');
      setSelectedWord(directWord);
      setActiveContent(true);
    }
    setFocusWordId(null);
  }, [
    focusWordId,
    wordList,
    positions,
    selectWordAtIndex,
    setFocusWordId,
    userLanguage,
    userLearningLanguage,
    userWordAssociations,
    setSelectedSticker,
    setSelectedHighlight,
    setSelectedWord,
    setActiveContent,
  ]);

  // Directional Arrow Key Navigation across the Word Map!
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const dirMap = {
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
      };

      const dir = dirMap[e.key];
      if (!dir) return;
      if (!wordList?.length || !positions?.length) return;

      e.preventDefault();

      const currIdx =
        activeContent && selectedWord
          ? wordList.findIndex((w) => w.id === selectedWord.id)
          : -1;

      // If no word is selected yet, select the word nearest the current camera center
      if (currIdx === -1 || !positions[currIdx]) {
        const viewX = -panOffset.x / zoomLevel;
        const viewY = -panOffset.y / zoomLevel;
        let nearestIdx = 0;
        let bestDist = Infinity;
        positions.forEach((p, idx) => {
          if (!p) return;
          const d = Math.hypot(p.centerX - viewX, p.centerY - viewY);
          if (d < bestDist) {
            bestDist = d;
            nearestIdx = idx;
          }
        });
        selectWordAtIndex(nearestIdx, false);
        return;
      }

      const [ux, uy] = dir;
      const currPos = positions[currIdx];
      let bestIdx = -1;
      let bestScore = Infinity;

      for (let j = 0; j < positions.length; j++) {
        if (j === currIdx || !positions[j]) continue;
        const dx = positions[j].centerX - currPos.centerX;
        const dy = positions[j].centerY - currPos.centerY;
        const dist = Math.hypot(dx, dy);
        if (dist < 1) continue;

        const cosTheta = (dx * ux + dy * uy) / dist;
        if (cosTheta <= 0.24) continue;

        let score = dist / Math.pow(cosTheta, 1.65);
        // In Trail mode, gently favor the immediate next/previous stepping stone along the path
        if (layoutMode === 'trail' && Math.abs(j - currIdx) === 1) {
          score *= 0.72;
        }

        if (score < bestScore) {
          bestScore = score;
          bestIdx = j;
        }
      }

      // Fallback in Trail mode: ArrowDown/ArrowRight advances, ArrowUp/ArrowLeft steps back
      if (bestIdx === -1 && layoutMode === 'trail') {
        if ((e.key === 'ArrowDown' || e.key === 'ArrowRight') && currIdx + 1 < wordList.length) {
          bestIdx = currIdx + 1;
        } else if ((e.key === 'ArrowUp' || e.key === 'ArrowLeft') && currIdx - 1 >= 0) {
          bestIdx = currIdx - 1;
        }
      }

      if (bestIdx !== -1) {
        selectWordAtIndex(bestIdx, false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    wordList,
    positions,
    activeContent,
    selectedWord,
    panOffset,
    zoomLevel,
    layoutMode,
    selectWordAtIndex,
  ]);

  // Compute semantic discovery edges currently visible & nearby on the active map
  const { relatedIndexSet, activeSemanticPairs, selectedIdx } = useMemo(() => {
    if (!activeContent || !selectedWord || !wordList?.length) {
      return { relatedIndexSet: new Set(), activeSemanticPairs: [], selectedIdx: -1 };
    }
    const sIdx = wordList.findIndex((w) => w.id === selectedWord.id);
    const sPos = sIdx !== -1 ? positions[sIdx] : null;
    const relSet = new Set(selectedWord.relatedIds || []);
    const candidates = [];

    wordList.forEach((w, idx) => {
      if (idx === sIdx) return;
      const isDirect = relSet.has(w.id);
      const isReverse = (w.relatedIds || []).includes(selectedWord.id);
      if (!isDirect && !isReverse) return;

      const p = positions[idx];
      const dist =
        sPos && p ? Math.hypot(p.centerX - sPos.centerX, p.centerY - sPos.centerY) : 300;
      if (dist <= 640) {
        candidates.push({ idx, dist, priority: isDirect ? 0 : 1 });
      }
    });

    candidates.sort((a, b) => a.priority - b.priority || a.dist - b.dist);
    const top = candidates.slice(0, 5);
    const idxSet = new Set(top.map((c) => c.idx));
    const pairs = sIdx !== -1 ? top.map((c) => [sIdx, c.idx]) : [];

    // In Trail mode, also highlight the immediate next stone on the path!
    if (layoutMode === 'trail' && sIdx !== -1 && sIdx + 1 < wordList.length) {
      idxSet.add(sIdx + 1);
      if (!pairs.some(([, b]) => b === sIdx + 1)) {
        pairs.push([sIdx, sIdx + 1]);
      }
    }

    return { relatedIndexSet: idxSet, activeSemanticPairs: pairs, selectedIdx: sIdx };
  }, [activeContent, selectedWord, wordList, positions, layoutMode]);

  // Compute SVG coordinate bounds directly from positions so trails never clip
  const svgBounds = useMemo(() => {
    let maxX = 1000;
    let maxY = 800;
    positions.forEach((p) => {
      if (!p) return;
      maxX = Math.max(maxX, Math.abs(p.centerX) + 260);
      maxY = Math.max(maxY, Math.abs(p.centerY) + 220);
    });
    return { width: maxX * 2, height: maxY * 2 };
  }, [positions]);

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
                width: `${svgBounds.width}px`,
                height: `${svgBounds.height}px`,
                transform: `translate3d(${panOffset.x}px, ${panOffset.y}px, 0) scale(${zoomLevel})`,
                transition: isDragging ? 'none' : 'transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* Constellation Mesh / Serpentine Trail + Semantic Discovery Arcs */}
              {positions.length > 1 && (
                <svg
                  width={svgBounds.width}
                  height={svgBounds.height}
                  className="absolute top-0 left-0 pointer-events-none overflow-visible"
                  viewBox={`${-svgBounds.width / 2} ${-svgBounds.height / 2} ${svgBounds.width} ${svgBounds.height}`}
                >
                  {/* Base Constellation / Trail Lines */}
                  {edges.map(([i, j]) => {
                    const p1 = positions[i];
                    const p2 = positions[j];
                    if (!p1 || !p2) return null;
                    const isTrailStepFromSelected =
                      layoutMode === 'trail' &&
                      selectedIdx !== -1 &&
                      ((i === selectedIdx && j === selectedIdx + 1) ||
                        (i === selectedIdx - 1 && j === selectedIdx));

                    return (
                      <line
                        key={`${i}-${j}`}
                        x1={p1.centerX}
                        y1={p1.centerY}
                        x2={p2.centerX}
                        y2={p2.centerY}
                        stroke={
                          isTrailStepFromSelected
                            ? 'rgba(251, 191, 36, 0.72)'
                            : layoutMode === 'trail'
                            ? 'rgba(244, 180, 198, 0.36)'
                            : 'rgba(165, 180, 252, 0.14)'
                        }
                        strokeWidth={layoutMode === 'trail' ? '2.6' : '1.5'}
                        strokeDasharray={layoutMode === 'trail' ? '7 6' : '4 5'}
                      />
                    );
                  })}

                  {/* Glowing Semantic Discovery Lines ("Word Wanderer" connections!) */}
                  {activeSemanticPairs.map(([i, j]) => {
                    const p1 = positions[i];
                    const p2 = positions[j];
                    if (!p1 || !p2) return null;
                    const mx = (p1.centerX + p2.centerX) / 2;
                    const my = (p1.centerY + p2.centerY) / 2 - 26;
                    return (
                      <path
                        key={`sem-${i}-${j}`}
                        d={`M ${p1.centerX} ${p1.centerY} Q ${mx} ${my} ${p2.centerX} ${p2.centerY}`}
                        fill="none"
                        stroke="rgba(251, 191, 36, 0.68)"
                        strokeWidth="2.4"
                        strokeDasharray="5 4"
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
                  isTrailStart={layoutMode === 'trail' && index === 0}
                  isRelatedToSelected={relatedIndexSet.has(index)}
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

      {/* Friendly empty state for the "My Words" constellation */}
      {browseMode === 'marked' && !isLoading && totalCount === 0 && (
        <div className="fixed inset-0 z-20 flex items-center justify-center px-6 pointer-events-none">
          <div className="pointer-events-auto max-w-sm w-full text-center bg-[#261420]/90 backdrop-blur-2xl border border-[#b07282]/35 rounded-3xl px-6 py-7 shadow-2xl space-y-3">
            <div className="text-4xl">{markedFilter === 'due' ? '🌙' : '⭐'}</div>
            <h2 className="text-lg font-extrabold text-white">
              {markedFilter === 'due'
                ? t('saved.caughtUpTitle')
                : markedFilter === 'mastered'
                ? t('saved.emptyMasteredTitle')
                : t('saved.emptyTitle')}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {markedFilter === 'due' ? t('saved.caughtUpBody') : t('saved.emptyBody')}
            </p>
            <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
              {markedFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setMarkedFilter('all')}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors"
                >
                  ⭐ {t('saved.allMarked')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setBrowseMode('grammar')}
                className="px-3.5 py-2 rounded-xl bg-[#8a5663] hover:bg-[#a0677a] text-xs font-bold text-white transition-colors"
              >
                {t('menu.levelsMode')}
              </button>
              <button
                type="button"
                onClick={() => setBrowseMode('theme')}
                className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-xs font-bold text-slate-950 transition-colors"
              >
                🏷️ {t('menu.themesMode')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom-left Map HUD: Zoom/Recenter + Island/Trail Layout Toggle + Stats + Arrow Key Hint */}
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

        {/* Constellation Shape Toggle: Island vs Trail Path */}
        <div className="flex items-center bg-[#261420]/85 backdrop-blur-xl border border-[#b07282]/30 rounded-2xl p-1 text-xs font-semibold shadow-xl">
          <button
            type="button"
            onClick={() => switchLayoutMode('island')}
            title="Clustered Island constellation"
            className={`px-2.5 py-1.5 rounded-xl transition-colors ${
              layoutMode === 'island'
                ? 'bg-[#8a5663] text-white shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            ✦ {t('menu.island')}
          </button>
          <button
            type="button"
            onClick={() => switchLayoutMode('trail')}
            title="Swaying semantic Constellation Path"
            className={`px-2.5 py-1.5 rounded-xl transition-colors inline-flex items-center gap-1.5 ${
              layoutMode === 'trail'
                ? 'bg-amber-400 text-slate-950 font-bold shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <FaRoute className="text-[11px]" />
            {t('menu.trail')}
          </button>
        </div>

        {/* Spaced Repetition quick-launch */}
        {dueCount > 0 && !(browseMode === 'marked' && markedFilter === 'due') && (
          <button
            type="button"
            onClick={startReview}
            title={t('saved.reviewHint')}
            className="relative inline-flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-2xl px-3 py-2 text-xs font-extrabold shadow-xl shadow-amber-500/25 transition-colors"
          >
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-200 animate-ping" />
            ⏰ {t('saved.reviewDue')} ({dueCount})
          </button>
        )}

        <div className="hidden md:flex items-center gap-2.5 bg-[#0b1024]/85 backdrop-blur-xl border border-white/15 rounded-2xl px-3.5 py-2 text-xs text-slate-200 shadow-xl">
          <span>
            <strong className="text-white">{discoveredCount}</strong>/{totalCount} explored
          </span>
          <span className="text-white/20">·</span>
          <span className="text-emerald-300 font-semibold">
            ✓ {masteredCount} mastered
          </span>
          <span className="text-white/20 hidden lg:inline">·</span>
          <span className="text-slate-400 hidden lg:inline font-mono text-[11px]">
            ←↑↓→ hop
          </span>
        </div>
      </div>
    </>
  );
};

export default WordMap;
