import React, { useEffect, useState, useRef, useCallback, useContext, useMemo, lazy, Suspense } from 'react';
import Word from './Word';
import TrailheadSign from './map/TrailheadSign';
import WordMapEmptyState from './map/WordMapEmptyState';
import { AppContext } from '../contexts/AppContext';
import { WordMapContext } from '../contexts/WordMapContext';
import { useAuth } from '../contexts/AuthContext';
import { useNotification } from '../contexts/NotificationContext';
import { fetchWords, getConstellationPageInfo, PAGE_SIZE, THEMES } from '../api/fetchWords';
import { useGesture } from '@use-gesture/react';
import useWordListCache from '../utils/useWordListCache';
import MapPin from './MapPin';
import HoverMapPin from './HoverMapPin';
import ContinueFlag from './ContinueFlag';
import MapAmbientEffects from './MapAmbientEffects';
import {
  calculateWordPositions,
  calculateCompactWordPositions,
  calculateZoom,
  calculatePan,
  computePanForSelectedWord,
} from '../utils/wordMapCalculations';
import { useTranslation } from 'react-i18next';
import {
  FaPlus,
  FaMinus,
  FaCrosshairs,
  FaChevronLeft,
  FaChevronRight,
  FaCompress,
  FaFloppyDisk,
} from 'react-icons/fa6';
import {
  isWordMarked,
  isWordMastered,
  isWordDueForReview,
  getSrs,
  downloadTextFile,
  todayStamp,
} from '../utils/srs';

const BACKUP_META_KEY = 'wayword_lastBackupMeta';

const AlphabetModal = lazy(() =>
  import(/* webpackChunkName: "alphabet-chart" */ './AlphabetChart').then((m) => ({
    default: m.AlphabetModal,
  }))
);

const WanderIcon = ({ className = 'w-3.5 h-3.5' }) => (
  <svg
    viewBox="0 0 20 20"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Crossing shuffle-wander arrow path */}
    <path
      d="M2.5 14.5 C6.5 14.5, 8 5.5, 13.5 5.5 H17"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M14.2 2.8 L17.2 5.5 L14.2 8.2"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Secondary soft crossing trail */}
    <path
      d="M2.5 5.5 C5 5.5, 6.2 7.2, 7.4 9.1"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      opacity="0.55"
    />
    {/* Two tiny wandering footsteps stepping along the lower-right trail */}
    <ellipse cx="12" cy="14.2" rx="1.35" ry="2.05" transform="rotate(-24 12 14.2)" fill="currentColor" />
    <ellipse cx="16.1" cy="15.3" rx="1.35" ry="2.05" transform="rotate(14 16.1 15.3)" fill="currentColor" />
  </svg>
);

