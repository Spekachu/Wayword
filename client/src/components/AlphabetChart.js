import React, { useState, useEffect } from 'react';
import { ALPHABET_DATA } from '../data/alphabetReference';
import { speakText } from '../utils/speech';
import { FaVolumeHigh, FaXmark } from 'react-icons/fa6';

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
 * Interactive Alphabet, Kana & Pronunciation Field Guide.
 * Renders cleanly both inline inside Atlas (/atlas) and inside the Map HUD quick-peek modal.
 */
export const AlphabetChart = ({ initialLang = 'ja', compact = false }) => {
  const [lang, setLang] = useState(ALPHABET_DATA[initialLang] ? initialLang : 'ja');
  const [kanaScript, setKanaScript] = useState('hira'); // 'hira' | 'kata'
  const [kanaTab, setKanaTab] = useState('basic'); // 'basic' | 'dakuten' | 'yoon'
  const [activeKey, setActiveKey] = useState(null);

  useEffect(() => {
    if (ALPHABET_DATA[initialLang]) {
      setLang(initialLang);
    }
  }, [initialLang]);

  const data = ALPHABET_DATA[lang] || ALPHABET_DATA.ja;

  const handleSpeak = (text, key) => {
    if (!text) return;
    setActiveKey(key);
    speakText(text, lang, lang === 'ja' ? 0.92 : 0.95);
    setTimeout(() => {
      setActiveKey((prev) => (prev === key ? null : prev));
    }, 650);
  };

  return (
    <div className="space-y-4">
      {/* Header + Language Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
            <span>{data.title}</span>
          </h3>
          <p className="text-xs text-slate-300/85 mt-0.5">{data.subtitle}</p>
        </div>

        <div className="flex items-center gap-1 flex-wrap bg-white/5 border border-white/10 rounded-xl p-1 shrink-0">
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

      {/* JAPANESE KANA VIEW */}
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
                { id: 'basic', label: 'Basic (46)' },
                { id: 'dakuten', label: 'Dakuten (25)' },
                { id: 'yoon', label: 'Combos (33)' },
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

          {/* 5-Vowel or 3-Vowel Column Headers + Gojūon Grid */}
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

          {/* Quick Japanese Tips */}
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
        /* LATIN-SCRIPT LANGUAGES VIEW (DE / FR / ES / IT / PT / EN) */
        <div className="space-y-4">
          {/* Special Letters & Key Sound Combos */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-200/85 mb-2">
              Key Sounds &amp; Special Letters (tap to hear)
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
                      <FaVolumeHigh
                        className={`text-[11px] ${
                          isActive ? 'text-amber-300' : 'text-slate-400'
                        }`}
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

          {/* Full A-Z Alphabet Grid */}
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
  );
};

/**
 * Quick-peek modal wrapper used from the Map HUD compact button.
 */
export const AlphabetModal = ({ isOpen, onClose, initialLang }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[85dvh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#231428] via-[#151226] to-[#0f1324] border border-amber-200/25 shadow-2xl shadow-black/70 p-4 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-white/10">
          <span className="text-xs font-extrabold uppercase tracking-wider text-amber-200">
            🔤 Field Guide · Alphabet &amp; Sounds
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close alphabet reference"
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <FaXmark className="text-sm" />
          </button>
        </div>

        <AlphabetChart initialLang={initialLang} compact />
      </div>
    </div>
  );
};

export default AlphabetChart;
