import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ALPHABET_DATA } from '../data/alphabetReference';
import { GRAMMAR_CHEAT_SHEETS } from '../data/grammarCheatSheets';
import { speakText } from '../utils/speech';
import { FaXmark } from 'react-icons/fa6';
import AudioIcon from './AudioIcon';

const LANG_PILLS = [
  { code: 'ja', flag: '🇯🇵', label: 'JA' },
  { code: 'de', flag: '🇦🇹', label: 'DE' },
  { code: 'fr', flag: '🇫🇷', label: 'FR' },
  { code: 'es', flag: '🇪🇸', label: 'ES' },
  { code: 'it', flag: '🇮🇹', label: 'IT' },
  { code: 'pt', flag: '🇵🇹', label: 'PT' },
  { code: 'en', flag: '🇬🇧', label: 'EN' },
];

/**
 * Interactive Field Guide:
 * - Tab 1: Alphabet, Kana & Pronunciation (tap-to-hear across all 7 languages)
 * - Tab 2: Grammar & Declension Cheat Sheets (flagship German der/die/das/den/dem/des,
 *          adjective endings, prepositions, word order + essentials for all 7 languages)
 *
 * Renders cleanly both inline inside Atlas (/atlas) and inside the Map HUD quick-peek modal.
 */
export const AlphabetChart = ({ initialLang = 'ja', initialTab = null, compact = false }) => {
  const { t } = useTranslation();
  const safeInitLang = ALPHABET_DATA[initialLang] ? initialLang : 'ja';
  const [lang, setLang] = useState(safeInitLang);
  const [guideTab, setGuideTab] = useState(
    initialTab || (safeInitLang === 'de' ? 'grammar' : 'alphabet')
  ); // 'alphabet' | 'grammar'
  const [kanaScript, setKanaScript] = useState('hira'); // 'hira' | 'kata'
  const [kanaTab, setKanaTab] = useState('basic'); // 'basic' | 'dakuten' | 'yoon'
  const [activeKey, setActiveKey] = useState(null);

  useEffect(() => {
    if (ALPHABET_DATA[initialLang]) {
      setLang(initialLang);
      if (!initialTab) {
        setGuideTab(initialLang === 'de' ? 'grammar' : 'alphabet');
      }
    }
  }, [initialLang, initialTab]);

  const data = ALPHABET_DATA[lang] || ALPHABET_DATA.ja;
  const grammar = GRAMMAR_CHEAT_SHEETS[lang] || GRAMMAR_CHEAT_SHEETS.de;

  const handleSpeak = (text, key) => {
    if (!text) return;
    setActiveKey(key);
    speakText(text, lang, lang === 'ja' ? 0.92 : 0.95, { playKey: `alpha:${key}` });
    setTimeout(() => {
      setActiveKey((prev) => (prev === key ? null : prev));
    }, 650);
  };

  return (
    <div className="space-y-4">
      {/* Top Bar: Field Guide Tab Switcher + Language Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="inline-flex items-center bg-white/5 border border-white/10 rounded-xl p-0.5 self-start">
          <button
            type="button"
            onClick={() => setGuideTab('alphabet')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              guideTab === 'alphabet'
                ? 'bg-amber-300 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {lang === 'ja'
              ? t('fieldGuide.tabKana', 'あ Kana & Sounds')
              : t('fieldGuide.tabAlphabet', '🔤 Alphabet & Sounds')}
          </button>
          <button
            type="button"
            onClick={() => setGuideTab('grammar')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              guideTab === 'grammar'
                ? 'bg-amber-300 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {lang === 'de'
              ? t('fieldGuide.tabCases', '📐 Cases & Declensions')
              : t('fieldGuide.tabGrammar', '📐 Grammar Cheat Sheet')}
          </button>
        </div>

        <div className="flex items-center gap-1 flex-wrap bg-white/5 border border-white/10 rounded-xl p-1 shrink-0 self-start md:self-auto">
          {LANG_PILLS.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => setLang(l.code)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                lang === l.code
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <span>{l.flag}</span>
              <span>{l.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ====================================================================
          TAB 2: GRAMMAR & DECLENSION CHEAT SHEET
         ==================================================================== */}
      {guideTab === 'grammar' ? (
        <div className="space-y-4">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-white">{grammar.title}</h3>
            <p className="text-xs text-slate-300/85 mt-0.5">{grammar.subtitle}</p>
          </div>

          <div className="space-y-4">
            {grammar.sections.map((sec) => (
              <div
                key={sec.id}
                className="rounded-2xl bg-slate-900/65 border border-white/10 p-3.5 sm:p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h4 className="text-xs sm:text-sm font-extrabold text-amber-200">{sec.title}</h4>
                  {sec.badge && (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/8 text-slate-300 border border-white/10">
                      {sec.badge}
                    </span>
                  )}
                </div>

                {/* Declension / Grammar Table */}
                {sec.type === 'table' && (
                  <div className="overflow-x-auto -mx-1 px-1">
                    <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
                      <thead>
                        <tr className="border-b border-white/10">
                          {sec.columns.map((col, cIdx) => (
                            <th
                              key={col}
                              className={`py-2 px-2 font-bold whitespace-nowrap ${
                                sec.colAccents?.[cIdx] || 'text-slate-400'
                              }`}
                            >
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {sec.rows.map((row) => (
                          <tr key={row.label} className="hover:bg-white/[0.02]">
                            <td className="py-2 px-2 align-top whitespace-nowrap">
                              <span className="font-bold text-white">{row.label}</span>
                              {row.hint && (
                                <span className="block text-[10px] text-slate-400 font-normal">
                                  {row.hint}
                                </span>
                              )}
                            </td>
                            {row.cells.map((cell, cIdx) => (
                              <td key={cIdx} className="py-2 px-2 align-top whitespace-nowrap">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-lg font-bold ${
                                    cell.changed
                                      ? 'bg-amber-300/20 text-amber-100 border border-amber-300/40'
                                      : 'text-slate-200'
                                  }`}
                                >
                                  {cell.text}
                                </span>
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Preposition Case Chip Groups */}
                {sec.type === 'chips' && (
                  <div className="space-y-3">
                    {sec.groups.map((grp) => (
                      <div key={grp.label} className="space-y-1.5">
                        <p className="text-[11px] font-bold text-slate-300">{grp.label}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {grp.items.map((item) => {
                            const key = `${sec.id}_${item}`;
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() => handleSpeak(item, key)}
                                className={`px-2.5 py-1 rounded-xl border text-xs font-extrabold transition-transform active:scale-95 ${
                                  grp.accent
                                } ${activeKey === key ? 'ring-2 ring-amber-300' : ''}`}
                              >
                                {item}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Rule Cards (tap to hear example!) */}
                {sec.type === 'rules' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {sec.rules.map((rule) => {
                      const key = `${sec.id}_${rule.title}`;
                      const isActive = activeKey === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => handleSpeak(rule.example, key)}
                          className={`text-left rounded-xl border p-2.5 transition-all active:scale-[0.99] ${
                            isActive
                              ? 'bg-amber-300/20 border-amber-300'
                              : 'bg-white/[0.03] hover:bg-white/[0.06] border-white/10 hover:border-amber-300/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-white">{rule.title}</span>
                            <AudioIcon
                              playKey={`alpha:${key}`}
                              className={`text-[10px] shrink-0 ${
                                isActive ? 'text-amber-300' : 'text-slate-400'
                              }`}
                              loadingClassName="text-amber-300"
                              playingClassName="text-amber-300"
                            />
                          </div>
                          <p className="text-xs font-bold text-amber-200 mt-1">{rule.example}</p>
                          <p className="text-[11px] text-slate-300/85 mt-0.5 leading-snug">
                            {rule.note}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}

                {sec.tip && (
                  <p className="text-[11px] sm:text-xs text-slate-300/90 pt-1 border-t border-white/[0.06]">
                    💡 {sec.tip}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* ====================================================================
           TAB 1: ALPHABET, KANA & PRONUNCIATION
           ==================================================================== */
        <div className="space-y-4">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-white">{data.title}</h3>
            <p className="text-xs text-slate-300/85 mt-0.5">{data.subtitle}</p>
          </div>

          {data.type === 'kana' ? (
            <div className="space-y-3.5">
              {/* Hiragana / Katakana + Basic / Dakuten / Combos Switchers */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center bg-white/5 border border-white/10 rounded-xl p-0.5">
                  <button
                    type="button"
                    onClick={() => setKanaScript('hira')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      kanaScript === 'hira'
                        ? 'bg-amber-300 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    ひらがな Hiragana
                  </button>
                  <button
                    type="button"
                    onClick={() => setKanaScript('kata')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      kanaScript === 'kata'
                        ? 'bg-amber-300 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    カタカナ Katakana
                  </button>
                </div>

                <div className="inline-flex items-center bg-white/5 border border-white/10 rounded-xl p-0.5 text-[11px] font-bold">
                  {[
                    { id: 'basic', label: t('fieldGuide.basic', 'Basic (46)') },
                    { id: 'dakuten', label: t('fieldGuide.dakuten', 'Dakuten (25)') },
                    { id: 'yoon', label: t('fieldGuide.combos', 'Combos (33)') },
                  ].map((tb) => (
                    <button
                      key={tb.id}
                      type="button"
                      onClick={() => setKanaTab(tb.id)}
                      className={`px-2.5 py-1.5 rounded-lg transition-colors ${
                        kanaTab === tb.id
                          ? 'bg-white/20 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {tb.label}
                    </button>
                  ))}
                </div>
              </div>

              {kanaTab !== 'yoon' ? (
                <div className="space-y-1.5">
                  <div className="grid grid-cols-[2rem_repeat(5,minmax(0,1fr))] gap-1.5 text-center text-[11px] font-bold uppercase tracking-wider text-amber-200/80 px-1">
                    <span />
                    <span>a</span>
                    <span>i</span>
                    <span>u</span>
                    <span>e</span>
                    <span>o</span>
                  </div>

                  {(kanaTab === 'basic' ? data.basicRows : data.dakutenRows).map((r, rIdx) => {
                    const chars = kanaScript === 'hira' ? r.hira : r.kata;
                    return (
                      <div
                        key={`${kanaTab}_${r.row}_${rIdx}`}
                        className="grid grid-cols-[2rem_repeat(5,minmax(0,1fr))] gap-1.5 items-center"
                      >
                        <span className="text-[11px] font-mono font-bold text-slate-400 text-center">
                          {r.row}
                        </span>
                        {chars.map((ch, cIdx) => {
                          const rom = r.romaji[cIdx];
                          const hint = r.hints?.[cIdx];
                          if (!ch) {
                            return (
                              <div
                                key={cIdx}
                                className="h-12 sm:h-14 rounded-xl bg-white/[0.02] border border-white/[0.04]"
                              />
                            );
                          }
                          const key = `${kanaScript}_${ch}`;
                          const isActive = activeKey === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => handleSpeak(ch, key)}
                              className={`group h-12 sm:h-14 rounded-xl border flex flex-col items-center justify-center transition-all active:scale-95 ${
                                isActive
                                  ? 'bg-amber-300/25 border-amber-300 text-white scale-[1.03]'
                                  : 'bg-slate-900/75 hover:bg-slate-800/90 border-white/10 hover:border-amber-300/50 text-white'
                              }`}
                            >
                              <span className="text-lg sm:text-xl font-bold leading-none">{ch}</span>
                              <span className="text-[10px] sm:text-[11px] font-semibold text-amber-200/90 mt-0.5 leading-none">
                                {rom}
                                {hint && <span className="hidden sm:inline text-slate-400"> · {hint}</span>}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="grid grid-cols-[2.4rem_repeat(3,minmax(0,1fr))] gap-1.5 text-center text-[11px] font-bold uppercase tracking-wider text-amber-200/80 px-1">
                    <span />
                    <span>ya</span>
                    <span>yu</span>
                    <span>yo</span>
                  </div>
                  {data.yoonRows.map((r) => {
                    const chars = kanaScript === 'hira' ? r.hira : r.kata;
                    return (
                      <div
                        key={r.row}
                        className="grid grid-cols-[2.4rem_repeat(3,minmax(0,1fr))] gap-1.5 items-center"
                      >
                        <span className="text-[11px] font-mono font-bold text-slate-400 text-center">
                          {r.row}
                        </span>
                        {chars.map((ch, cIdx) => {
                          const rom = r.romaji[cIdx];
                          const key = `${kanaScript}_${ch}`;
                          const isActive = activeKey === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => handleSpeak(ch, key)}
                              className={`h-12 sm:h-13 rounded-xl border flex flex-col items-center justify-center transition-all active:scale-95 ${
                                isActive
                                  ? 'bg-amber-300/25 border-amber-300 text-white scale-[1.03]'
                                  : 'bg-slate-900/75 hover:bg-slate-800/90 border-white/10 hover:border-amber-300/50 text-white'
                              }`}
                            >
                              <span className="text-base sm:text-lg font-bold leading-none">{ch}</span>
                              <span className="text-[11px] font-semibold text-amber-200/90 mt-0.5 leading-none">
                                {rom}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              )}

              {data.tips?.length > 0 && (
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3 space-y-1">
                  {data.tips.map((tip) => (
                    <p key={tip} className="text-[11px] sm:text-xs text-slate-300 leading-relaxed">
                      💡 {tip}
                    </p>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-200/85 mb-2">
                  {t('fieldGuide.keySounds', 'Key Sounds & Special Letters (tap to hear)')}
                </p>
                <div
                  className={`grid gap-2 ${
                    compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
                  }`}
                >
                  {data.specials.map((sp) => {
                    const key = `${lang}_sp_${sp.symbol}`;
                    const isActive = activeKey === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleSpeak(sp.speak || sp.example, key)}
                        className={`text-left rounded-2xl border p-2.5 sm:p-3 transition-all active:scale-[0.98] ${
                          isActive
                            ? 'bg-amber-300/20 border-amber-300'
                            : 'bg-slate-900/75 hover:bg-slate-800/90 border-white/10 hover:border-amber-300/45'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-base sm:text-lg font-extrabold text-white">
                            {sp.symbol}
                          </span>
                          <AudioIcon
                            playKey={`alpha:${key}`}
                            className={`text-[11px] ${
                              isActive ? 'text-amber-300' : 'text-slate-400'
                            }`}
                            loadingClassName="text-amber-300"
                            playingClassName="text-amber-300"
                          />
                        </div>
                        <p className="text-xs font-bold text-amber-200 mt-0.5">“{sp.sound}”</p>
                        <p className="text-[11px] text-slate-200 font-semibold mt-0.5">{sp.example}</p>
                        {sp.note && (
                          <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">{sp.note}</p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Alphabet &amp; Letter Names
                </p>
                <div className="grid grid-cols-5 sm:grid-cols-7 md:grid-cols-10 gap-1.5">
                  {data.letters.map((item) => {
                    const key = `${lang}_let_${item.char}`;
                    const isActive = activeKey === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleSpeak(item.char, key)}
                        className={`rounded-xl border py-2 px-1 flex flex-col items-center justify-center transition-all active:scale-95 ${
                          isActive
                            ? 'bg-amber-300/25 border-amber-300 text-white'
                            : 'bg-slate-900/65 hover:bg-slate-800/90 border-white/10 hover:border-amber-300/45 text-white'
                        }`}
                      >
                        <span className="text-sm sm:text-base font-extrabold leading-none">
                          {item.char}
                        </span>
                        <span className="text-[10px] text-slate-400 mt-1 truncate max-w-full">
                          {item.phonetic}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/**
 * Quick-peek Field Guide drawer: native bottom sheet with swipe-down on mobile,
 * centered frosted modal on desktop.
 */
export const AlphabetModal = ({ isOpen, onClose, initialLang }) => {
  const { t } = useTranslation();
  const scrollRef = useRef(null);
  const dragStartRef = useRef(null);
  const [dragY, setDragY] = useState(0);
  const [mounted, setMounted] = useState(isOpen);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      setDragY(0);
      const raf = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(raf);
    }
    setVisible(false);
    setDragY(0);
    const timer = setTimeout(() => setMounted(false), 280);
    return () => clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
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

  if (!mounted) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end lg:items-center justify-center lg:p-6 bg-black/55 backdrop-blur-[2px] transition-opacity duration-250 ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      onClick={onClose}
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
        className={`relative w-full max-w-2xl bg-gradient-to-b from-[rgb(var(--ww-bar-from)/0.94)] via-[rgb(var(--ww-bar-via)/0.9)] to-[rgb(var(--ww-bar-to)/0.95)] backdrop-blur-2xl border-t lg:border border-[rgb(var(--ww-border)/0.4)] rounded-t-3xl lg:rounded-3xl shadow-2xl shadow-black/70 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] lg:px-6 pt-2.5 lg:pt-5 pb-[calc(env(safe-area-inset-bottom)+1rem)] lg:pb-6 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible ? 'translate-y-0 lg:scale-100' : 'translate-y-full lg:translate-y-4 lg:scale-95'
        }`}
      >
        {/* Mobile Grab Handle */}
        <div className="lg:hidden w-10 h-1 rounded-full bg-white/25 mx-auto mb-3" />

        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-white/10">
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-amber-200">
            {t('fieldGuide.modalTitle', '📖 Field Guide · Alphabet & Grammar')}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close field guide"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white inline-flex items-center justify-center active:scale-95 transition-all"
          >
            <FaXmark className="text-sm" />
          </button>
        </div>

        <div
          ref={scrollRef}
          className="max-h-[72dvh] lg:max-h-[75dvh] overflow-y-auto touch-pan-y pr-0.5"
        >
          <AlphabetChart initialLang={initialLang} compact />
        </div>
      </div>
    </div>
  );
};

export default AlphabetChart;