const WordMap = () => {
  const { t } = useTranslation();
  const { userWordAssociations, updateUserWordAssociation, exportProgressJson } = useAuth();
  const { addNotification } = useNotification();
  const {
    isDragging,
    setIsDragging,
    partOfSpeech,
    cefrLevel,
    browseMode,
    setBrowseMode,
    selectedTheme,
    setSelectedTheme,
    themeTier,
    setThemeTier,
    markedFilter,
    setMarkedFilter,
    colorScheme,
    userLanguage,
    userLearningLanguage,
    languagesVersion,
    interactionMode,
    setInteractionMode,
    zoomLevel,
    setZoomLevel,
    focusWordId,
    setFocusWordId,
    selectedWord,
    setSelectedWord,
    activeContent,
    setActiveContent,
    selectedSticker,
    setSelectedSticker,
    selectedSticker2,
    setSelectedSticker2,
    selectedHighlight,
    setSelectedHighlight,
    setPinPosition,
    setShowEmojiPicker,
    showHighlightPicker,
    setShowHighlightPicker,
    onboardingTips,
    dismissMapTip,
  } = useContext(AppContext);

  const {
    panOffset,
    setPanOffset,
    recenterMap,
    scheduleAutoPan,
    cancelAutoPan,
    setCurrentWordList,
  } = useContext(WordMapContext);

  const wordRefs = useRef([]);
  const mapRef = useRef(null);
  const mapContainerRef = useRef(null);
  const hoverPinRef = useRef(null);
  const livePanRef = useRef(panOffset);
  const liveZoomRef = useRef(zoomLevel);
  const cachedMapRectRef = useRef(null);
  const isGestureLiveRef = useRef(false);
  const isPinchingRef = useRef(false);
  const pinchCancelRef = useRef(null);
  if (!isGestureLiveRef.current) {
    livePanRef.current = panOffset;
    liveZoomRef.current = zoomLevel;
  }
  const [compactMode, setCompactMode] = useState(false);
  const [showAlphabetModal, setShowAlphabetModal] = useState(false);
  const alphabetLoadedRef = useRef(false);
  if (showAlphabetModal) alphabetLoadedRef.current = true;
  const [backupMeta, setBackupMeta] = useState(() => {
    try {
      const raw = localStorage.getItem(BACKUP_META_KEY);
      return raw ? JSON.parse(raw) : { count: 0, at: 0 };
    } catch {
      return { count: 0, at: 0 };
    }
  });
  const totalMarkedCount = useMemo(
    () =>
      Object.values(userWordAssociations || {}).filter((a) =>
        isWordMarked(a, userLearningLanguage)
      ).length,
    [userWordAssociations, userLearningLanguage]
  );
  const unsavedSinceBackup = Math.max(0, totalMarkedCount - (backupMeta.count || 0));

  const handleQuickBackup = useCallback(async () => {
    const payload = exportProgressJson();
    const jsonStr = JSON.stringify(payload, null, 2);
    const filename = `wayword-progress-${todayStamp()}.json`;
    let shared = false;
    try {
      const file = new File([jsonStr], filename, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Wayword Backup' });
        shared = true;
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
    if (!shared) {
      downloadTextFile(filename, jsonStr, 'application/json;charset=utf-8');
    }
    const nextMeta = { count: totalMarkedCount, at: Date.now() };
    setBackupMeta(nextMeta);
    try {
      localStorage.setItem(BACKUP_META_KEY, JSON.stringify(nextMeta));
    } catch {
      // ignore storage errors
    }
    addNotification(t('saved.exported'), 'success', 3500);
  }, [exportProgressJson, totalMarkedCount, addNotification, t]);
  const preCompactZoomRef = useRef(null);
  const zoomMin = compactMode ? 0.22 : 0.42;
  const zoomMax = 1.25;
  const dragStartTimeRef = useRef(null);
  const lastTrackpadWheelRef = useRef(0);
  const lastMouseWheelRef = useRef(0);
  const wheelTimerRef = useRef(null);
  const [isGestureActive, setIsGestureActive] = useState(false);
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

  // Session-stable Due trail snapshot: keeps answered words in place on the canvas
  // (clearing their ⏰ badge instead of shifting/re-rendering the trail) until you leave or reload.
  const isDueTrail = browseMode === 'marked' && markedFilter === 'due';
  const [dueSessionIds, setDueSessionIds] = useState(null);
  const prevDueCountRef = useRef(dueCount);

  useEffect(() => {
    if (!isDueTrail) {
      setDueSessionIds(null);
      return;
    }
    setDueSessionIds((prev) => {
      if (prev === null) {
        return [...dueWordIds].sort((a, b) => a - b);
      }
      // If any new words became due mid-session, append them without removing answered ones
      const existing = new Set(prev);
      const added = dueWordIds.filter((id) => !existing.has(id));
      if (!added.length) return prev;
      return [...prev, ...added].sort((a, b) => a - b);
    });
  }, [isDueTrail, dueWordIds, userLearningLanguage]);

  // Reset session snapshot if learning language changes while on Due trail
  useEffect(() => {
    setDueSessionIds(null);
  }, [userLearningLanguage]);

  // Celebrate when the last due word in the session is cleared
  useEffect(() => {
    if (isDueTrail && prevDueCountRef.current > 0 && dueCount === 0) {
      addNotification(`🌙 ${t('saved.caughtUpTitle', 'All caught up!')}`, 'success', 3500);
    }
    prevDueCountRef.current = dueCount;
  }, [isDueTrail, dueCount, addNotification, t]);

  // "My Words" constellation: only intentionally marked words (optionally due / mastered)
  const markedIds = useMemo(() => {
    if (browseMode !== 'marked') return null;
    if (markedFilter === 'due') {
      return dueSessionIds !== null ? dueSessionIds : [...dueWordIds].sort((a, b) => a - b);
    }
    return Object.entries(userWordAssociations || {})
      .filter(([, a]) =>
        markedFilter === 'mastered'
          ? isWordMastered(a, userLearningLanguage)
          : isWordMarked(a, userLearningLanguage)
      )
      .map(([id]) => Number(id))
      .sort((a, b) => a - b);
  }, [
    browseMode,
    markedFilter,
    dueSessionIds,
    dueWordIds,
    userWordAssociations,
    userLearningLanguage,
  ]);

  const focusWordIdRef = useRef(focusWordId);
  focusWordIdRef.current = focusWordId;

  const [page, setPage] = useState(1);

  const pageInfo = useMemo(() => {
    void languagesVersion;
    return getConstellationPageInfo(
      userLanguage,
      userLearningLanguage,
      cefrLevel,
      partOfSpeech,
      browseMode,
      selectedTheme,
      themeTier,
      markedIds,
      focusWordId
    );
  }, [
      userLanguage,
      userLearningLanguage,
      languagesVersion,
      cefrLevel,
      partOfSpeech,
      browseMode,
      selectedTheme,
      themeTier,
      markedIds,
      focusWordId,
    ]
  );
  const { totalPages, totalInBucket, pageOfFocusWord, bucketWordIds } = pageInfo;

  // Reset to page 1 when switching constellations (unless flying straight to a word on another page)
  useEffect(() => {
    if (!focusWordIdRef.current) {
      setPage(1);
    }
  }, [
    cefrLevel,
    partOfSpeech,
    browseMode,
    selectedTheme,
    themeTier,
    markedFilter,
    userLanguage,
    userLearningLanguage,
  ]);

  // Keep page within bounds if totalPages shrinks (e.g. unmarking saved words)
  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  // If Search or Wander Next targets a word on another page of this constellation, flip straight to its page!
  useEffect(() => {
    if (focusWordId && pageOfFocusWord && pageOfFocusWord !== page) {
      setPage(pageOfFocusWord);
    }
  }, [focusWordId, pageOfFocusWord, page]);

  const {
    data: wordList,
    positions,
    wordDimensions,
    edges,
    islandHalos,
    updatePositionsAndDimensions,
    injectWord,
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
    compactMode ? 'compact' : 'archipelago',
    markedIds,
    page
  );

  useEffect(() => {
    setCurrentWordList(wordList || []);
  }, [wordList, setCurrentWordList]);

  const needsInitialFrameRef = useRef(true);
  const prevPositionsRef = useRef(positions);

  // Flag a fresh camera frame whenever constellation/theme/layout/page changes
  useEffect(() => {
    if (!focusWordIdRef.current) {
      needsInitialFrameRef.current = true;
      prevPositionsRef.current = positions;
      if (window.innerWidth >= 640) {
        setPanOffset({ x: 0, y: 0 });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    cefrLevel,
    partOfSpeech,
    browseMode,
    selectedTheme,
    themeTier,
    markedFilter,
    compactMode,
    page,
    userLanguage,
    userLearningLanguage,
    setPanOffset,
  ]);

  const toggleCompactMode = useCallback(() => {
    cancelAutoPan();
    setCompactMode((prev) => {
      if (!prev) {
        preCompactZoomRef.current = zoomLevel;
        setActiveContent(false);
        setSelectedWord(null);
        setPinPosition(null);
        setShowEmojiPicker(false);
        setShowHighlightPicker(false);
        return true;
      }
      if (preCompactZoomRef.current != null) {
        setZoomLevel(Math.max(0.42, Math.min(zoomMax, preCompactZoomRef.current)));
      }
      return false;
    });
  }, [
    cancelAutoPan,
    zoomLevel,
    setActiveContent,
    setSelectedWord,
    setPinPosition,
    setShowEmojiPicker,
    setShowHighlightPicker,
    setZoomLevel,
  ]);

  const startReview = useCallback(() => {
    if (!dueWordIds.length) return;
    setShowEmojiPicker(false);
    setShowHighlightPicker(false);
    setBrowseMode('marked');
    setMarkedFilter('due');
    setInteractionMode('quiz');
    const firstId = dueWordIds[0];
    setTimeout(() => setFocusWordId(firstId), 60);
  }, [
    dueWordIds,
    setShowEmojiPicker,
    setShowHighlightPicker,
    setBrowseMode,
    setMarkedFilter,
    setInteractionMode,
    setFocusWordId,
  ]);

  const applyLiveTransform = useCallback((x, y, z) => {
    if (!mapRef.current) return;
    mapRef.current.style.transition = 'none';
    mapRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${z})`;
  }, []);

  const computeAnchoredZoomPan = useCallback((currentPan, prevZoom, nextZoom, clientX, clientY) => {
    if (!prevZoom || prevZoom === nextZoom) return currentPan;
    const rect = mapContainerRef.current?.getBoundingClientRect();
    const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const cy = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
    const fx = Number.isFinite(clientX) ? clientX : cx;
    const fy = Number.isFinite(clientY) ? clientY : cy;
    const dx = fx - cx;
    const dy = fy - cy;
    const ratio = nextZoom / prevZoom;
    return {
      x: currentPan.x * ratio + dx * (1 - ratio),
      y: currentPan.y * ratio + dy * (1 - ratio),
    };
  }, []);

  const handleZoom = useCallback(
    (zoomDelta) => {
      const prevZoom = liveZoomRef.current;
      const nextZoom = calculateZoom(zoomDelta, prevZoom, zoomMin, zoomMax);
      if (nextZoom === prevZoom) return;
      const nextPan = computeAnchoredZoomPan(livePanRef.current, prevZoom, nextZoom);
      liveZoomRef.current = nextZoom;
      livePanRef.current = nextPan;
      setZoomLevel(nextZoom);
      setPanOffset(nextPan);
    },
    [setZoomLevel, setPanOffset, zoomMin, computeAnchoredZoomPan]
  );

  const applyLivePan = useCallback(
    (deltaX, deltaY) => {
      if (!mapRef.current) return;
      if (!cachedMapRectRef.current) {
        cachedMapRectRef.current = mapRef.current.getBoundingClientRect();
      }
      const next = calculatePan(deltaX, deltaY, livePanRef.current, cachedMapRectRef.current);
      livePanRef.current = next;
      applyLiveTransform(next.x, next.y, liveZoomRef.current);
    },
    [applyLiveTransform]
  );

  const resetPinchState = useCallback(() => {
    if (pinchCancelRef.current) {
      const cancelFn = pinchCancelRef.current;
      pinchCancelRef.current = null;
      try {
        cancelFn();
      } catch {
        // ignore
      }
    }
    if (!isPinchingRef.current) return;
    isPinchingRef.current = false;
    isGestureLiveRef.current = false;
    cachedMapRectRef.current = null;
    if (mapRef.current) {
      mapRef.current.style.transition =
        'transform 1.05s cubic-bezier(0.45, 0, 0.2, 1)';
    }
    setZoomLevel(liveZoomRef.current);
    setPanOffset(livePanRef.current);
    setIsGestureActive(false);
  }, [setZoomLevel, setPanOffset]);

  useGesture(
    {
      onWheel: ({ delta: [dx, dy], event, pinching }) => {
        if (pinching || event.ctrlKey || event.metaKey) return;
        if (event.cancelable) event.preventDefault();
        if (dx === 0 && dy === 0) return;

        const now = performance.now();
        const inMouseWheelStream = now - lastMouseWheelRef.current < 320;
        const isClearlyTrackpad =
          !inMouseWheelStream &&
          (dx !== 0 ||
            (event.deltaMode === 0 && (!Number.isInteger(dy) || Math.abs(dy) < 40)));
        if (isClearlyTrackpad) {
          lastTrackpadWheelRef.current = now;
        }
        const inTrackpadStream = now - lastTrackpadWheelRef.current < 280;
        const isMouseWheel =
          !inTrackpadStream &&
          dx === 0 &&
          (inMouseWheelStream || event.deltaMode !== 0 || Math.abs(dy) >= 40);

        if (isMouseWheel) {
          lastMouseWheelRef.current = now;
          cancelAutoPan();
          isGestureLiveRef.current = true;
          const prevZoom = liveZoomRef.current;
          const zoomDelta = Math.max(-0.14, Math.min(0.14, -dy * 0.0008));
          const nextZoom = calculateZoom(zoomDelta, prevZoom, zoomMin, zoomMax);
          if (nextZoom !== prevZoom) {
            const nextPan = computeAnchoredZoomPan(
              livePanRef.current,
              prevZoom,
              nextZoom,
              event.clientX,
              event.clientY
            );
            liveZoomRef.current = nextZoom;
            livePanRef.current = nextPan;
            applyLiveTransform(nextPan.x, nextPan.y, nextZoom);
          }
          if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
          wheelTimerRef.current = setTimeout(() => {
            isGestureLiveRef.current = false;
            if (mapRef.current) {
              mapRef.current.style.transition =
                'transform 1.05s cubic-bezier(0.45, 0, 0.2, 1)';
            }
            setZoomLevel(liveZoomRef.current);
            setPanOffset(livePanRef.current);
            setIsGestureActive(false);
          }, 140);
        } else {
          cancelAutoPan();
          if (!isGestureLiveRef.current) {
            isGestureLiveRef.current = true;
            cachedMapRectRef.current = mapRef.current?.getBoundingClientRect() || null;
          }
          applyLivePan(-dx, -dy);
          if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
          wheelTimerRef.current = setTimeout(() => {
            isGestureLiveRef.current = false;
            cachedMapRectRef.current = null;
            if (mapRef.current) {
              mapRef.current.style.transition =
                'transform 1.05s cubic-bezier(0.45, 0, 0.2, 1)';
            }
            setPanOffset(livePanRef.current);
            setIsGestureActive(false);
          }, 120);
        }
      },
      onPinchStart: () => {
        cancelAutoPan();
        isPinchingRef.current = true;
        isGestureLiveRef.current = true;
        cachedMapRectRef.current = mapRef.current?.getBoundingClientRect() || null;
        setIsGestureActive(true);
      },
      onPinch: ({ delta: [dScale], origin, event, cancel }) => {
        pinchCancelRef.current = cancel;
        if (event?.touches && event.touches.length < 2) {
          resetPinchState();
          return;
        }
        if (event?.cancelable) event.preventDefault();
        const prevZoom = liveZoomRef.current;
        const nextZoom = calculateZoom(dScale * 0.55, prevZoom, zoomMin, zoomMax);
        if (nextZoom === prevZoom) return;
        const focalX = Array.isArray(origin) && Number.isFinite(origin[0]) ? origin[0] : event?.clientX;
        const focalY = Array.isArray(origin) && Number.isFinite(origin[1]) ? origin[1] : event?.clientY;
        const nextPan = computeAnchoredZoomPan(
          livePanRef.current,
          prevZoom,
          nextZoom,
          focalX,
          focalY
        );
        liveZoomRef.current = nextZoom;
        livePanRef.current = nextPan;
        applyLiveTransform(nextPan.x, nextPan.y, nextZoom);
      },
      onPinchEnd: () => {
        pinchCancelRef.current = null;
        isPinchingRef.current = false;
        isGestureLiveRef.current = false;
        cachedMapRectRef.current = null;
        if (mapRef.current) {
          mapRef.current.style.transition =
            'transform 1.05s cubic-bezier(0.45, 0, 0.2, 1)';
        }
        setZoomLevel(liveZoomRef.current);
        setPanOffset(livePanRef.current);
        setIsGestureActive(false);
      },
      onDrag: ({ active, last, tap, delta: [dx, dy], movement: [mx, my], timeStamp, pinching, event }) => {
        if (tap) return;
        if (pinching) {
          if (event?.touches && event.touches.length === 1) {
            resetPinchState();
          } else {
            return;
          }
        }
        if (active) {
          if (!isGestureLiveRef.current) {
            cancelAutoPan();
            dragStartTimeRef.current = timeStamp;
            isGestureLiveRef.current = true;
            cachedMapRectRef.current = mapRef.current?.getBoundingClientRect() || null;
          }
          const elapsed = dragStartTimeRef.current
            ? timeStamp - dragStartTimeRef.current
            : 0;
          if (!isDragging && (elapsed > dragThreshold || Math.hypot(mx, my) > 5)) {
            setIsDragging(true);
          }
          if (dx !== 0 || dy !== 0) {
            applyLivePan(dx, dy);
          }
        }
        if (last) {
          const wasLive = isGestureLiveRef.current;
          isGestureLiveRef.current = false;
          cachedMapRectRef.current = null;
          if (mapRef.current) {
            mapRef.current.style.transition =
              'transform 1.05s cubic-bezier(0.45, 0, 0.2, 1)';
          }
          if (wasLive) {
            setPanOffset(livePanRef.current);
          }
          setIsDragging(false);
          dragStartTimeRef.current = null;
        }
      },
    },
    {
      target: mapContainerRef,
      eventOptions: { passive: false },
      drag: { filterTaps: true, threshold: 3, pointer: { touch: true } },
      pinch: { threshold: 0.005, pointer: { touch: true } },
    }
  );

  useEffect(() => {
    if (activeContent) {
      resetPinchState();
    }
  }, [activeContent, resetPinchState]);

  useEffect(() => {
    const onBlur = () => resetPinchState();
    const onVisibilityChange = () => {
      if (document.hidden) resetPinchState();
    };
    const onTouchCancel = () => resetPinchState();
    const containerEl = mapContainerRef.current;
    const onTouchGuard = (e) => {
      if (isPinchingRef.current && e.touches && e.touches.length < 2) {
        resetPinchState();
      }
    };

    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('touchcancel', onTouchCancel);
    if (containerEl) {
      containerEl.addEventListener('touchstart', onTouchGuard, { passive: true });
      containerEl.addEventListener('touchend', onTouchGuard, { passive: true });
    }
    return () => {
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('touchcancel', onTouchCancel);
      if (containerEl) {
        containerEl.removeEventListener('touchstart', onTouchGuard);
        containerEl.removeEventListener('touchend', onTouchGuard);
      }
    };
  }, [resetPinchState]);

  useEffect(() => {
    return () => {
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!wordList?.length || !mapRef.current) return;
    wordRefs.current = wordRefs.current.slice(0, wordList.length);

    const frame = requestAnimationFrame(() => {
      if (!mapRef.current) return;
      const layoutFn = compactMode
        ? calculateCompactWordPositions
        : calculateWordPositions;
      const {
        positions: newPositions,
        wordDimensions: newWordDimensions,
        edges: newEdges,
        islandHalos: newIslandHalos,
      } = layoutFn(wordList, wordRefs, mapRef);

      if (newPositions.length) {
        updatePositionsAndDimensions(newPositions, newWordDimensions, newEdges, newIslandHalos);
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [wordList, compactMode, updatePositionsAndDimensions]);

  const highlightAutoOpenTimerRef = useRef(null);

  useEffect(() => {
    if (!activeContent && highlightAutoOpenTimerRef.current) {
      clearTimeout(highlightAutoOpenTimerRef.current);
      highlightAutoOpenTimerRef.current = null;
    }
  }, [activeContent]);

  useEffect(() => {
    return () => {
      if (highlightAutoOpenTimerRef.current) {
        clearTimeout(highlightAutoOpenTimerRef.current);
      }
    };
  }, []);

  const selectWordAtIndex = useCallback(
    (idx, centerAlways = false) => {
      if (!wordList?.[idx] || !positions?.[idx]) return;
      const targetWord = wordList[idx];
      const pos = positions[idx];
      const dims = wordDimensions?.[idx] || { width: 150, height: 52 };

      setShowEmojiPicker(false);

      const pinDelay = activeContent && selectedWord ? 400 : 240;
      setPinPosition({
        x: `calc(50% + ${pos.centerX + (dims.width || 140) * 0.28}px)`,
        y: `calc(50% + ${pos.centerY - (dims.height || 50) * 0.24}px)`,
      });

      scheduleAutoPan(
        (prevPan) => computePanForSelectedWord(pos, zoomLevel, prevPan, centerAlways),
        pinDelay
      );

      const assoc = userWordAssociations[targetWord.id];
      const sticker = assoc?.emoji || '';
      const sticker2 = assoc?.emoji2 || '';
      const highlight = assoc?.highlightColor || '#ffffff';
      const wordHasHighlight = Boolean(highlight && highlight !== '#ffffff');

      if (highlightAutoOpenTimerRef.current) {
        clearTimeout(highlightAutoOpenTimerRef.current);
        highlightAutoOpenTimerRef.current = null;
      }
      if (interactionMode === 'explore' && !wordHasHighlight) {
        if (activeContent && showHighlightPicker) {
          // Stay open seamlessly — HighlightPicker will play a gentle in-place staggered bounce
          setShowHighlightPicker(true);
        } else {
          setShowHighlightPicker(false);
          const autoOpenDelay = activeContent ? 120 : 280;
          highlightAutoOpenTimerRef.current = setTimeout(() => {
            highlightAutoOpenTimerRef.current = null;
            setShowHighlightPicker(true);
          }, autoOpenDelay);
        }
      } else {
        setShowHighlightPicker(false);
      }

      if (!assoc?.languageCodes?.includes(userLearningLanguage)) {
        updateUserWordAssociation(
          targetWord.id,
          sticker,
          highlight,
          userLearningLanguage,
          sticker2
        );
      }

      setSelectedSticker(sticker);
      setSelectedSticker2(sticker2);
      setSelectedHighlight(highlight);
      setSelectedWord(targetWord);
      setActiveContent(true);
    },
    [
      wordList,
      positions,
      wordDimensions,
      zoomLevel,
      activeContent,
      selectedWord,
      userWordAssociations,
      userLearningLanguage,
      interactionMode,
      showHighlightPicker,
      setShowEmojiPicker,
      setShowHighlightPicker,
      scheduleAutoPan,
      setPinPosition,
      updateUserWordAssociation,
      setSelectedSticker,
      setSelectedSticker2,
      setSelectedHighlight,
      setSelectedWord,
      setActiveContent,
    ]
  );

  // Fly to searched, quiz-advanced, or "Wander Next" word once the target constellation's positions are ready
  useEffect(() => {
    if (!focusWordId || isLoading || !wordList?.length || positions.length !== wordList.length) {
      return;
    }

    // If we just switched constellations, wait until wordList actually reflects the new filter
    if (
      browseMode === 'grammar' &&
      (wordList[0]?.level !== cefrLevel || wordList[0]?.partOfSpeech !== partOfSpeech)
    ) {
      return;
    }
    if (browseMode === 'theme' && !wordList[0]?.themes?.includes(selectedTheme)) {
      return;
    }

    if (pageOfFocusWord && page !== pageOfFocusWord) {
      return;
    }

    const idx = wordList.findIndex((w) => w.id === focusWordId);
    if (idx !== -1 && positions[idx]) {
      selectWordAtIndex(idx, true);
      setFocusWordId(null);
      return;
    }

    // If the searched / Wander Next word fell beyond the top-120 slice, inject it onto the canvas so we pan & pin it!
    const { getWordById } = require('../api/fetchWords');
    const directWord = getWordById(focusWordId, userLanguage, userLearningLanguage);
    if (directWord) {
      injectWord(directWord);
      return;
    }
    setFocusWordId(null);
  }, [
    focusWordId,
    isLoading,
    browseMode,
    cefrLevel,
    partOfSpeech,
    selectedTheme,
    wordList,
    positions,
    page,
    pageOfFocusWord,
    selectWordAtIndex,
    injectWord,
    setFocusWordId,
    userLanguage,
    userLearningLanguage,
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
        // Gently favor the immediate next/previous stepping stone along the Archipelago Path
        if (Math.abs(j - currIdx) === 1) {
          score *= 0.78;
        }

        if (score < bestScore) {
          bestScore = score;
          bestIdx = j;
        }
      }

      // Fallback along the Archipelago Path: ArrowDown/ArrowRight advances, ArrowUp/ArrowLeft steps back
      if (bestIdx === -1) {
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
    selectWordAtIndex,
  ]);

  // Compute SVG coordinate bounds + top-most star Y directly from positions so trails & watermark never clip
  const { svgBounds, topMostY } = useMemo(() => {
    let maxX = 1000;
    let maxY = 800;
    let minY = Infinity;
    positions.forEach((p) => {
      if (!p) return;
      maxX = Math.max(maxX, Math.abs(p.centerX) + 380);
      maxY = Math.max(maxY, Math.abs(p.centerY) + 320);
      if (p.centerY < minY) minY = p.centerY;
    });
    return {
      svgBounds: { width: maxX * 2, height: maxY * 2 },
      topMostY: Number.isFinite(minY) ? minY : 0,
    };
  }, [positions]);

  const watermarkY = topMostY - 330;

  // Compute up to two continue flags on this page:
  // 1) Earliest unexplored/unmarked word (when at least one word on this page is completed)
  // 2) Earliest unexplored/unmarked word after the last completed word (when the user skipped ahead)
  // Never shown on personal collection trails (Due, My Words, Mastered).
  const { firstUnmarkedIdx, afterLastUnmarkedIdx, continueFlagIndices } = useMemo(() => {
    if (!wordList?.length || browseMode === 'marked') {
      return { firstUnmarkedIdx: -1, afterLastUnmarkedIdx: -1, continueFlagIndices: [] };
    }

    const isCompleted = (w) => {
      const a = userWordAssociations[w.id];
      const exploredThisLang = Boolean(a?.languageCodes?.includes(userLearningLanguage));
      return exploredThisLang && isWordMarked(a, userLearningLanguage);
    };

    let firstUnmarked = -1;
    let lastCompleted = -1;

    for (let i = 0; i < wordList.length; i++) {
      if (isCompleted(wordList[i])) {
        lastCompleted = i;
      } else if (firstUnmarked === -1) {
        firstUnmarked = i;
      }
    }

    if (lastCompleted === -1 || firstUnmarked === -1) {
      return { firstUnmarkedIdx: -1, afterLastUnmarkedIdx: -1, continueFlagIndices: [] };
    }

    const afterLast =
      lastCompleted + 1 < wordList.length && lastCompleted + 1 !== firstUnmarked
        ? lastCompleted + 1
        : -1;

    const indices = [firstUnmarked];
    if (afterLast !== -1) indices.push(afterLast);

    return {
      firstUnmarkedIdx: firstUnmarked,
      afterLastUnmarkedIdx: afterLast,
      continueFlagIndices: indices,
    };
  }, [wordList, browseMode, userWordAssociations, userLearningLanguage]);

  const { listExploredCount, listMasteredCount } = useMemo(() => {
    const ids = bucketWordIds?.length ? bucketWordIds : (wordList || []).map((w) => w.id);
    let explored = 0;
    let mastered = 0;
    for (const id of ids) {
      const a = userWordAssociations[id];
      if (a?.languageCodes?.includes(userLearningLanguage)) explored += 1;
      if (isWordMastered(a, userLearningLanguage)) mastered += 1;
    }
    return { listExploredCount: explored, listMasteredCount: mastered };
  }, [bucketWordIds, wordList, userWordAssociations, userLearningLanguage]);

  const trailheadName = useMemo(() => {
    if (browseMode === 'marked') {
      if (markedFilter === 'due') return `⏰ ${t('saved.due')}`;
      if (markedFilter === 'mastered') return `✓ ${t('saved.mastered')}`;
      return `⭐ ${t('saved.allMarked')}`;
    }
    if (browseMode === 'theme') {
      const themeObj = THEMES.find((th) => th.id === selectedTheme);
      const tierSuffix =
        themeTier === 'starter'
          ? ' · A1–A2'
          : themeTier === 'mid'
          ? ' · B1–B2'
          : themeTier === 'advanced'
          ? ' · C1–C2'
          : '';
      return `${themeObj?.icon || '🏷️'} ${t(`themes.${selectedTheme}`)}${tierSuffix}`;
    }
    return `${cefrLevel.toUpperCase()} · ${t(`partOfSpeech.${partOfSpeech}`)}`;
  }, [browseMode, markedFilter, selectedTheme, themeTier, cefrLevel, partOfSpeech, t]);

  // Antique-map style "sea beast" margin illustrations built from the user's chosen emojis.
  // Uses up to 3 staggered columns on each side so illustrations stay aligned with actual progress
  // instead of stacking far below the words you've reached.
  const cartographicStickers = useMemo(() => {
    if (!wordList?.length || !positions?.length) return [];
    const placed = [];
    const seenEmoji = new Set();
    const COLS_PER_SIDE = 3;
    const COL_OFFSETS = [190, 385, 580];
    const COL_STAGGER_Y = [0, 75, -55];
    const MIN_GAP_Y = 230;

    // Track last placed Y in each (side, col) lane
    const laneLastY = {
      left: Array(COLS_PER_SIDE).fill(-Infinity),
      right: Array(COLS_PER_SIDE).fill(-Infinity),
    };
    let sideToggle = 0;

    for (let idx = 0; idx < wordList.length; idx++) {
      const w = wordList[idx];
      const pos = positions[idx];
      if (!pos) continue;
      const assoc = userWordAssociations[w.id];
      const emoji = assoc?.emoji || assoc?.emoji2;
      if (!emoji || seenEmoji.has(emoji)) continue;
      seenEmoji.add(emoji);

      const h = (w.id * 2654435761 + idx * 40503) >>> 0;
      const preferRight = sideToggle % 2 === 1;
      sideToggle += 1;

      const baseY = pos.centerY + ((h % 71) - 35);

      // Evaluate all 6 lanes (3 left, 3 right); prefer lanes that stay near baseY without drifting down,
      // breaking ties in favor of inner columns and the alternating preferred side.
      let bestLane = null;
      let bestScore = Infinity;

      for (let col = 0; col < COLS_PER_SIDE; col++) {
        for (const sideKey of preferRight ? ['right', 'left'] : ['left', 'right']) {
          const targetY = baseY + COL_STAGGER_Y[col];
          const minAllowedY = laneLastY[sideKey][col] + MIN_GAP_Y;
          const candidateY = Math.max(targetY, minAllowedY);
          const driftDown = Math.max(0, candidateY - targetY);
          const sidePenalty =
            (preferRight && sideKey === 'right') || (!preferRight && sideKey === 'left')
              ? 0
              : 18;
          // Strongly penalize downward drift past the word's row; mildly prefer inner columns when free
          const score = driftDown * 4 + col * 36 + sidePenalty;
          if (score < bestScore) {
            bestScore = score;
            bestLane = { sideKey, col, y: candidateY };
          }
        }
      }

      if (!bestLane) continue;
      const { sideKey, col, y } = bestLane;
      const side = sideKey === 'right' ? 1 : -1;
      laneLastY[sideKey][col] = y;

      // Keep each illustration cleanly in the open left/right ocean outside nearby words
      let localEdge = 0;
      for (let j = 0; j < positions.length; j++) {
        const p = positions[j];
        if (!p || Math.abs(p.centerY - y) > 250) continue;
        const halfW = (wordDimensions?.[j]?.width || 160) / 2;
        if (side === 1) {
          localEdge = Math.max(localEdge, p.centerX + halfW);
        } else {
          localEdge = Math.min(localEdge, p.centerX - halfW);
        }
      }

      const xJitter = ((h >>> 8) % 65) - 32;
      const marginOffset = COL_OFFSETS[col] + xJitter;
      const x = Math.round(localEdge + side * marginOffset);
      const sizePx = Math.max(88, 102 + ((h >>> 16) % 58) - col * 6);
      const rawRot = 10 + ((h >>> 22) % 20);
      const rotation = ((h >>> 27) & 1 ? 1 : -1) * rawRot;
      const opacity = Number(
        Math.max(0.05, 0.08 + ((h >>> 4) % 4) * 0.01 - col * 0.008).toFixed(3)
      );

      placed.push({
        key: `${w.id}-${emoji}`,
        emoji,
        x,
        y: Math.round(y),
        sizePx,
        rotation,
        opacity,
      });
    }

    return placed;
  }, [wordList, positions, wordDimensions, userWordAssociations]);

  const recenterCycleRef = useRef(0);

  const frameConstellationStart = useCallback(() => {
    if (!positions.length || !wordList?.length) {
      recenterMap();
      return;
    }

    if (compactMode) {
      let minX = -170;
      let maxX = 170;
      let minY = -90;
      let maxY = 90;
      positions.forEach((p, idx) => {
        if (!p) return;
        const dims = wordDimensions?.[idx] || { width: 160, height: 56 };
        minX = Math.min(minX, p.centerX - dims.width / 2);
        maxX = Math.max(maxX, p.centerX + dims.width / 2);
        minY = Math.min(minY, p.centerY - dims.height / 2);
        maxY = Math.max(maxY, p.centerY + dims.height / 2);
      });
      const contentW = Math.max(420, maxX - minX);
      const contentH = Math.max(340, maxY - minY);
      const fitZoomX = (window.innerWidth - 72) / contentW;
      const fitZoomY = (window.innerHeight - 196) / contentH;
      const targetZoom = Number(
        Math.max(0.22, Math.min(0.92, Math.min(fitZoomX, fitZoomY))).toFixed(2)
      );
      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;
      setZoomLevel(targetZoom);
      setPanOffset({
        x: Math.round(-centerX * targetZoom),
        y: Math.round(-centerY * targetZoom + 18),
      });
      return;
    }

    const primaryFlagIdx = continueFlagIndices[0];
    if (primaryFlagIdx != null && positions[primaryFlagIdx]) {
      const targetPos = positions[primaryFlagIdx];
      setPanOffset({
        x: Math.round(-targetPos.centerX * zoomLevel),
        y: Math.round(-targetPos.centerY * zoomLevel),
      });
      recenterCycleRef.current = continueFlagIndices.length > 1 ? 1 : 0;
      return;
    }

    if (window.innerWidth < 640) {
      const topEdgeY = watermarkY - 48;
      const panY = Math.max(
        0,
        Math.round(124 - window.innerHeight / 2 - topEdgeY * zoomLevel)
      );
      setPanOffset({ x: 0, y: panY });
    } else if (positions[0]) {
      const vh = window.innerHeight;
      const startTargetY = Math.max(290, vh * 0.38);
      setPanOffset({
        x: Math.round(-positions[0].centerX * zoomLevel),
        y: Math.round(startTargetY - vh / 2 - positions[0].centerY * zoomLevel),
      });
    } else {
      recenterMap();
    }
  }, [
    positions,
    wordList,
    wordDimensions,
    compactMode,
    continueFlagIndices,
    watermarkY,
    zoomLevel,
    setZoomLevel,
    setPanOffset,
    recenterMap,
  ]);

  const handleRecenter = useCallback(() => {
    if (compactMode || continueFlagIndices.length <= 1 || !positions.length) {
      frameConstellationStart();
      return;
    }

    const targets = continueFlagIndices
      .map((idx) => {
        const pos = positions[idx];
        if (!pos) return null;
        return {
          x: Math.round(-pos.centerX * zoomLevel),
          y: Math.round(-pos.centerY * zoomLevel),
        };
      })
      .filter(Boolean);

    if (targets.length <= 1) {
      frameConstellationStart();
      return;
    }

    // If currently centered near one of the continue flags, advance to the other
    const nearIdx = targets.findIndex(
      (pt) => Math.hypot(panOffset.x - pt.x, panOffset.y - pt.y) < 48
    );
    const nextSlot =
      nearIdx !== -1
        ? (nearIdx + 1) % targets.length
        : recenterCycleRef.current % targets.length;

    recenterCycleRef.current = (nextSlot + 1) % targets.length;
    setPanOffset(targets[nextSlot]);
  }, [
    compactMode,
    continueFlagIndices,
    positions,
    zoomLevel,
    panOffset,
    setPanOffset,
    frameConstellationStart,
  ]);

  // On mobile, start at the top of the Island/Path once the NEW positions arrive so the watermark is visible
  useEffect(() => {
    if (!needsInitialFrameRef.current || !positions.length || focusWordIdRef.current) {
      return;
    }
    // Wait until positions actually swapped to the newly selected layout/page
    if (positions === prevPositionsRef.current) {
      return;
    }
    prevPositionsRef.current = positions;
    needsInitialFrameRef.current = false;
    recenterCycleRef.current = 0;
    if (!activeContent) {
      frameConstellationStart();
    }
  }, [positions, activeContent, frameConstellationStart]);

  useEffect(() => {
    if (activeContent && !onboardingTips?.mapTipDismissed) {
      dismissMapTip();
    }
  }, [activeContent, onboardingTips?.mapTipDismissed, dismissMapTip]);

  // Single centralized pin-anchor & sticker/highlight sync for the selected word (runs 1x instead of 120x)
  useEffect(() => {
    if (!activeContent || !selectedWord) return;
    const idx = wordList?.findIndex((w) => w.id === selectedWord.id);
    if (idx === -1 || !positions?.[idx]) return;
    const pos = positions[idx];
    const dims = wordDimensions?.[idx] || { width: 140, height: 50 };
    setPinPosition({
      x: `calc(50% + ${pos.centerX + (dims.width || 140) * 0.28}px)`,
      y: `calc(50% + ${pos.centerY - (dims.height || 50) * 0.24}px)`,
    });
  }, [selectedWord, activeContent, wordList, positions, wordDimensions, setPinPosition]);

  useEffect(() => {
    if (!activeContent || !selectedWord) return;
    const assoc = userWordAssociations[selectedWord.id];
    const sticker = assoc?.emoji || '';
    const sticker2 = assoc?.emoji2 || '';
    const highlight = assoc?.highlightColor || '#ffffff';
    if (
      selectedSticker !== sticker ||
      selectedSticker2 !== sticker2 ||
      selectedHighlight !== highlight
    ) {
      updateUserWordAssociation(
        selectedWord.id,
        selectedSticker,
        selectedHighlight,
        userLearningLanguage,
        selectedSticker2
      );
    }
  }, [
    selectedWord,
    activeContent,
    selectedSticker,
    selectedSticker2,
    selectedHighlight,
    userWordAssociations,
    userLearningLanguage,
    updateUserWordAssociation,
  ]);

  // Keep latest handlers/state in a ref so memoized <Word /> callbacks never change identity
  const wordInteractionRef = useRef(null);
  wordInteractionRef.current = {
    isDragging,
    wordList,
    positions,
    wordDimensions,
    selectedWord,
    activeContent,
    selectWordAtIndex,
    cancelAutoPan,
    setShowEmojiPicker,
    setShowHighlightPicker,
    setActiveContent,
    setSelectedWord,
    setPinPosition,
  };

  const handleTapWord = useCallback((idx) => {
    const s = wordInteractionRef.current;
    if (!s || s.isDragging) return;
    const w = s.wordList?.[idx];
    if (!w) return;
    if (s.selectedWord?.id === w.id && s.activeContent) {
      s.cancelAutoPan();
      s.setShowEmojiPicker(false);
      s.setShowHighlightPicker(false);
      s.setActiveContent(false);
      s.setSelectedWord(null);
      s.setPinPosition(null);
      hoverPinRef.current?.hideImmediate();
      return;
    }
    s.selectWordAtIndex(idx, false);
  }, []);

  const handleHoverWord = useCallback((idx) => {
    const s = wordInteractionRef.current;
    if (!s) return;
    const pos = s.positions?.[idx];
    if (!pos) return;
    const dims = s.wordDimensions?.[idx] || { width: 140, height: 50 };
    hoverPinRef.current?.show({
      x: `calc(50% + ${pos.centerX + (dims.width || 140) * 0.28}px)`,
      y: `calc(50% + ${pos.centerY - (dims.height || 50) * 0.24}px)`,
    });
  }, []);

  const handleHoverEndWord = useCallback(() => {
    hoverPinRef.current?.hide();
  }, []);

  // Stable per-index ref setters so React.memo on <Word /> never invalidates on parent re-renders
  const wordRefSetters = useMemo(
    () =>
      (wordList || []).map((_, index) => (el) => {
        wordRefs.current[index] = el;
      }),
    [wordList]
  );

  const dueLabel = t('saved.dueNow');
  const masteredLabel = t('card.mastered');

  const totalCount = wordList?.length || 0;
  const { discoveredCount, masteredCount } = useMemo(() => {
    let discovered = 0;
    let mastered = 0;
    for (const w of wordList || []) {
      const a = userWordAssociations[w.id];
      if (a?.languageCodes?.includes(userLearningLanguage)) discovered++;
      if (a?.masteredLanguages?.includes(userLearningLanguage)) mastered++;
    }
    return { discoveredCount: discovered, masteredCount: mastered };
  }, [wordList, userWordAssociations, userLearningLanguage]);

  const cartographicLayer = useMemo(() => {
    if (compactMode || !cartographicStickers.length) return null;
    return cartographicStickers.map((item) => (
      <div
        key={`carto-${item.key}`}
        aria-hidden="true"
        className="absolute pointer-events-none select-none leading-none transition-opacity duration-700"
        style={{
          top: `calc(50% + ${item.y}px)`,
          left: `calc(50% + ${item.x}px)`,
          fontSize: `${item.sizePx}px`,
          opacity: item.opacity,
          transform: `translate(-50%, -50%) rotate(${item.rotation}deg)`,
          filter: 'saturate(0.72)',
        }}
      >
        {item.emoji}
      </div>
    ));
  }, [compactMode, cartographicStickers]);

  const constellationMesh = useMemo(() => {
    if (positions.length <= 1) return null;
    return (
      <svg
        width={svgBounds.width}
        height={svgBounds.height}
        className="absolute top-0 left-0 pointer-events-none overflow-visible"
        viewBox={`${-svgBounds.width / 2} ${-svgBounds.height / 2} ${svgBounds.width} ${svgBounds.height}`}
      >
        <defs>
          <radialGradient id="ww-island-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--ww-halo-inner)" />
            <stop offset="58%" stopColor="var(--ww-halo-mid)" />
            <stop offset="100%" stopColor="var(--ww-halo-outer)" />
          </radialGradient>
        </defs>

        {/* Soft radial nebula glow behind each multi-word mini-island */}
        {islandHalos?.map((h, idx) => (
          <ellipse
            key={`halo-${idx}`}
            cx={h.cx}
            cy={h.cy}
            rx={h.rx + 22}
            ry={h.ry + 18}
            fill="url(#ww-island-glow)"
          />
        ))}

        {/* Constellation threads within and between mini-islands */}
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
              stroke="var(--ww-edge-stroke)"
              strokeWidth="1.4"
              strokeDasharray="3 5"
            />
          );
        })}
      </svg>
    );
  }, [positions, svgBounds, islandHalos, edges]);

  if (error) {
    return (
      <div className="fixed inset-0 flex items-center justify-center text-rose-300">
        Error: {error}
      </div>
    );
  }

  return (
    <>
      <div
        ref={mapContainerRef}
        className={`word-map celestial-backdrop text-white w-full h-dvh overflow-hidden fixed top-0 left-0 touch-none select-none ${
          isDragging ? '[&_.word]:cursor-grabbing' : ''
        }`}
        style={{
          cursor: isDragging ? 'grabbing' : 'grab',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        }}
      >
        <MapAmbientEffects colorScheme={colorScheme} />

        {isLoading ? (
          <div key="map-loading" className="absolute inset-0 flex items-center justify-center">
            <div className="w-12 h-12 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div
            key="map-canvas"
            className="absolute left-1/2 top-1/2 transform-gpu -translate-x-1/2 -translate-y-1/2 z-[1]"
          >
            <div
              ref={mapRef}
              className="relative will-change-transform"
              style={{
                width: `${svgBounds.width}px`,
                height: `${svgBounds.height}px`,
                transform: `translate3d(${panOffset.x}px, ${panOffset.y}px, 0) scale(${zoomLevel})`,
                transition:
                  isDragging || isGestureActive
                    ? 'none'
                    : 'transform 1.05s cubic-bezier(0.45, 0, 0.2, 1)',
              }}
            >
              {/* Antique-map style "sea beast" margin illustrations from the user's chosen emojis */}
              {cartographicLayer}

              {/* Mobile-only celestial star-chart watermark engraved above the top of the constellation */}
              {!compactMode && positions.length > 0 && (
                <div
                  aria-hidden="true"
                  className="sm:hidden absolute left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-2.5 opacity-[0.14] pointer-events-none select-none"
                  style={{
                    top: `calc(50% + ${watermarkY}px)`,
                  }}
                >
                  <span className="font-pacifico text-[4.25rem] leading-none text-amber-50 px-4 tracking-normal whitespace-nowrap drop-shadow-[0_2px_0_rgba(0,0,0,0.45)]">
                    Wayword
                  </span>
                  <div className="flex items-center gap-3 w-48 text-amber-100">
                    <span className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-100" />
                    <span className="text-[11px] leading-none tracking-[0.35em]">✦</span>
                    <span className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-100" />
                  </div>
                </div>
              )}

              {/* Constellation Mesh / Serpentine Trail */}
              {constellationMesh}

              {/* Hiking Trailhead Signpost (above word #1 in Archipelago mode, dead-center in Compact mode) */}
              {positions[0] && wordList?.length > 0 && (
                <TrailheadSign
                  compactMode={compactMode}
                  firstPosition={positions[0]}
                  firstDimension={wordDimensions[0]}
                  trailheadName={trailheadName}
                  totalInBucket={totalInBucket}
                  totalCount={totalCount}
                  page={page}
                  totalPages={totalPages}
                  listExploredCount={listExploredCount}
                  listMasteredCount={listMasteredCount}
                />
              )}

              {wordList?.map((word, index) => (
                <Word
                  key={word.id}
                  word={word}
                  index={index}
                  position={positions[index]}
                  dimensions={wordDimensions[index]}
                  assoc={userWordAssociations[word.id]}
                  isSelected={activeContent && selectedWord?.id === word.id}
                  userLearningLanguage={userLearningLanguage}
                  dueLabel={dueLabel}
                  masteredLabel={masteredLabel}
                  onTapWord={handleTapWord}
                  onHoverWord={handleHoverWord}
                  onHoverEndWord={handleHoverEndWord}
                  ref={wordRefSetters[index]}
                />
              ))}
              <HoverMapPin ref={hoverPinRef} />
              <MapPin />
              <ContinueFlag
                targetX={
                  !compactMode && firstUnmarkedIdx >= 0 && positions[firstUnmarkedIdx]
                    ? positions[firstUnmarkedIdx].centerX -
                      (wordDimensions[firstUnmarkedIdx]?.width || 120) / 2 +
                      Math.min(34, (wordDimensions[firstUnmarkedIdx]?.width || 120) * 0.28)
                    : null
                }
                targetY={
                  !compactMode && firstUnmarkedIdx >= 0 && positions[firstUnmarkedIdx]
                    ? positions[firstUnmarkedIdx].centerY -
                      (wordDimensions[firstUnmarkedIdx]?.height || 56) / 2 +
                      13
                    : null
                }
                label={
                  !compactMode && firstUnmarkedIdx >= 0
                    ? t('trail.continueHere', {
                        number: (page - 1) * PAGE_SIZE + firstUnmarkedIdx + 1,
                        defaultValue: `Continue here (#${
                          (page - 1) * PAGE_SIZE + firstUnmarkedIdx + 1
                        })`,
                      })
                    : ''
                }
              />
              <ContinueFlag
                targetX={
                  !compactMode && afterLastUnmarkedIdx >= 0 && positions[afterLastUnmarkedIdx]
                    ? positions[afterLastUnmarkedIdx].centerX -
                      (wordDimensions[afterLastUnmarkedIdx]?.width || 120) / 2 +
                      Math.min(34, (wordDimensions[afterLastUnmarkedIdx]?.width || 120) * 0.28)
                    : null
                }
                targetY={
                  !compactMode && afterLastUnmarkedIdx >= 0 && positions[afterLastUnmarkedIdx]
                    ? positions[afterLastUnmarkedIdx].centerY -
                      (wordDimensions[afterLastUnmarkedIdx]?.height || 56) / 2 +
                      13
                    : null
                }
                label={
                  !compactMode && afterLastUnmarkedIdx >= 0
                    ? t('trail.continueHere', {
                        number: (page - 1) * PAGE_SIZE + afterLastUnmarkedIdx + 1,
                        defaultValue: `Continue here (#${
                          (page - 1) * PAGE_SIZE + afterLastUnmarkedIdx + 1
                        })`,
                      })
                    : ''
                }
              />
            </div>
          </div>
        )}
      </div>

      {/* Friendly empty state for the "My Words" constellation */}
      {browseMode === 'marked' && !isLoading && totalCount === 0 && (
        <WordMapEmptyState
          markedFilter={markedFilter}
          setMarkedFilter={setMarkedFilter}
          setBrowseMode={setBrowseMode}
        />
      )}

      {/* Bottom Map HUD Stack: Vertical Bottom-Right Rail on Mobile, Horizontal Bottom-Left Dock on Desktop */}
      <div
        className={`fixed right-[max(0.75rem,env(safe-area-inset-right))] lg:right-auto lg:left-5 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.1rem)] lg:bottom-4 z-20 flex flex-col items-end lg:items-start gap-2 pointer-events-none transition-all duration-200 ${
          activeContent
            ? 'opacity-0 translate-y-2 lg:opacity-100 lg:translate-y-0'
            : 'opacity-100 translate-y-0'
        }`}
      >
        {/* Step 1 Onboarding Tip (non-blocking banner/pill; auto-dismisses on first word tap or ×) */}
        {!onboardingTips?.mapTipDismissed && !activeContent && !isLoading && wordList?.length > 0 && (
          <div className="pointer-events-auto w-[calc(100vw-1.5rem)] lg:w-auto lg:max-w-2xl animate-in fade-in duration-300">
            <div className="flex items-center justify-between gap-2.5 px-3.5 sm:px-4 py-2 rounded-2xl sm:rounded-full bg-[rgb(var(--ww-card-bg)/0.95)] backdrop-blur-xl border border-amber-300/45 shadow-xl shadow-black/50 text-xs sm:text-[13px] text-amber-100">
              <div className="flex items-center gap-2 min-w-0">
                <span className="shrink-0">✨</span>
                <span className="font-medium leading-snug">{t('tips.mapTip')}</span>
              </div>
              <button
                type="button"
                onClick={dismissMapTip}
                aria-label={t('tips.dismiss')}
                className="px-1.5 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white text-[11px] font-bold transition-colors shrink-0"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Unified Frosted Glass Rail (vertical bottom-right on mobile, horizontal bottom-left on desktop) */}
        <div
          className={`flex flex-col-reverse lg:flex-row items-end lg:items-center gap-2 ${
            activeContent ? 'pointer-events-none lg:pointer-events-auto' : 'pointer-events-auto'
          }`}
        >
          <div className="inline-flex flex-col lg:flex-row items-center bg-gradient-to-b lg:bg-gradient-to-r from-[rgb(var(--ww-bar-from)/0.62)] via-[rgb(var(--ww-bar-via)/0.52)] to-[rgb(var(--ww-bar-to)/0.62)] backdrop-blur-xl border border-white/20 rounded-2xl p-1 shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
            {/* Desktop-only Zoom Controls (mobile touch uses anchored two-finger pinch) */}
            <div className="hidden lg:flex items-center gap-0.5 pr-1">
              <button
                type="button"
                onClick={() => handleZoom(-0.12)}
                aria-label={t('hud.zoomOut')}
                title={t('hud.zoomOut')}
                className="p-1.5 rounded-xl text-white/85 hover:text-white hover:bg-white/15 active:scale-95 transition-all"
              >
                <FaMinus className="text-xs" />
              </button>
              <span className="font-mono text-[11px] font-semibold text-white text-center min-w-[2.6rem]">
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                type="button"
                onClick={() => handleZoom(0.12)}
                aria-label={t('hud.zoomIn')}
                title={t('hud.zoomIn')}
                className="p-1.5 rounded-xl text-white/85 hover:text-white hover:bg-white/15 active:scale-95 transition-all"
              >
                <FaPlus className="text-xs" />
              </button>
            </div>

            {/* Primary Map Tools */}
            <div className="flex flex-col lg:flex-row items-center gap-0.5 lg:border-l lg:border-white/15 lg:pl-1">
              <button
                type="button"
                onClick={handleRecenter}
                title={t('hud.recenter')}
                aria-label={t('hud.recenter')}
                className="w-9 h-9 lg:w-auto lg:h-auto lg:px-2.5 lg:py-1.5 rounded-xl inline-flex items-center justify-center text-amber-200 hover:text-white hover:bg-white/10 active:scale-95 transition-all"
              >
                <FaCrosshairs className="text-[14px] lg:text-[13px]" />
              </button>

              <button
                type="button"
                onClick={toggleCompactMode}
                title={compactMode ? t('hud.compactExitTitle') : t('hud.compactTitle')}
                aria-label={compactMode ? t('hud.compactExitTitle') : t('hud.compactTitle')}
                className={`w-9 h-9 lg:w-auto lg:h-auto lg:px-2.5 lg:py-1.5 rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-bold active:scale-95 transition-all ${
                  compactMode
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-white/90 hover:text-white hover:bg-white/10'
                }`}
              >
                <FaCompress className="text-[13px] lg:text-[12px]" />
                <span className="hidden lg:inline">{t('hud.compact')}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAlphabetModal(true)}
                title={t('fieldGuide.title')}
                aria-label={t('fieldGuide.title')}
                className="w-9 h-9 lg:w-auto lg:h-auto lg:px-2.5 lg:py-1.5 rounded-xl inline-flex items-center justify-center text-xs font-extrabold text-amber-200 hover:text-white hover:bg-white/10 active:scale-95 transition-all"
              >
                {userLearningLanguage === 'ja' ? 'あ' : 'Aa'}
              </button>

              <button
                type="button"
                onClick={() => {
                  const pool = THEMES.filter(
                    (th) => !(browseMode === 'theme' && th.id === selectedTheme)
                  );
                  const next = pool[Math.floor(Math.random() * pool.length)] || THEMES[0];
                  setActiveContent(false);
                  setSelectedWord(null);
                  setPinPosition(null);
                  setPage(1);
                  setBrowseMode('theme');
                  setSelectedTheme(next.id);
                  setThemeTier('all');
                  setInteractionMode('explore');
                }}
                title={t('hud.wanderTitle')}
                aria-label={t('hud.wanderTitle')}
                className="w-9 h-9 lg:w-auto lg:h-auto lg:px-2.5 lg:py-1.5 rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-bold text-white/90 hover:text-amber-200 hover:bg-white/10 active:scale-95 transition-all"
              >
                <WanderIcon className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
                <span className="hidden lg:inline">{t('hud.wander')}</span>
              </button>

              {/* Smart Backup Nudge Icon (appears when >= 10 new personalized words since last backup) */}
              {unsavedSinceBackup >= 10 && (
                <button
                  type="button"
                  onClick={handleQuickBackup}
                  title={t('hud.saveBackupTitle', { count: unsavedSinceBackup })}
                  aria-label={t('hud.saveBackupTitle', { count: unsavedSinceBackup })}
                  className="relative w-9 h-9 lg:w-auto lg:h-auto lg:px-2.5 lg:py-1.5 rounded-xl inline-flex items-center justify-center text-amber-200 hover:text-white hover:bg-white/10 active:scale-95 transition-all"
                >
                  <span className="absolute top-1.5 right-1.5 lg:top-1 lg:right-1 w-2 h-2 rounded-full bg-amber-300 animate-pulse" />
                  <FaFloppyDisk className="text-[14px] lg:text-[13px]" />
                </button>
              )}
            </div>

            {/* Constellation Page Switcher (only shown for large buckets/themes > 120 words) */}
            {totalPages > 1 && (
              <div
                title={t('hud.pageCounterTitle', {
                  page,
                  total: totalPages,
                  words: totalInBucket,
                })}
                className="flex flex-col lg:flex-row items-center gap-0.5 border-t lg:border-t-0 lg:border-l border-white/15 pt-1 mt-0.5 lg:pt-0 lg:mt-0 lg:pl-1 lg:ml-0.5"
              >
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => {
                    setActiveContent(false);
                    setSelectedWord(null);
                    setPinPosition(null);
                    setPage((p) => Math.max(1, p - 1));
                  }}
                  aria-label="Previous page"
                  className={`p-1.5 rounded-xl active:scale-95 transition-all ${
                    page <= 1
                      ? 'text-white/30 cursor-not-allowed'
                      : 'text-white/90 hover:text-white hover:bg-white/15'
                  }`}
                >
                  <FaChevronLeft className="text-[11px] rotate-90 lg:rotate-0" />
                </button>
                <span className="font-mono text-[10px] lg:text-[11px] font-bold text-white px-0.5 lg:px-1 whitespace-nowrap">
                  {page}/{totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => {
                    setActiveContent(false);
                    setSelectedWord(null);
                    setPinPosition(null);
                    setPage((p) => Math.min(totalPages, p + 1));
                  }}
                  aria-label="Next page"
                  className={`p-1.5 rounded-xl active:scale-95 transition-all ${
                    page >= totalPages
                      ? 'text-white/30 cursor-not-allowed'
                      : 'text-white/90 hover:text-white hover:bg-white/15'
                  }`}
                >
                  <FaChevronRight className="text-[11px] rotate-90 lg:rotate-0" />
                </button>
              </div>
            )}
          </div>

          {/* Spaced Repetition quick-launch (compact chip above rail on mobile, labeled on desktop) */}
          {dueCount > 0 && !(browseMode === 'marked' && markedFilter === 'due') && (
            <button
              type="button"
              onClick={startReview}
              title={t('saved.reviewHint')}
              className="relative inline-flex items-center gap-1 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-2xl px-2.5 lg:px-3 py-2 text-xs font-extrabold shadow-xl shadow-amber-500/25 active:scale-95 transition-all shrink-0"
            >
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-100 animate-ping" />
              <span>⏰</span>
              <span className="hidden lg:inline">{t('saved.reviewDue')}</span>
              <span className="font-mono">{dueCount}</span>
            </button>
          )}

        <div className="hidden lg:flex items-center gap-2.5 bg-gradient-to-r from-[rgb(var(--ww-bar-from)/0.78)] via-[rgb(var(--ww-bar-via)/0.68)] to-[rgb(var(--ww-bar-to)/0.78)] backdrop-blur-xl border border-[rgb(var(--ww-border)/0.38)] rounded-2xl px-3.5 py-2 text-xs text-white/90 shadow-xl shadow-black/45">
          <span>
            <strong className="text-white">{discoveredCount}</strong>/{totalCount} {t('hud.explored')}
          </span>
          <span className="text-white/20">·</span>
          <span className="text-emerald-300 font-semibold">
            ✓ {masteredCount} {t('hud.mastered')}
          </span>
          <span className="text-white/20 hidden lg:inline">·</span>
          <span className="text-slate-400 hidden lg:inline font-mono text-[11px]">
            ←↑↓→ {t('hud.hop')}
          </span>
        </div>
        </div>
      </div>

      {(showAlphabetModal || alphabetLoadedRef.current) && (
        <Suspense fallback={null}>
          <AlphabetModal
            isOpen={showAlphabetModal}
            onClose={() => setShowAlphabetModal(false)}
            initialLang={userLearningLanguage}
          />
        </Suspense>
      )}
    </>
  );
};

export default WordMap;
