import React from 'react';
import { useTranslation } from 'react-i18next';
import { SRS_LADDER_DAYS } from '../../utils/srs';

/**
 * Spaced repetition recall rating bar (Again / Good / Easy).
 * Shown after active recall when reviewing due words, with a smart pre-highlighted default.
 */
const SrsRatingBar = ({ srs, recommendedRating = 'good', onRate }) => {
  const { t } = useTranslation();
  const reps = srs?.repetitions || 0;

  const buttons = [
    {
      id: 'again',
      label: t('saved.again'),
      interval: '10m',
      base: 'bg-rose-500/20 hover:bg-rose-500/30 border-rose-400/40 text-rose-100',
      activeRing: 'ring-2 ring-rose-300 bg-rose-500/35 border-rose-300',
      sub: 'text-rose-200/80',
    },
    {
      id: 'good',
      label: t('saved.good'),
      interval: `${SRS_LADDER_DAYS[Math.min(reps, SRS_LADDER_DAYS.length - 1)]}d`,
      base: 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/40 text-emerald-100',
      activeRing: 'ring-2 ring-emerald-300 bg-emerald-500/35 border-emerald-300',
      sub: 'text-emerald-200/80',
    },
    {
      id: 'easy',
      label: t('saved.easy'),
      interval: `${SRS_LADDER_DAYS[Math.min(reps + 1, SRS_LADDER_DAYS.length - 1)]}d`,
      base: 'bg-sky-500/20 hover:bg-sky-500/30 border-sky-400/40 text-sky-100',
      activeRing: 'ring-2 ring-sky-300 bg-sky-500/35 border-sky-300',
      sub: 'text-sky-200/80',
    },
  ];

  return (
    <div className="rounded-2xl bg-amber-400/10 border border-amber-300/35 px-3 py-2.5 space-y-2">
      <p className="text-[11px] font-bold uppercase tracking-wider text-amber-200">
        ⏰ {t('saved.dueNow')} · {t('saved.howWell')}
      </p>
      <div className="grid grid-cols-3 gap-1.5">
        {buttons.map((b) => {
          const isRec = recommendedRating === b.id;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => onRate(b.id)}
              className={`py-2 rounded-xl border text-xs font-bold transition-all ${b.base} ${
                isRec ? b.activeRing : ''
              }`}
            >
              <span>
                {b.label}
                {isRec && <span className="ml-1 opacity-80">↵</span>}
              </span>
              <span className={`block text-[10px] font-normal ${b.sub}`}>
                {b.interval}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SrsRatingBar;
