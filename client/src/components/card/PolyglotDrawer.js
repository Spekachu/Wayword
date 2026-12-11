import React from 'react';
import { useTranslation } from 'react-i18next';
import { getAllLanguagesForWord } from '../../api/fetchWords';
import AudioIcon from '../AudioIcon';

const LANG_META = [
  { code: 'en', flag: '🇬🇧', label: 'EN' },
  { code: 'de', flag: '🇦🇹', label: 'DE' },
  { code: 'fr', flag: '🇫🇷', label: 'FR' },
  { code: 'es', flag: '🇪🇸', label: 'ES' },
  { code: 'it', flag: '🇮🇹', label: 'IT' },
  { code: 'pt', flag: '🇵🇹', label: 'PT' },
  { code: 'ja', flag: '🇯🇵', label: 'JA' },
];

const PolyglotDrawer = React.memo(function PolyglotDrawer({
  wordId,
  showPolyglot,
  setShowPolyglot,
  polyglotLoading,
  polyglotReady,
  playPronunciation,
}) {
  const { t } = useTranslation();

  return (
    <div className="space-y-3.5">
      <div className="pt-2 border-t border-white/10">
        <button
          type="button"
          onClick={() => setShowPolyglot((v) => !v)}
          className="w-full flex items-center justify-between text-xs font-semibold text-slate-300 hover:text-white transition-colors"
        >
          <span>🌍 {t('card.otherLanguages')}</span>
          <span className="text-[11px] text-indigo-300">
            {showPolyglot ? t('card.hide') : t('card.show')}
          </span>
        </button>

        {showPolyglot && (
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {polyglotLoading && !polyglotReady ? (
              <div className="col-span-2 py-2 text-center text-xs text-slate-400">
                Loading all 7 languages…
              </div>
            ) : (
              (() => {
                const allLangs = getAllLanguagesForWord(wordId);
                return LANG_META.map((lm) => {
                  const entry = allLangs[lm.code];
                  if (!entry) return null;
                  return (
                    <button
                      key={lm.code}
                      type="button"
                      title={
                        entry.romaji ? `${entry.reading || ''} (${entry.romaji})`.trim() : undefined
                      }
                      onClick={() =>
                        playPronunciation(entry.translation, lm.code, 1.0, {
                          wordId,
                          kind: 'w',
                          playKey: `other:${wordId}:${lm.code}`,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-left transition-colors flex items-center justify-between gap-1.5"
                    >
                      <span className="text-xs truncate">
                        <span className="mr-1">{lm.flag}</span>
                        <span className="font-medium text-white">{entry.translation}</span>
                        {entry.reading && (
                          <span className="ml-1 text-[10px] text-amber-200/80">
                            {entry.reading}
                          </span>
                        )}
                      </span>
                      <AudioIcon
                        playKey={`other:${wordId}:${lm.code}`}
                        className="text-[10px] text-slate-400 shrink-0"
                        loadingClassName="text-amber-300"
                        playingClassName="text-amber-300"
                      />
                    </button>
                  );
                });
              })()
            )}
          </div>
        )}
      </div>
    </div>
  );
});

export default PolyglotDrawer;
