import React, { useState, useEffect, useRef } from 'react';
import StreamWordPill from './StreamWordPill';

/**
 * Renders a single row of StreamWordPills that:
 * - Sits calmly centered as a static single row when all pills fit inside the viewport (e.g. pronouns on desktop)
 * - Smoothly switches to an infinite flowing marquee row when pills overflow (e.g. mobile, time/manner clusters)
 *   or when `forceDrift` is true (open-class word rivers).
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
  const [overflows, setOverflows] = useState(false);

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

  if (!items.length) return null;

  const shouldFlow = forceDrift || overflows;

  // Build marquee loop items only when flowing
  let loopItems = [];
  let durationSec = 40;
  if (shouldFlow) {
    const minHalf = 14;
    const repeatTimes = Math.max(1, Math.ceil(minHalf / items.length));
    const half = [];
    for (let k = 0; k < repeatTimes; k += 1) {
      half.push(...items);
    }
    loopItems = [...half, ...half];
    durationSec = Math.max(36, half.length * 4.2 + (driftRight ? 4 : 0));
  }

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
          key={`${rowKey}_flow`}
          className={`stream-row-wrap stream-marquee-mask overflow-x-auto no-scrollbar pt-2 pb-1 ${
            isPaused ? 'stream-paused' : ''
          }`}
        >
          <div
            style={{ '--stream-duration': `${durationSec}s` }}
            className={`${
              driftRight ? 'stream-track-right' : 'stream-track-left'
            } gap-2.5 pr-2.5 items-center`}
          >
            {loopItems.map((opt, i) => (
              <StreamWordPill
                key={`${opt.key}_${i}`}
                step={step}
                option={opt}
                assoc={opt.wordId ? userWordAssociations?.[opt.wordId] : null}
                showGloss={showGloss}
                uiLang={uiLang}
                isSelected={chosenKey === opt.key}
                onSelectOption={onSelectOption}
                fadeDelayMs={i < items.length ? Math.min(i * 20, 160) : 0}
              />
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
