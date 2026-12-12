import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FaSpinner,
  FaCopy,
  FaCheck,
  FaRotateLeft,
  FaChevronDown,
  FaChevronUp,
  FaPen,
  FaArrowUp,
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
  storyLog = [],
  onReset,
  onCopy,
  onEditStep,
  onEditStoryEntry,
  onClearStory,
}) => {
  const { t } = useTranslation();
  const slowSentenceStatus = useSpeechStatus('draft:slow');
  const [storyExpanded, setStoryExpanded] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const historyRef = useRef(null);
  const sheetTopRef = useRef(null);
  const activeLineRef = useRef(null);

  // Auto-scroll the completed story lines to the newest entry right above the active line
  useEffect(() => {
    if (historyRef.current && !storyExpanded) {
      historyRef.current.scrollTop = historyRef.current.scrollHeight;
    }
  }, [storyLog.length, storyExpanded]);

  // Show slim sticky sentence strip only when the active drafting line scrolls above viewport
  useEffect(() => {
    const el = activeLineRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsPinned(!entry.isIntersecting && entry.boundingClientRect.top < 110);
      },
      { rootMargin: '-64px 0px 0px 0px', threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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

  const fullStoryText = [
    ...storyLog.map((s) => s.text),
    ...(assembled.isComplete && assembled.fullText ? [assembled.fullText] : []),
  ].join(' ');

  const totalLines = storyLog.length + (assembled.isComplete ? 1 : 0);

  const renderActiveSentenceTokens = (compact = false) => (
    <>
      {assembled.tokens.map((tok, idx) => {
        if (tok.placeholder) {
          const stepIdx = steps.findIndex((s) => s.id === tok.id);
          const isCurrent = stepIdx === activeStepIdx;
          return (
            <button
              key={`${tok.id}_${idx}`}
              type="button"
              onClick={() => stepIdx >= 0 && onEditStep(stepIdx)}
              className={`inline-flex items-center gap-1.5 ${
                compact ? 'h-[26px] px-2 text-xs' : 'h-[28px] px-2.5 text-xs sm:text-sm'
              } rounded-md border-b-2 font-bold leading-none transition-all ${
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
            className={`px-1 rounded ${
              compact ? 'text-base sm:text-xl leading-[34px]' : 'text-lg sm:text-2xl leading-[36px]'
            } font-extrabold tracking-tight transition-colors ${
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
        <span
          className={`${
            compact ? 'text-lg sm:text-xl leading-[34px]' : 'text-xl sm:text-2xl leading-[36px]'
          } font-extrabold text-[#7a2e46]`}
        >
          {assembled.punct}
        </span>
      )}
    </>
  );

  return (
    <>
      <div
        ref={sheetTopRef}
        className="relative scroll-mt-20 sm:scroll-mt-24 mb-4 rounded-xl overflow-hidden shadow-2xl shadow-black/60 border border-[#d6c9b0]/85 text-slate-900"
        style={{
          backgroundColor: '#f7f1e3',
        }}
      >
        {/* Classic Notebook Red Vertical Margin Rule */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 left-10 w-[1.5px] bg-rose-400/45 hidden sm:block"
        />

        {/* Unlined Top Notebook Margin: Title + Step Pips + Pattern + Audio/Story Actions */}
        <div className="px-3.5 sm:pl-14 sm:pr-5 py-2 border-b border-blue-400/35 flex items-center justify-between gap-2 relative">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#7a2e46] font-extrabold">
              {storyLog.length > 0
                ? t('stream.yourStory', 'Your Story')
                : t('stream.yourSentence')}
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
            {storyLog.length > 0 && (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setStoryExpanded((v) => !v)}
                  className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#7a2e46]/10 hover:bg-[#7a2e46]/20 text-[#7a2e46] transition-colors"
                  title={
                    storyExpanded
                      ? t('stream.collapseStory', 'Compact')
                      : t('stream.expandStory', {
                          count: storyLog.length,
                          defaultValue: `Show all ${storyLog.length}`,
                        })
                  }
                >
                  <span>{totalLines}</span>
                  {storyExpanded ? (
                    <FaChevronUp className="text-[8px]" />
                  ) : (
                    <FaChevronDown className="text-[8px]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onClearStory}
                  className="text-[10px] font-semibold text-slate-500 hover:text-slate-900 transition-colors"
                >
                  {t('stream.clear', 'Clear')}
                </button>
              </div>
            )}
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
            {(assembled.isComplete || storyLog.length > 0) && fullStoryText && (
              <button
                type="button"
                onClick={() => onCopy(fullStoryText, 'story')}
                title={
                  storyLog.length > 0
                    ? t('stream.copyStory', 'Copy Story')
                    : t('stream.copyTitle')
                }
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-900/[0.07] hover:bg-slate-900/14 text-xs font-bold text-slate-800 active:scale-95 transition-all"
              >
                {copiedId === 'story' ? (
                  <FaCheck className="text-emerald-600" />
                ) : (
                  <FaCopy className="text-[11px]" />
                )}
                {storyLog.length > 0 && (
                  <span className="hidden sm:inline">{t('stream.copyStory', 'Copy Story')}</span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Ruled Writing Area: exact 36px line grid extending seamlessly as you write */}
        <div
          className="px-3.5 sm:pl-14 sm:pr-5 relative"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to bottom, transparent 0px, transparent 35px, rgba(96, 134, 186, 0.25) 35px, rgba(96, 134, 186, 0.25) 36px)',
          }}
        >
          {/* Previous Committed Sentences (stacked chronologically on the same paper) */}
          {storyLog.length > 0 && (
            <div
              ref={historyRef}
              className={`${
                storyExpanded ? 'max-h-[360px]' : 'max-h-[144px] sm:max-h-[180px]'
              } overflow-y-auto pr-1 border-b border-dashed border-[#7a2e46]/25 transition-all duration-300`}
            >
              {storyLog.map((entry) => (
                <div
                  key={entry.id}
                  className="stream-fade-in group flex items-start justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => onEditStoryEntry?.(entry.id)}
                    title={t('stream.editPreviousSentence', 'Click to edit this sentence')}
                    className="min-w-0 flex-1 text-left hover:bg-amber-300/20 rounded px-1 -mx-1 transition-colors"
                  >
                    <p className="text-sm sm:text-base font-bold tracking-tight text-slate-800/85 leading-[36px] min-h-[36px]">
                      <span className="mr-1.5 text-xs opacity-75">{entry.icon}</span>
                      <span>{entry.text}</span>
                      <FaPen className="inline-block ml-2 text-[10px] text-[#7a2e46]/0 group-hover:text-[#7a2e46]/70 transition-colors" />
                    </p>
                    {showGlosses && entry.gloss && (
                      <p className="text-xs italic text-slate-500 leading-[36px] min-h-[36px] truncate">
                        {entry.gloss}
                      </p>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakText(entry.text, entry.lang, 1.0, {
                        playKey: `draft:story:${entry.id}`,
                      });
                    }}
                    className="mt-1.5 p-1.5 rounded-lg bg-slate-900/[0.06] hover:bg-slate-900/14 text-[#7a2e46] shrink-0 transition-all active:scale-95"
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
          )}

          {/* Active Drafting Sentence Line(s) — each row is exactly 36px tall */}
          <div
            ref={activeLineRef}
            className="flex flex-wrap items-center gap-x-2 min-h-[36px] leading-[36px]"
          >
            {renderActiveSentenceTokens(false)}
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

      {/* Slim Floating Sticky Paper Bar — only shows active sentence when scrolled past full paper */}
      {isPinned && (
        <div className="fixed top-[calc(env(safe-area-inset-top)+3.5rem)] sm:top-[3.75rem] left-0 right-0 z-20 px-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-6 pointer-events-none">
          <div
            className="max-w-5xl mx-auto pointer-events-auto relative rounded-xl overflow-hidden shadow-xl shadow-black/60 border border-[#d6c9b0]/90 text-slate-900 px-3.5 sm:pl-14 sm:pr-4 py-1 flex items-center justify-between gap-2"
            style={{ backgroundColor: '#f7f1e3' }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 left-10 w-[1.5px] bg-rose-400/45 hidden sm:block"
            />
            <div className="flex flex-wrap items-center gap-x-1.5 min-w-0 flex-1 min-h-[34px] leading-[34px]">
              {renderActiveSentenceTokens(true)}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                disabled={!assembled.fullText}
                onClick={() =>
                  speakText(assembled.fullText, effectiveTarget, 1.0, { playKey: 'draft:full' })
                }
                title={t('stream.listen', 'Listen')}
                className="p-1.5 rounded-lg bg-slate-900/[0.07] hover:bg-slate-900/14 disabled:opacity-35 text-xs font-bold text-slate-800 active:scale-95 transition-all"
              >
                <AudioIcon
                  playKey="draft:full"
                  className="text-xs text-[#7a2e46]"
                  loadingClassName="text-[#7a2e46]"
                  playingClassName="text-[#7a2e46]"
                />
              </button>
              <button
                type="button"
                onClick={() =>
                  sheetTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                title={t('stream.backToPaper', 'Show full paper')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#7a2e46]/10 hover:bg-[#7a2e46]/20 text-[11px] font-bold text-[#7a2e46] active:scale-95 transition-all"
              >
                <FaArrowUp className="text-[9px]" />
                {storyLog.length > 0 && <span className="font-mono text-[10px]">{totalLines}</span>}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default NotebookSheet;
