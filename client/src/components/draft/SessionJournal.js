import React from 'react';
import { useTranslation } from 'react-i18next';
import { FaCopy, FaCheck } from 'react-icons/fa6';
import AudioIcon from '../AudioIcon';
import { speakText } from '../../utils/speech';

const SessionJournal = ({ storyLog, showGlosses, copiedId, onCopy, onClear }) => {
  const { t } = useTranslation();
  if (!storyLog.length) return null;

  return (
    <section className="mt-10">
      <div
        className="relative rounded-xl overflow-hidden shadow-2xl shadow-black/50 border border-[#d6c9b0]/80 text-slate-900"
        style={{ backgroundColor: '#f7f1e3' }}
      >
        {/* Classic Notebook Red Vertical Margin Rule */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 left-10 w-[1.5px] bg-rose-400/45 hidden sm:block"
        />

        {/* Unlined Top Notebook Header Margin */}
        <div className="px-4 sm:pl-14 sm:pr-5 py-2.5 border-b border-blue-400/35 flex items-center justify-between gap-3 relative">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#7a2e46] font-extrabold">
              📖 {t('stream.journal')} · {storyLog.length}
            </span>
            <span className="hidden sm:inline text-slate-400">·</span>
            <h2 className="text-xs sm:text-sm font-bold tracking-tight text-slate-700 truncate">
              {t('stream.sessionStory', {
                count: storyLog.length,
                defaultValue: `Session Story (${storyLog.length})`,
              })}
            </h2>
          </div>

          <div className="flex items-center gap-2 text-xs shrink-0">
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
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/[0.07] hover:bg-slate-900/14 font-bold text-[#7a2e46] transition-colors active:scale-95"
            >
              {copiedId === 'story' ? (
                <FaCheck className="text-emerald-600" />
              ) : (
                <FaCopy className="text-[11px]" />
              )}
              <span>{t('stream.copyStory', 'Copy Story')}</span>
            </button>
            <button
              type="button"
              onClick={onClear}
              className="px-2 py-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-900/[0.06] font-semibold transition-colors"
            >
              {t('stream.clear', 'Clear')}
            </button>
          </div>
        </div>

        {/* Ruled Writing Area matching NotebookSheet (36px horizontal blue rules) */}
        <div
          className="px-4 sm:pl-14 sm:pr-5 relative"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to bottom, transparent 0px, transparent 35px, rgba(96, 134, 186, 0.25) 35px, rgba(96, 134, 186, 0.25) 36px)',
          }}
        >
          {storyLog.map((entry) => (
            <div
              key={entry.id}
              className="stream-fade-in flex items-start justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <p className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 leading-[36px] min-h-[36px]">
                  <span className="mr-2 opacity-90">{entry.icon}</span>
                  {entry.text}
                </p>
                {showGlosses && entry.gloss && (
                  <p className="text-xs sm:text-sm italic text-slate-600 leading-[36px] min-h-[36px] truncate">
                    {entry.gloss}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  speakText(entry.text, entry.lang, 1.0, {
                    playKey: `draft:story:${entry.id}`,
                  })
                }
                className="mt-1.5 p-1.5 rounded-lg bg-slate-900/[0.07] hover:bg-slate-900/14 text-[#7a2e46] shrink-0 transition-all active:scale-95"
                title={t('stream.readAloud')}
              >
                <AudioIcon
                  playKey={`draft:story:${entry.id}`}
                  className="text-xs"
                  loadingClassName="text-[#7a2e46]"
                  playingClassName="text-[#7a2e46]"
                />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default SessionJournal;
