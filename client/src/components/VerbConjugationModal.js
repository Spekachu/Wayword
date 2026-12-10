import React, { useMemo, useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { FaXmark, FaTableList } from 'react-icons/fa6';
import { getVerbConjugation } from '../utils/verbConjugator';
import AudioIcon from './AudioIcon';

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
  const [mounted, setMounted] = useState(isOpen);
  const [visible, setVisible] = useState(false);
  const [dragY, setDragY] = useState(0);
  const scrollRef = useRef(null);
  const dragStartRef = useRef(null);

  const chart = useMemo(
    () => (verbText ? getVerbConjugation(verbText, languageCode) : null),
    [verbText, languageCode]
  );

  useEffect(() => {
    if (isOpen && chart) {
      setMounted(true);
      setActiveTense('present');
      setDragY(0);
      const raf = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(raf);
    }
    setVisible(false);
    setDragY(0);
    const timer = setTimeout(() => setMounted(false), 280);
    return () => clearTimeout(timer);
  }, [isOpen, chart]);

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

  const handleTouchStart = (e) => {
    const touch = e.touches?.[0];
    if (!touch) return;
    const inScroll = scrollRef.current && scrollRef.current.contains(e.target);
    const scrollTop = scrollRef.current?.scrollTop || 0;
    if (!inScroll || scrollTop <= 0) {
      dragStartRef.current = { y: touch.clientY, t: performance.now(), inScroll };
    } else {
      dragStartRef.current = null;
    }
  };

  const handleTouchMove = (e) => {
    const start = dragStartRef.current;
    const touch = e.touches?.[0];
    if (!start || !touch) return;
    const dy = touch.clientY - start.y;
    if (dy <= 0) {
      if (dragY !== 0) setDragY(0);
      if (start.inScroll) dragStartRef.current = null;
      return;
    }
    if (start.inScroll && (scrollRef.current?.scrollTop || 0) > 0) {
      dragStartRef.current = null;
      return;
    }
    setDragY(dy);
  };

  const handleTouchEnd = () => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    if (!start) return;
    const elapsed = Math.max(1, performance.now() - start.t);
    const velocity = dragY / elapsed;
    if (dragY > 65 || (dragY > 24 && velocity > 0.32)) {
      onClose();
    }
    setDragY(0);
  };

  if (!mounted || !chart) return null;

  const currentTense =
    chart.tenses.find((ten) => ten.id === activeTense) || chart.tenses[0];

  const speakRow = (row, playKey) => {
    if (!onSpeak || !row?.form || row.form === '—') return;
    if (languageCode === 'ja') {
      onSpeak(row.form.replace(/（.*?）|\(.*?\)/g, '').trim(), 'ja', 0.92, { playKey });
      return;
    }
    const primaryPronoun = row.pronoun.split('/')[0].replace(/\(.*?\)/g, '').trim();
    const spokenForm = row.form.replace(/\(e\)s|\(e\)|\/a|\/e|…/g, '').trim();
    const joiner = primaryPronoun.endsWith("'") ? '' : ' ';
    onSpeak(`${primaryPronoun}${joiner}${spokenForm}`, languageCode, 0.95, { playKey });
  };

  return createPortal(
    <div
      className={`fixed inset-0 z-[100] flex items-end lg:items-center justify-center lg:p-4 bg-black/55 backdrop-blur-[2px] transition-opacity duration-250 ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('conjugation.title')}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={
          dragY > 0
            ? { transform: `translateY(${dragY}px)`, transition: 'none' }
            : undefined
        }
        className={`w-full max-w-md rounded-t-3xl lg:rounded-3xl bg-gradient-to-b from-[rgb(var(--ww-bar-from)/0.94)] via-[rgb(var(--ww-bar-via)/0.9)] to-[rgb(var(--ww-bar-to)/0.95)] backdrop-blur-2xl border-t lg:border border-[rgb(var(--ww-border)/0.4)] shadow-2xl shadow-black/70 overflow-hidden text-white pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] lg:pb-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible ? 'translate-y-0 lg:scale-100' : 'translate-y-full lg:translate-y-4 lg:scale-95'
        }`}
      >
        {/* Mobile Grab Handle */}
        <div className="lg:hidden pt-2.5 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-white/25" />
        </div>

        {/* Header */}
        <div className="px-5 py-3.5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-white/12 flex items-center justify-center text-amber-200 shrink-0">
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
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white active:scale-95 transition-all shrink-0"
          >
            <FaXmark />
          </button>
        </div>

        <div ref={scrollRef} className="max-h-[70dvh] lg:max-h-[75dvh] overflow-y-auto touch-pan-y">
          {/* Principal Parts Strip */}
          {chart.principalParts && (
            <div className="px-5 pt-3">
              <div className="px-3 py-1.5 rounded-xl bg-white/[0.06] text-[11px] text-slate-300">
                <span className="font-mono block truncate">{chart.principalParts}</span>
              </div>
            </div>
          )}

          {/* Tense Tabs */}
          <div className="px-5 pt-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-2xl bg-white/[0.06]">
              {chart.tenses.map((tense) => {
                const active = tense.id === currentTense.id;
                const translatedLabel = t(`conjugation.tenses.${tense.id}`, '');
                const showTranslation =
                  translatedLabel &&
                  translatedLabel.toLowerCase() !== tense.fallback.toLowerCase();
                return (
                  <button
                    key={tense.id}
                    type="button"
                    onClick={() => setActiveTense(tense.id)}
                    className={`py-1.5 px-2 rounded-xl transition-all flex flex-col items-center justify-center min-w-0 ${
                      active
                        ? 'bg-[rgb(var(--ww-accent))] text-white shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                    title={
                      showTranslation
                        ? `${tense.fallback} (${translatedLabel})`
                        : tense.fallback
                    }
                  >
                    <span className="text-[11px] font-bold leading-tight truncate max-w-full">
                      {tense.fallback}
                    </span>
                    {showTranslation && (
                      <span
                        className={`text-[9.5px] font-medium leading-tight truncate max-w-full mt-0.5 ${
                          active ? 'text-white/80' : 'text-slate-400'
                        }`}
                      >
                        {translatedLabel}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Conjugation Rows */}
          <div className="p-5 pt-3.5 divide-y divide-white/[0.08]">
            {currentTense.rows.map((row) => {
              const disabled = !row.form || row.form === '—';
              const rowKey = `conj:${languageCode}:${currentTense.id}:${row.pronoun}`;
              return (
                <button
                  key={row.pronoun}
                  type="button"
                  disabled={disabled}
                  onClick={() => speakRow(row, rowKey)}
                  className="w-full px-2 py-3 hover:bg-white/[0.05] disabled:opacity-50 disabled:cursor-default flex items-center justify-between gap-3 text-left transition-colors group"
                >
                  <span className="text-xs font-semibold text-rose-200/90 shrink-0 min-w-[6.5rem]">
                    {row.pronoun}
                  </span>
                  <span className="flex-1 text-sm font-bold text-white break-words">
                    {row.form}
                  </span>
                  {!disabled && (
                    <AudioIcon
                      playKey={rowKey}
                      className="text-[11px] text-slate-400 group-hover:text-amber-300 transition-colors shrink-0"
                      loadingClassName="text-amber-300"
                      playingClassName="text-amber-300"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default VerbConjugationModal;
