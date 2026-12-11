import React from 'react';
import { useTranslation } from 'react-i18next';
import { FaCopy, FaCheck } from 'react-icons/fa6';
import AudioIcon from '../AudioIcon';
import { speakText } from '../../utils/speech';

const SessionJournal = ({ storyLog, showGlosses, copiedId, onCopy, onClear }) => {
  const { t } = useTranslation();
  if (!storyLog.length) return null;

  return (
    <section className="mt-12 pt-6 border-t border-white/10">
      <div className="flex items-end justify-between gap-3 mb-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-300/80">
            📖 {t('stream.journal')} · {storyLog.length}
          </p>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white mt-0.5">
            {t('stream.sessionStory', {
              count: storyLog.length,
              defaultValue: `Session Story (${storyLog.length})`,
            })}
          </h2>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <button
            type="button"
            onClick={() =>
              onCopy(
                storyLog
                  .slice()
                  .reverse()
                  .map((s) => s.text)
                  .join(' '),
                'story'
              )
            }
            className="inline-flex items-center gap-1.5 font-semibold text-amber-200 hover:text-white transition-colors"
          >
            {copiedId === 'story' ? <FaCheck className="text-emerald-300" /> : <FaCopy />}
            <span>{t('stream.copyStory', 'Copy Story')}</span>
          </button>
          <button
            type="button"
            onClick={onClear}
            className="text-slate-400 hover:text-white transition-colors"
          >
            {t('stream.clear', 'Clear')}
          </button>
        </div>
      </div>

      <div className="border-t border-white/10 divide-y divide-white/[0.08]">
        {storyLog.map((entry) => (
          <div
            key={entry.id}
            className="stream-fade-in flex items-center justify-between gap-4 py-3.5"
          >
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-bold text-white leading-snug">
                <span className="mr-2 opacity-90">{entry.icon}</span>
                {entry.text}
              </p>
              {showGlosses && entry.gloss && (
                <p className="text-xs text-slate-400 mt-0.5 truncate">{entry.gloss}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() =>
                speakText(entry.text, entry.lang, 1.0, {
                  playKey: `draft:story:${entry.id}`,
                })
              }
              className="p-2 rounded-lg text-amber-200/85 hover:text-amber-200 hover:bg-white/[0.07] shrink-0 transition-colors"
              title={t('stream.readAloud')}
            >
              <AudioIcon
                playKey={`draft:story:${entry.id}`}
                className="text-xs"
                loadingClassName="text-amber-300"
                playingClassName="text-amber-300"
              />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
};

export default SessionJournal;
