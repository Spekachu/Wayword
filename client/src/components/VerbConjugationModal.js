import React, { useMemo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { FaXmark, FaVolumeHigh, FaTableList } from 'react-icons/fa6';
import { getVerbConjugation } from '../utils/verbConjugator';

const VerbConjugationModal = ({
  isOpen,
  onClose,
  verbText,
  sourceText,
  languageCode,
  onSpeak,
}) => {
  const { t } = useTranslation();
  const [activeTense, setActiveTense] = useState('present');

  const chart = useMemo(
    () => (isOpen && verbText ? getVerbConjugation(verbText, languageCode) : null),
    [isOpen, verbText, languageCode]
  );

  useEffect(() => {
    if (isOpen) {
      setActiveTense('present');
    }
  }, [isOpen, verbText, languageCode]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, onClose]);

  if (!isOpen || !chart) return null;

  const currentTense =
    chart.tenses.find((ten) => ten.id === activeTense) || chart.tenses[0];

  const speakRow = (row) => {
    if (!onSpeak || !row?.form || row.form === '—') return;
    if (languageCode === 'ja') {
      onSpeak(row.form.replace(/（.*?）|\(.*?\)/g, '').trim(), 'ja', 0.92);
      return;
    }
    const primaryPronoun = row.pronoun.split('/')[0].replace(/\(.*?\)/g, '').trim();
    const spokenForm = row.form.replace(/\(e\)s|\(e\)|\/a|\/e|…/g, '').trim();
    const joiner = primaryPronoun.endsWith("'") ? '' : ' ';
    onSpeak(`${primaryPronoun}${joiner}${spokenForm}`, languageCode, 0.95);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('conjugation.title')}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-[rgb(var(--ww-modal-bg)/0.95)] border border-[rgb(var(--ww-border)/0.35)] shadow-2xl overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-5 py-4 flex items-center justify-between border-b border-white/10"
          style={{
            background:
              'linear-gradient(135deg, rgba(58, 29, 40, 0.92), rgba(96, 51, 66, 0.72))',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center text-amber-200 shrink-0">
              <FaTableList />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold leading-tight truncate">
                {chart.infinitive}
              </h2>
              <p className="text-[11px] text-rose-100/80 truncate">
                {sourceText ? `${sourceText} · ` : ''}
                {t(`languages.${languageCode}`)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('conjugation.close')}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors shrink-0"
          >
            <FaXmark />
          </button>
        </div>

        {/* Principal Parts Strip */}
        <div className="px-5 pt-3">
          <div className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-[11px] text-slate-300 flex items-center justify-between gap-2">
            <span className="font-mono truncate">{chart.principalParts}</span>
            <span className="text-[10px] uppercase tracking-wider text-amber-200/80 shrink-0">
              {t('conjugation.tapToListen')}
            </span>
          </div>
        </div>

        {/* Tense Tabs */}
        <div className="px-5 pt-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-2xl bg-white/5 border border-white/10">
            {chart.tenses.map((tense) => {
              const active = tense.id === currentTense.id;
              return (
                <button
                  key={tense.id}
                  type="button"
                  onClick={() => setActiveTense(tense.id)}
                  className={`py-1.5 px-2 rounded-xl text-[11px] font-bold transition-all truncate ${
                    active
                      ? 'bg-[rgb(var(--ww-accent))] text-white shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                  title={tense.fallback}
                >
                  {tense.fallback}
                </button>
              );
            })}
          </div>
        </div>

        {/* Conjugation Rows */}
        <div className="p-5 pt-3.5 space-y-1.5">
          {currentTense.rows.map((row) => {
            const disabled = !row.form || row.form === '—';
            return (
              <button
                key={row.pronoun}
                type="button"
                disabled={disabled}
                onClick={() => speakRow(row)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/12 disabled:opacity-50 disabled:cursor-default border border-white/10 flex items-center justify-between gap-3 text-left transition-colors group"
              >
                <span className="text-xs font-semibold text-rose-200/90 shrink-0 min-w-[6.5rem]">
                  {row.pronoun}
                </span>
                <span className="flex-1 text-sm font-bold text-white break-words">
                  {row.form}
                </span>
                {!disabled && (
                  <FaVolumeHigh className="text-[11px] text-slate-400 group-hover:text-amber-300 transition-colors shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default VerbConjugationModal;
