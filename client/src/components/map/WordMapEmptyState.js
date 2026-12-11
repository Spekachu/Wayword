import React from 'react';
import { useTranslation } from 'react-i18next';

const WordMapEmptyState = React.memo(function WordMapEmptyState({
  markedFilter,
  setMarkedFilter,
  setBrowseMode,
}) {
  const { t } = useTranslation();

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center px-6 pointer-events-none">
      <div className="pointer-events-auto max-w-sm w-full text-center bg-[rgb(var(--ww-empty-bg)/0.9)] backdrop-blur-2xl border border-[rgb(var(--ww-border-dim)/0.35)] rounded-3xl px-6 py-7 shadow-2xl space-y-3">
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
            className="px-3.5 py-2 rounded-xl bg-[rgb(var(--ww-accent))] hover:bg-[rgb(var(--ww-accent-hover))] text-xs font-bold text-white transition-colors"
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
  );
});

export default WordMapEmptyState;
