import React from 'react';
import { useTranslation } from 'react-i18next';
import { TrailFlagIcon } from '../Word';

const TrailheadSign = React.memo(function TrailheadSign({
  compactMode,
  firstPosition,
  firstDimension,
  trailheadName,
  totalInBucket,
  totalCount,
  page,
  totalPages,
  listExploredCount,
  listMasteredCount,
}) {
  const { t } = useTranslation();
  if (!firstPosition) return null;

  return (
    <div
      aria-label="Trailhead sign"
      className={`absolute flex flex-col items-center pointer-events-none select-none ${
        compactMode
          ? 'z-20 -translate-x-1/2 -translate-y-1/2'
          : 'z-10 -translate-x-1/2 -translate-y-full'
      }`}
      style={
        compactMode
          ? { top: '50%', left: '50%' }
          : {
              top: `calc(50% + ${
                firstPosition.centerY - (firstDimension?.height || 56) / 2 - 22
              }px)`,
              left: '50%',
            }
      }
    >
      <div className="relative bg-gradient-to-b from-[rgb(var(--ww-sign-from)/0.95)] to-[rgb(var(--ww-sign-to)/0.95)] backdrop-blur-md border-2 border-amber-300/50 rounded-2xl px-6 py-3.5 shadow-[0_14px_36px_rgba(0,0,0,0.52)] text-center min-w-[268px]">
        {/* Corner sign rivets */}
        <span className="absolute top-2 left-2 w-1.5 h-1.5 rounded-full bg-amber-300/50" />
        <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-amber-300/50" />
        <span className="absolute bottom-2 left-2 w-1.5 h-1.5 rounded-full bg-amber-300/50" />
        <span className="absolute bottom-2 right-2 w-1.5 h-1.5 rounded-full bg-amber-300/50" />

        <div className="inline-flex items-center justify-center gap-2 text-lg font-extrabold text-amber-100 tracking-wide whitespace-nowrap">
          <TrailFlagIcon className="w-5 h-5 text-amber-300 shrink-0" />
          <span>{trailheadName}</span>
        </div>

        <div className="h-px bg-amber-200/25 my-2" />

        <div className="flex items-center justify-center gap-2.5 text-sm font-semibold text-slate-200/90 whitespace-nowrap">
          <span>{t('trail.wordsCount', { count: totalInBucket || totalCount })}</span>
          <span className="text-white/25">·</span>
          <span>
            {totalPages > 1
              ? t('trail.pageOf', { page, total: totalPages })
              : t('trail.onePage')}
          </span>
        </div>

        <div className="flex items-center justify-center gap-2.5 text-sm font-semibold mt-1 whitespace-nowrap">
          <span className="text-amber-200/95">
            {listExploredCount} {t('hud.explored')}
          </span>
          <span className="text-white/25">·</span>
          <span className="text-emerald-300">
            ✓ {listMasteredCount} {t('hud.mastered')}
          </span>
        </div>
      </div>
      {/* Longer wooden fence post (only in Archipelago Path mode) */}
      {!compactMode && (
        <div className="w-2.5 h-9 bg-gradient-to-b from-amber-300/65 via-amber-400/40 to-amber-600/15 rounded-b-sm shadow-sm" />
      )}
    </div>
  );
});

export default TrailheadSign;
