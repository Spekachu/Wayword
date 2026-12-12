import React, { useState, useEffect, useRef, useCallback } from 'react';
import StreamWordPill from './StreamWordPill';

/**
 * Renders a single row of StreamWordPills that:
 * - Sits calmly centered as a static single row when all pills fit inside the viewport (e.g. pronouns on desktop)
 * - Smoothly switches to an infinite, bidirectionally swipeable/scrollable flowing river when pills overflow
 *   or when `forceDrift` is true (open-class word rivers).
 *
 * Uses native `scrollLeft` + a 3-copy seamless wrap instead of CSS `translate3d`, so users can
 * swipe/scroll freely both LEFT and RIGHT at any time with native touch momentum and resume drifting
 * from wherever they stopped.
 */
const AdaptiveFlowRow = ({
  items = [],
  step,
  rowKey,
  label = '',
  forceDrift = false,
  driftRight = false,
  isPaused = false,
  chosenKey = null,
  showGloss = true,
  uiLang = 'en',
  userWordAssociations = null,
  onSelectOption,
}) => {
  const wrapRef = useRef(null);
  const measureRef = useRef(null);
  const scrollerRef = useRef(null);
  const setRef = useRef(null);

  const [overflows, setOverflows] = useState(false);

  // Interaction refs so rAF auto-drift pauses while hovering, touching, or coasting from a swipe
  const isHoveredRef = useRef(false);
  const isTouchingRef = useRef(false);
  const userScrollCooldownRef = useRef(0);
  const isPausedRef = useRef(isPaused);
  const driftRightRef = useRef(driftRight);
  const programmaticScrollRef = useRef(false);
  const subPixelRef = useRef(0);

  isPausedRef.current = isPaused;
  driftRightRef.current = driftRight;

  // Detect whether items overflow container width (only needed when !forceDrift)
  useEffect(() => {
    if (forceDrift) {
      setOverflows(true);
      return undefined;
    }
    const check = () => {
      if (!wrapRef.current || !measureRef.current) return;
      const available = wrapRef.current.clientWidth;
      const needed = measureRef.current.scrollWidth;
      setOverflows(needed > available - 4);
    };
    check();
    const raf = requestAnimationFrame(check);
    let ro = null;
    if (typeof ResizeObserver !== 'undefined' && wrapRef.current) {
      ro = new ResizeObserver(check);
      ro.observe(wrapRef.current);
    }
    window.addEventListener('resize', check);
    return () => {
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', check);
    };
  }, [forceDrift, items.length, showGloss, rowKey]);

  const shouldFlow = forceDrift || overflows;

  // Build one base set wide enough to comfortably fill any screen, then render 3 identical copies
  // so scrollLeft always has a full copy to the LEFT and a full copy to the RIGHT for infinite swiping!
  let baseSet = [];
  if (shouldFlow && items.length > 0) {
    const minItems = 12;
    const repeatTimes = Math.max(1, Math.ceil(minItems / items.length));
    for (let k = 0; k < repeatTimes; k += 1) {
      baseSet.push(...items);
    }
  }

  // Keep scrollLeft wrapped cleanly inside the middle copy [0.5 * W, 1.5 * W) in BOTH directions
  const normalizeScroll = useCallback(() => {
    const scroller = scrollerRef.current;
    const firstSet = setRef.current;
    if (!scroller || !firstSet) return;
    const setWidth = firstSet.offsetWidth;
    if (!setWidth || setWidth < 20) return;

    if (scroller.scrollLeft < setWidth * 0.4) {
      programmaticScrollRef.current = true;
      scroller.scrollLeft += setWidth;
    } else if (scroller.scrollLeft >= setWidth * 1.6) {
      programmaticScrollRef.current = true;
      scroller.scrollLeft -= setWidth;
    }
  }, []);

  // Initialize scrollLeft to the middle copy + run calm rAF auto-drift
  useEffect(() => {
    if (!shouldFlow || !items.length) return undefined;
    const scroller = scrollerRef.current;
    const firstSet = setRef.current;
    if (!scroller || !firstSet) return undefined;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const initScroll = () => {
      const w = firstSet.offsetWidth;
      if (w > 20) {
        programmaticScrollRef.current = true;
        scroller.scrollLeft = w;
      }
    };
    initScroll();
    const initRaf = requestAnimationFrame(initScroll);

    let rafId = null;
    let lastTime = performance.now();
    // Calm river drift speed (~32 px/sec)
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
        firstSet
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
      cancelAnimationFrame(initRaf);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [shouldFlow, items.length, rowKey, normalizeScroll]);

  const handleScroll = useCallback(() => {
    if (programmaticScrollRef.current) {
      programmaticScrollRef.current = false;
      return;
    }
    // User is actively swiping / wheel-scrolling: wrap seamlessly & pause auto-drift briefly
    userScrollCooldownRef.current = performance.now() + 650;
    normalizeScroll();
  }, [normalizeScroll]);

  if (!items.length) return null;

  return (
    <div ref={wrapRef} className="relative w-full">
      {label && (
        <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-slate-400/75 text-center mb-0.5">
          {label}
        </p>
      )}

      {/* Hidden single-line width probe so we know accurately whether pills fit without flowing */}
      {!forceDrift && (
        <div
          ref={measureRef}
          aria-hidden="true"
          className="pointer-events-none invisible absolute top-0 left-0 flex items-center gap-2 px-4 whitespace-nowrap"
        >
          {items.map((opt) => (
            <div key={`m_${opt.key}`} className="shrink-0">
              <StreamWordPill
                step={step}
                option={opt}
                assoc={opt.wordId ? userWordAssociations?.[opt.wordId] : null}
                showGloss={showGloss}
                uiLang={uiLang}
                isSelected={false}
                onSelectOption={() => {}}
                fadeDelayMs={0}
              />
            </div>
          ))}
        </div>
      )}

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
          className="stream-row-wrap stream-marquee-mask overflow-x-auto no-scrollbar pt-2 pb-1"
        >
          <div className="flex w-max items-center">
            {[0, 1, 2].map((copyIdx) => (
              <div
                key={`copy_${copyIdx}`}
                ref={copyIdx === 0 ? setRef : null}
                className="flex items-center gap-2.5 pr-2.5 shrink-0"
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
                    fadeDelayMs={copyIdx === 1 && i < items.length ? Math.min(i * 18, 140) : 0}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-2 px-3 sm:px-4 pt-1.5 pb-1">
          {items.map((opt, idx) => (
            <StreamWordPill
              key={`${opt.key}_static`}
              step={step}
              option={opt}
              assoc={opt.wordId ? userWordAssociations?.[opt.wordId] : null}
              showGloss={showGloss}
              uiLang={uiLang}
              isSelected={chosenKey === opt.key}
              onSelectOption={onSelectOption}
              fadeDelayMs={Math.min(idx * 20, 160)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default AdaptiveFlowRow;
