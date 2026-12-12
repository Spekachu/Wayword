import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from 'react';
import StreamWordPill from './StreamWordPill';

/**
 * Renders a single row of StreamWordPills that:
 * - Sits calmly centered as a static single row when all pills fit inside the viewport (e.g. pronouns on desktop)
 * - Smoothly switches to an infinite, bidirectionally swipeable/scrollable flowing river when pills overflow
 *   or when `forceDrift` is true (open-class word rivers).
 *
 * Uses native `scrollLeft` + a 3-copy seamless wrap with cached set width and zero layout-thrashing reads
 * during animation frames or scrolling.
 */
const AdaptiveFlowRow = React.memo(function AdaptiveFlowRow({
  items = [],
  step,
  rowKey,
  forceDrift = false,
  driftRight = false,
  isPaused = false,
  chosenKey = null,
  showGloss = true,
  uiLang = 'en',
  userWordAssociations = null,
  onSelectOption,
}) {
  const wrapRef = useRef(null);
  const staticRowRef = useRef(null);
  const scrollerRef = useRef(null);
  const setRef = useRef(null);

  const [overflows, setOverflows] = useState(false);

  // Cached metrics & interaction refs (zero layout reads during rAF / scroll)
  const setWidthRef = useRef(0);
  const repeatTimesRef = useRef(1);
  const isHoveredRef = useRef(false);
  const isTouchingRef = useRef(false);
  const userScrollCooldownRef = useRef(0);
  const isPausedRef = useRef(isPaused);
  const driftRightRef = useRef(driftRight);
  const programmaticScrollRef = useRef(false);
  const subPixelRef = useRef(0);

  isPausedRef.current = isPaused;
  driftRightRef.current = driftRight;

  const shouldFlow = forceDrift || overflows;

  // Build one base set wide enough to comfortably fill the screen, then render 3 identical copies
  // so scrollLeft always has a full copy to the LEFT and a full copy to the RIGHT for infinite swiping.
  const { baseSet, repeatTimes } = useMemo(() => {
    if (!shouldFlow || !items.length) return { baseSet: [], repeatTimes: 1 };
    const r = Math.max(1, Math.ceil(8 / items.length));
    const arr = [];
    for (let k = 0; k < r; k += 1) {
      arr.push(...items);
    }
    return { baseSet: arr, repeatTimes: r };
  }, [shouldFlow, items]);

  repeatTimesRef.current = repeatTimes;

  // Measure whether static pills fit on one line without creating a duplicate hidden DOM tree
  useLayoutEffect(() => {
    if (forceDrift) {
      setOverflows(true);
      return undefined;
    }

    const check = () => {
      if (!wrapRef.current) return;
      const available = wrapRef.current.clientWidth;
      if (!available) return;

      if (!overflows) {
        if (!staticRowRef.current) return;
        const needed = staticRowRef.current.scrollWidth;
        if (needed > available - 4) {
          setOverflows(true);
        }
      } else if (setRef.current) {
        const w = setRef.current.offsetWidth;
        setWidthRef.current = w;
        const singlePassWidth = w / (repeatTimesRef.current || 1);
        // Hysteresis margin (+32px) accounts for static row horizontal padding and prevents oscillation
        if (singlePassWidth > 0 && singlePassWidth + 32 <= available - 4) {
          setOverflows(false);
        }
      }
    };

    check();
    let ro = null;
    if (typeof ResizeObserver !== 'undefined' && wrapRef.current) {
      ro = new ResizeObserver(check);
      ro.observe(wrapRef.current);
      if (setRef.current) ro.observe(setRef.current);
    }
    window.addEventListener('resize', check);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', check);
    };
  }, [forceDrift, overflows, items.length, showGloss, rowKey]);

  // Keep scrollLeft wrapped cleanly inside the middle copy [0.4 * W, 1.6 * W) in BOTH directions
  // using cached setWidthRef (zero layout reads).
  const normalizeScroll = useCallback(() => {
    const scroller = scrollerRef.current;
    const setWidth = setWidthRef.current;
    if (!scroller || !setWidth || setWidth < 20) return;

    if (scroller.scrollLeft < setWidth * 0.4) {
      programmaticScrollRef.current = true;
      scroller.scrollLeft += setWidth;
    } else if (scroller.scrollLeft >= setWidth * 1.6) {
      programmaticScrollRef.current = true;
      scroller.scrollLeft -= setWidth;
    }
  }, []);

  // Measure copy width & center scrollLeft on middle copy synchronously before paint
  useLayoutEffect(() => {
    if (!shouldFlow || !items.length) return undefined;
    const scroller = scrollerRef.current;
    const firstSet = setRef.current;
    if (!scroller || !firstSet) return undefined;

    const syncWidth = (centerScroll = false) => {
      const w = firstSet.offsetWidth;
      if (w > 20) {
        setWidthRef.current = w;
        if (centerScroll) {
          programmaticScrollRef.current = true;
          scroller.scrollLeft = w;
        }
      }
    };

    syncWidth(true);
    const rafId = requestAnimationFrame(() => syncWidth(true));

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => syncWidth(false));
      ro.observe(firstSet);
    }

    return () => {
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
    };
  }, [shouldFlow, items.length, showGloss, rowKey]);

  // Run calm rAF auto-drift using cached setWidthRef (no forced reflow per frame)
  useEffect(() => {
    if (!shouldFlow || !items.length) return undefined;
    const scroller = scrollerRef.current;
    if (!scroller) return undefined;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = null;
    let lastTime = performance.now();
    const SPEED_PX_PER_SEC = 32;

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const userCoasting = now < userScrollCooldownRef.current;
      if (
        !prefersReducedMotion &&
        !isPausedRef.current &&
        !isHoveredRef.current &&
        !isTouchingRef.current &&
        !userCoasting &&
        scroller &&
        setWidthRef.current > 20
      ) {
        const delta = (driftRightRef.current ? -SPEED_PX_PER_SEC : SPEED_PX_PER_SEC) * dt;
        subPixelRef.current += delta;
        const wholePx = Math.trunc(subPixelRef.current);
        if (wholePx !== 0) {
          subPixelRef.current -= wholePx;
          programmaticScrollRef.current = true;
          scroller.scrollLeft += wholePx;
          normalizeScroll();
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [shouldFlow, items.length, rowKey, normalizeScroll]);

  const handleScroll = useCallback(() => {
    if (programmaticScrollRef.current) {
      programmaticScrollRef.current = false;
      return;
    }
    userScrollCooldownRef.current = performance.now() + 650;
    normalizeScroll();
  }, [normalizeScroll]);

  if (!items.length) return null;

  return (
    <div ref={wrapRef} className="relative w-full">
      {shouldFlow ? (
        <div
          ref={scrollerRef}
          key={`${rowKey}_flow`}
          onScroll={handleScroll}
          onMouseEnter={() => {
            isHoveredRef.current = true;
          }}
          onMouseLeave={() => {
            isHoveredRef.current = false;
          }}
          onTouchStart={() => {
            isTouchingRef.current = true;
          }}
          onTouchEnd={() => {
            isTouchingRef.current = false;
            userScrollCooldownRef.current = performance.now() + 700;
          }}
          onTouchCancel={() => {
            isTouchingRef.current = false;
          }}
          className="stream-row-wrap stream-marquee-mask overflow-x-auto no-scrollbar pt-1 pb-0.5"
        >
          <div className="flex w-max items-center">
            {[0, 1, 2].map((copyIdx) => (
              <div
                key={`copy_${copyIdx}`}
                ref={copyIdx === 0 ? setRef : null}
                className="flex items-center gap-2 pr-2 shrink-0"
              >
                {baseSet.map((opt, i) => (
                  <StreamWordPill
                    key={`${opt.key}_${copyIdx}_${i}`}
                    step={step}
                    option={opt}
                    assoc={opt.wordId ? userWordAssociations?.[opt.wordId] : null}
                    showGloss={showGloss}
                    uiLang={uiLang}
                    isSelected={chosenKey === opt.key}
                    onSelectOption={onSelectOption}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="w-full overflow-hidden">
          <div
            ref={staticRowRef}
            className="flex w-max mx-auto items-center gap-2 px-3 sm:px-4 pt-1 pb-0.5"
          >
            {items.map((opt) => (
              <StreamWordPill
                key={`${opt.key}_static`}
                step={step}
                option={opt}
                assoc={opt.wordId ? userWordAssociations?.[opt.wordId] : null}
                showGloss={showGloss}
                uiLang={uiLang}
                isSelected={chosenKey === opt.key}
                onSelectOption={onSelectOption}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
});

export default AdaptiveFlowRow;
