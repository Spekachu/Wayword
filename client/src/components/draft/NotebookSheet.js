import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  FaSpinner,
  FaCopy,
  FaCheck,
  FaRotateLeft,
  FaArrowRight,
} from 'react-icons/fa6';
import AudioIcon, { useSpeechStatus } from '../AudioIcon';
import { speakText } from '../../utils/speech';
import { localizeInlineGrammarNote, STEP_LABEL_KEY_MAP } from '../../utils/streamI18n';

const NotebookSheet = ({
  steps,
  picks,
  activeStepIdx,
  activeBlueprint,
  assembled,
  effectiveTarget,
  uiLang,
  showGlosses,
  localizedFullGloss,
  grammarNote,
  copiedId,
  onReset,
  onCopy,
  onNextSentence,
  onEditStep,
}) => {
  const { t } = useTranslation();
  const slowSentenceStatus = useSpeechStatus('draft:slow');

  const getPlaceholderLabel = (tok, stepIdx) => {
    const step = stepIdx >= 0 ? steps[stepIdx] : null;
    if (step?.label && STEP_LABEL_KEY_MAP[step.label]) {
      return t(`stream.stepLabels.${STEP_LABEL_KEY_MAP[step.label]}`, step.label);
    }
    if (STEP_LABEL_KEY_MAP[tok.placeholder]) {
      return t(`stream.stepLabels.${STEP_LABEL_KEY_MAP[tok.placeholder]}`, tok.placeholder);
    }
    return step?.label || tok.placeholder;
  };

  return (
    <div
      className="relative mb-5 rounded-xl overflow-hidden shadow-2xl shadow-black/50 border border-[#d6c9b0]/80 text-slate-900"
      style={{
        backgroundColor: '#f7f1e3',
      }}
    >
      {/* Classic Notebook Red Vertical Margin Rule */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 bottom-0 left-10 w-[1.5px] bg-rose-400/45 hidden sm:block"
      />

      {/* Unlined Top Notebook Margin: "YOUR SENTENCE" + Step Pips + Pattern + Audio/Actions */}
      <div className="px-4 sm:pl-14 sm:pr-5 py-2.5 border-b border-blue-400/35 flex items-center justify-between gap-2 relative">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#7a2e46] font-extrabold">
            {t('stream.yourSentence')}
          </span>
          {/* Visual Step Progress Pips */}
          <span className="inline-flex items-center gap-1" aria-hidden="true">
            {steps.map((s, sIdx) => {
              const filled = Boolean(picks[s.id]);
              const current = sIdx === activeStepIdx;
              return (
                <span
                  key={s.id}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    filled
                      ? 'w-3 bg-emerald-600'
                      : current
                      ? 'w-4 bg-[#8a324d]'
                      : 'w-1.5 bg-slate-900/20'
                  }`}
                />
              );
            })}
          </span>
          <span className="hidden sm:inline text-slate-400">·</span>
          <span className="hidden sm:inline text-xs font-semibold text-slate-600 truncate">
            {activeBlueprint.icon}{' '}
            {t(`stream.blueprints.${activeBlueprint.id}`, activeBlueprint.title)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {Object.keys(picks).length > 0 && (
            <button
              type="button"
              onClick={onReset}
              title={t('stream.resetTitle')}
              className="p-1.5 rounded-lg bg-slate-900/[0.06] hover:bg-slate-900/12 text-slate-600 hover:text-slate-900 active:scale-95 transition-all"
            >
              <FaRotateLeft className="text-xs" />
            </button>
          )}
          <button
            type="button"
            disabled={!assembled.fullText}
            onClick={() =>
              speakText(assembled.fullText, effectiveTarget, 1.0, { playKey: 'draft:full' })
            }
            title={t('stream.listen', 'Listen')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900/[0.07] hover:bg-slate-900/14 disabled:opacity-35 text-xs font-bold text-slate-800 active:scale-95 transition-all"
          >
            <AudioIcon
              playKey="draft:full"
              className="text-xs text-[#7a2e46]"
              loadingClassName="text-[#7a2e46]"
              playingClassName="text-[#7a2e46]"
            />
            <span className="hidden sm:inline">{t('stream.listen', 'Listen')}</span>
          </button>
          <button
            type="button"
            disabled={!assembled.fullText}
            onClick={() =>
              speakText(assembled.fullText, effectiveTarget, 0.72, { playKey: 'draft:slow' })
            }
            title={t('stream.slowTitle')}
            className="px-2 py-1.5 rounded-lg bg-slate-900/[0.07] hover:bg-slate-900/14 disabled:opacity-35 text-xs font-bold text-slate-800 active:scale-95 transition-all inline-flex items-center justify-center min-w-[2rem]"
          >
            {slowSentenceStatus === 'loading' ? (
              <FaSpinner className="animate-spin text-xs text-[#7a2e46]" aria-hidden="true" />
            ) : (
              <span className={slowSentenceStatus === 'playing' ? 'animate-pulse' : ''}>🐢</span>
            )}
          </button>
          {assembled.isComplete && (
            <>
              <button
                type="button"
                onClick={() => onCopy(assembled.fullText, 'current')}
                title={t('stream.copyTitle')}
                className="p-1.5 rounded-lg bg-slate-900/[0.07] hover:bg-slate-900/14 text-xs text-slate-800 active:scale-95 transition-all"
              >
                {copiedId === 'current' ? (
                  <FaCheck className="text-emerald-600" />
                ) : (
                  <FaCopy />
                )}
              </button>
              <button
                type="button"
                onClick={() => onNextSentence(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#6e263d] hover:bg-[#591d30] text-amber-100 text-xs font-extrabold shadow-sm transition-all active:scale-95"
              >
                <span>{t('stream.next', 'Next')}</span>
                <FaArrowRight className="text-[11px]" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Ruled Writing Area: exact 36px line grid so every word & gloss sits cleanly between lines */}
      <div
        className="px-4 sm:pl-14 sm:pr-5 relative"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, transparent 0px, transparent 35px, rgba(96, 134, 186, 0.25) 35px, rgba(96, 134, 186, 0.25) 36px)',
        }}
      >
        {/* Written Sentence Line(s) — each row is exactly 36px tall */}
        <div className="flex flex-wrap items-center gap-x-2 min-h-[36px] leading-[36px]">
          {assembled.tokens.map((tok, idx) => {
            if (tok.placeholder) {
              const stepIdx = steps.findIndex((s) => s.id === tok.id);
              const isCurrent = stepIdx === activeStepIdx;
              return (
                <button
                  key={`${tok.id}_${idx}`}
                  type="button"
                  onClick={() => stepIdx >= 0 && onEditStep(stepIdx)}
                  className={`inline-flex items-center gap-1.5 h-[28px] px-2.5 rounded-md border-b-2 text-xs sm:text-sm font-bold leading-none transition-all ${
                    isCurrent
                      ? 'border-[#8a324d] bg-amber-300/55 text-[#5a1f32]'
                      : 'border-dashed border-slate-400/80 text-slate-500 hover:border-slate-600 hover:text-slate-700'
                  }`}
                >
                  {isCurrent && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#8a324d] animate-pulse" />
                  )}
                  <span>{getPlaceholderLabel(tok, stepIdx)}</span>
                </button>
              );
            }

            const stepIdx = steps.findIndex((s) => s.id === tok.id);
            const display =
              idx === 0 && effectiveTarget !== 'ja' && tok.text
                ? tok.text[0].toUpperCase() + tok.text.slice(1)
                : tok.text;

            return (
              <button
                key={`${tok.id}_${tok.text}_${idx}`}
                type="button"
                disabled={tok.fixed}
                onClick={() => stepIdx >= 0 && onEditStep(stepIdx)}
                className={`stream-token-pop px-1 rounded text-lg sm:text-2xl font-extrabold tracking-tight leading-[36px] transition-colors ${
                  tok.fixed
                    ? 'text-[#7a2e46] bg-transparent px-0.5 cursor-default'
                    : tok.highlight
                    ? 'bg-amber-300/45 text-slate-900 hover:bg-amber-300/65'
                    : 'text-slate-900 hover:bg-slate-900/[0.06]'
                }`}
              >
                {display}
              </button>
            );
          })}
          {assembled.isComplete && (
            <span className="text-xl sm:text-2xl font-extrabold leading-[36px] text-[#7a2e46]">
              {assembled.punct}
            </span>
          )}
        </div>

        {/* Native Gloss — sits cleanly on its own 36px ruled line, with ___ for missing slots */}
        {showGlosses && localizedFullGloss ? (
          <p className="text-xs sm:text-sm italic text-slate-600 leading-[36px] min-h-[36px]">
            {localizedFullGloss}
          </p>
        ) : (
          <div className="h-[36px]" aria-hidden="true" />
        )}
      </div>

      {/* Subtle Unlined Footer Margin for Grammar Insight */}
      <div className="bg-[#efe7d5]/85 border-t border-blue-400/25 px-4 sm:pl-14 sm:pr-5 py-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-[11px] sm:text-xs text-slate-700 leading-snug">
          💡 {grammarNote}
        </span>
        {assembled.grammarNotes.map((note) => (
          <span
            key={note}
            className="font-mono text-[10px] sm:text-[11px] font-bold text-emerald-700"
          >
            ✓ {localizeInlineGrammarNote(note, uiLang)}
          </span>
        ))}
      </div>
    </div>
  );
};

export default NotebookSheet;
