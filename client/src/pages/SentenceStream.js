import React, { useState, useContext, useMemo, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AppContext } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import {
  THEMES,
  ensureLanguagesLoaded,
  getAllWordsForStream,
  getEffectiveTarget,
} from '../api/fetchWords';
import {
  BLUEPRINTS,
  CEFR_ORDER,
  getBlueprintsForLevel,
  getBlueprintSteps,
  assembleSentence,
  reconcileDependentPicks,
} from '../utils/sentenceStreamEngine';
import {
  localizeBlueprintGrammarNote,
  localizeGrammarTag,
  localizeInlineGrammarNote,
  localizeStreamGloss,
} from '../utils/streamI18n';
import { speakText } from '../utils/speech';
import { isWordMarked } from '../utils/srs';
import DoodleSvg from '../components/DoodleSvg';
import AudioIcon, { useSpeechStatus } from '../components/AudioIcon';
import DraftIcon from '../components/DraftIcon';
import {
  FaSpinner,
  FaShuffle,
  FaPause,
  FaPlay,
  FaCopy,
  FaCheck,
  FaRotateLeft,
  FaArrowRight,
  FaSliders,
  FaEye,
  FaEyeSlash,
  FaStar,
  FaXmark,
} from 'react-icons/fa6';

const hasDoodle = (d) => Boolean(d?.strokes?.length || d?.paths?.length);

const LEVEL_GROUPS = [
  { id: 'a1', key: 'stream.levelGroups.a1', fallback: 'A1 · Foundations' },
  { id: 'a2', key: 'stream.levelGroups.a2', fallback: 'A2 · Everyday' },
  { id: 'b1', key: 'stream.levelGroups.b1', fallback: 'B1 · Connected' },
  { id: 'b2', key: 'stream.levelGroups.b2', fallback: 'B2+ · Nuance' },
];

const STEP_LABEL_KEY_MAP = {
  Subject: 'subject',
  Topic: 'topic',
  Object: 'object',
  Thing: 'thing',
  Adjective: 'adjective',
  Action: 'action',
  Intensity: 'intensity',
  'State Verb': 'stateVerb',
  'When?': 'when',
  'How?': 'how',
  'Have / Need': 'haveNeed',
  'Question Word': 'questionWord',
  'Modal Verb': 'modalVerb',
  'Want to…': 'wantTo',
  Verb: 'verb',
  'Action (Neg.)': 'actionNeg',
  'Negated Thing': 'negatedThing',
  Place: 'place',
  'Go / Be / Work': 'goBeWork',
  'Who?': 'who',
  'Reason (Adjective)': 'reasonAdj',
  'Because who?': 'becauseWho',
  'Result Clause': 'resultClause',
  'Main Clause': 'mainClause',
  'If-Condition': 'ifCondition',
  'Then Action': 'thenAction',
  'Opinion (Adjective)': 'opinionAdj',
  'I think / believe': 'iThink',
  'Opinion Opener': 'opinionOpener',
  'Would love to…': 'wouldLoveTo',
  'Would / Could': 'wouldCould',
};

const hasColor = (c) => Boolean(c && c !== '#ffffff' && c !== '#fff');

/** Split an array into N roughly even rows for multi-row river display */
function splitIntoRows(items, rowCount) {
  const rows = Array.from({ length: rowCount }, () => []);
  items.forEach((item, idx) => {
    rows[idx % rowCount].push(item);
  });
  return rows.filter((r) => r.length > 0);
}

/** Compact curling white wind swirls drifting gently behind the active Draft step */
const ActiveStepWind = React.memo(function ActiveStepWind() {
  return (
    <svg
      viewBox="0 0 800 180"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-0 blur-[2px]"
    >
      {/* Left upper curl (curls up) */}
      <path
        d="M 28 54 C 66 56, 98 50, 122 38 C 138 30, 140 14, 124 12 C 110 10, 102 22, 112 31 C 118 36, 127 33, 126 25"
        fill="none"
        stroke="white"
        strokeWidth="1.7"
        strokeLinecap="round"
        className="ww-wind-gust"
        style={{ '--wind-duration': '5.2s', '--wind-delay': '0s', '--wind-opacity': '0.24' }}
      />
      {/* Mid-left lower curl (curls down) */}
      <path
        d="M 155 126 C 194 122, 228 128, 250 140 C 266 148, 266 164, 250 166 C 236 168, 230 156, 239 148 C 245 143, 253 146, 252 153"
        fill="none"
        stroke="white"
        strokeWidth="1.6"
        strokeLinecap="round"
        className="ww-wind-gust"
        style={{ '--wind-duration': '6.0s', '--wind-delay': '-2.2s', '--wind-opacity': '0.2' }}
      />
      {/* Center breeze curl (curls up) */}
      <path
        d="M 332 92 C 374 96, 410 88, 434 74 C 452 64, 452 48, 435 46 C 420 44, 413 56, 423 66 C 429 71, 439 68, 438 60"
        fill="none"
        stroke="white"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="ww-wind-gust"
        style={{ '--wind-duration': '5.6s', '--wind-delay': '-3.8s', '--wind-opacity': '0.22' }}
      />
      {/* Mid-right upper curl (curls up) */}
      <path
        d="M 520 58 C 556 60, 588 52, 610 40 C 625 32, 626 17, 611 15 C 598 13, 591 24, 600 33 C 606 38, 614 35, 613 28"
        fill="none"
        stroke="white"
        strokeWidth="1.6"
        strokeLinecap="round"
        className="ww-wind-gust"
        style={{ '--wind-duration': '4.9s', '--wind-delay': '-1.1s', '--wind-opacity': '0.22' }}
      />
      {/* Right lower curl (curls down) */}
      <path
        d="M 628 130 C 668 126, 702 132, 724 144 C 740 152, 740 167, 725 169 C 712 171, 705 159, 714 151 C 720 146, 728 149, 727 156"
        fill="none"
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="ww-wind-gust"
        style={{ '--wind-duration': '5.8s', '--wind-delay': '-4.5s', '--wind-opacity': '0.2' }}
      />
    </svg>
  );
});

/** Compact white wind swirls on the left & right edges of the header river, both curling inward toward center */
const HeroEdgeWind = React.memo(function HeroEdgeWind() {
  return (
    <>
      {/* Left edge — short breezy gusts curling inward (left → right) */}
      <svg
        viewBox="0 0 220 96"
        preserveAspectRatio="xMinYMid slice"
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-[30%] sm:w-[24%] h-full z-10 blur-[2px]"
      >
        <path
          d="M 8 34 C 36 36, 62 31, 80 21 C 92 14, 93 4, 81 3 C 71 2, 66 10, 73 17 C 78 21, 84 19, 83 13"
          fill="none"
          stroke="white"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="ww-wind-edge"
          style={{ '--wind-duration': '4.6s', '--wind-delay': '0s', '--wind-opacity': '0.32' }}
        />
        <path
          d="M 38 56 C 68 58, 96 52, 114 42 C 127 35, 128 24, 116 23 C 106 22, 101 30, 108 37 C 113 41, 119 39, 118 33"
          fill="none"
          stroke="white"
          strokeWidth="1.65"
          strokeLinecap="round"
          className="ww-wind-edge"
          style={{ '--wind-duration': '5.3s', '--wind-delay': '-1.9s', '--wind-opacity': '0.26' }}
        />
        <path
          d="M 14 70 C 44 68, 70 72, 88 80 C 100 86, 100 94, 89 94 C 80 94, 75 87, 82 81 C 86 78, 92 80, 91 85"
          fill="none"
          stroke="white"
          strokeWidth="1.4"
          strokeLinecap="round"
          className="ww-wind-edge"
          style={{ '--wind-duration': '4.9s', '--wind-delay': '-3.4s', '--wind-opacity': '0.28' }}
        />
      </svg>

      {/* Right edge — mirrored so gusts curl inward (right → left) */}
      <svg
        viewBox="0 0 220 96"
        preserveAspectRatio="xMinYMid slice"
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-[30%] sm:w-[24%] h-full z-10 -scale-x-100 blur-[2px]"
      >
        <path
          d="M 8 34 C 36 36, 62 31, 80 21 C 92 14, 93 4, 81 3 C 71 2, 66 10, 73 17 C 78 21, 84 19, 83 13"
          fill="none"
          stroke="white"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="ww-wind-edge"
          style={{ '--wind-duration': '5.0s', '--wind-delay': '-1.4s', '--wind-opacity': '0.32' }}
        />
        <path
          d="M 38 56 C 68 58, 96 52, 114 42 C 127 35, 128 24, 116 23 C 106 22, 101 30, 108 37 C 113 41, 119 39, 118 33"
          fill="none"
          stroke="white"
          strokeWidth="1.65"
          strokeLinecap="round"
          className="ww-wind-edge"
          style={{ '--wind-duration': '5.6s', '--wind-delay': '-3.3s', '--wind-opacity': '0.26' }}
        />
        <path
          d="M 14 70 C 44 68, 70 72, 88 80 C 100 86, 100 94, 89 94 C 80 94, 75 87, 82 81 C 86 78, 92 80, 91 85"
          fill="none"
          stroke="white"
          strokeWidth="1.4"
          strokeLinecap="round"
          className="ww-wind-edge"
          style={{ '--wind-duration': '4.5s', '--wind-delay': '-0.6s', '--wind-opacity': '0.28' }}
        />
      </svg>
    </>
  );
});

/** Single word pill inside a drifting or closed-class lane (matching Map pill mnemonic placement) */
const StreamWordPill = React.memo(function StreamWordPill({
  option,
  assoc,
  showGloss,
  uiLang,
  isSelected,
  onSelect,
  fadeDelayMs = 0,
}) {
  const bg = hasColor(assoc?.highlightColor) ? assoc.highlightColor : null;
  const hasD1 = hasDoodle(assoc?.doodle);
  const hasD2 = hasDoodle(assoc?.doodle2);
  const emoji1 = !hasD1 ? assoc?.emoji : '';
  const emoji2 = !hasD2 ? assoc?.emoji2 : '';
  const hasMain = hasD1 || Boolean(emoji1);
  const hasSub = hasD2 || Boolean(emoji2);
  const rawGloss = option.wordId ? option.gloss : localizeStreamGloss(option.gloss, uiLang);
  const displayGloss =
    rawGloss && rawGloss.trim().toLowerCase() !== (option.text || '').trim().toLowerCase()
      ? rawGloss
      : '';

  return (
    <button
      type="button"
      onClick={() => onSelect(option)}
      style={{
        ...(bg ? { backgroundColor: bg } : {}),
        animationDelay: `${fadeDelayMs}ms`,
      }}
      className={`stream-fade-in group relative shrink-0 inline-flex items-center justify-center min-w-[5.25rem] text-center ${
        hasMain ? 'ml-2 pl-5 pr-3.5 sm:pl-5 sm:pr-4' : 'px-3.5 sm:px-4'
      } py-2 sm:py-2.5 rounded-full border transition-all duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer select-none ${
        bg
          ? 'text-slate-950 border-white/60 shadow-md shadow-black/25 hover:shadow-lg'
          : isSelected
          ? 'bg-amber-300/20 border-amber-300/70 text-white shadow-md shadow-amber-500/15'
          : 'bg-slate-900/75 hover:bg-slate-800/90 border-white/15 hover:border-amber-300/50 text-white shadow-sm shadow-black/30'
      }`}
    >
      {/* Main mnemonic sticker / doodle — perched on outer left rim (matching Word.js) */}
      {hasMain && (
        <span className="pointer-events-none absolute top-1/2 -left-1 -translate-x-1/2 -translate-y-1/2 z-20 drop-shadow-[0_3px_6px_rgba(0,0,0,0.55)]">
          {hasD1 ? (
            <DoodleSvg doodle={assoc.doodle} className="w-7 h-7" />
          ) : (
            <span className="text-[1.45rem] leading-none block">{emoji1}</span>
          )}
        </span>
      )}

      {/* Secondary mnemonic sticker / doodle — perched top-left (matching Word.js) */}
      {hasSub && (
        <span className="pointer-events-none absolute -top-0.5 left-2.5 -translate-x-1/2 -translate-y-1/2 z-20 drop-shadow-[0_2px_5px_rgba(0,0,0,0.5)]">
          {hasD2 ? (
            <DoodleSvg doodle={assoc.doodle2} className="w-5 h-5" />
          ) : (
            <span className="text-[0.95rem] leading-none block">{emoji2}</span>
          )}
        </span>
      )}

      <span className="flex flex-col leading-tight">
        <span className="text-sm sm:text-[15px] font-bold whitespace-nowrap">
          {option.text}
          {option.sepPrefix && (
            <span
              className={`ml-1 text-[11px] font-bold ${
                bg ? 'text-slate-700' : 'text-emerald-300/90'
              }`}
            >
              …{option.sepPrefix}
            </span>
          )}
          {option.reading && option.reading !== option.text && (
            <span
              className={`ml-1.5 text-[11px] font-medium ${
                bg ? 'text-slate-700' : 'text-amber-200/85'
              }`}
            >
              {option.reading}
            </span>
          )}
        </span>
        {showGloss && displayGloss && (
          <span
            className={`text-[11px] font-medium whitespace-nowrap ${
              bg ? 'text-slate-700/90' : 'text-slate-300/80'
            }`}
          >
            {displayGloss}
          </span>
        )}
      </span>
    </button>
  );
});

const HERO_SENTENCES = {
  de: [
    ['Ich', 'trinke', 'einen Kaffee'],
    ['Die Katze', 'sieht', 'einen Vogel'],
    ['Wir', 'kaufen', 'frisches Brot'],
    ['Der Freund', 'liest', 'ein Buch'],
    ['Sie', 'hört', 'schöne Musik'],
    ['Der Hund', 'sucht', 'den Ball'],
    ['Du', 'kochst', 'eine Suppe'],
    ['Mein Bruder', 'malt', 'ein Bild'],
    ['Die Ärztin', 'schreibt', 'einen Brief'],
    ['Ihr', 'besucht', 'das Museum'],
    ['Das Kind', 'isst', 'einen Apfel'],
    ['Der Nachbar', 'gießt', 'die Blumen'],
  ],
  en: [
    ['I', 'drink', 'warm coffee'],
    ['The cat', 'watches', 'a bird'],
    ['We', 'bake', 'fresh bread'],
    ['My friend', 'reads', 'a book'],
    ['She', 'loves', 'quiet music'],
    ['The dog', 'chases', 'the ball'],
    ['You', 'cook', 'hot soup'],
    ['My brother', 'paints', 'a tree'],
    ['The doctor', 'writes', 'a note'],
    ['They', 'visit', 'the market'],
    ['The child', 'eats', 'an apple'],
    ['Our neighbor', 'waters', 'the garden'],
  ],
  fr: [
    ['Je', 'bois', 'un café'],
    ['Le chat', 'regarde', 'un oiseau'],
    ['Nous', 'achetons', 'du pain'],
    ['Mon ami', 'lit', 'un livre'],
    ['Elle', 'écoute', 'la musique'],
    ['Le chien', 'cherche', 'la balle'],
    ['Tu', 'prépares', 'une soupe'],
    ['Mon frère', 'peint', 'un arbre'],
    ['Le médecin', 'écrit', 'une lettre'],
    ['Vous', 'visitez', 'le musée'],
    ['L’enfant', 'mange', 'une pomme'],
    ['Le voisin', 'arrose', 'les fleurs'],
  ],
  es: [
    ['Yo', 'bebo', 'un café'],
    ['El gato', 'mira', 'un pájaro'],
    ['Nosotros', 'compramos', 'pan fresco'],
    ['Mi amigo', 'lee', 'un libro'],
    ['Ella', 'escucha', 'música'],
    ['El perro', 'busca', 'la pelota'],
    ['Tú', 'cocinas', 'una sopa'],
    ['Mi hermano', 'pinta', 'un cuadro'],
    ['La doctora', 'escribe', 'una carta'],
    ['Ellos', 'visitan', 'el museo'],
    ['El niño', 'come', 'una manzana'],
    ['El vecino', 'riega', 'las flores'],
  ],
  it: [
    ['Io', 'bevo', 'un caffè'],
    ['Il gatto', 'guarda', 'un uccello'],
    ['Noi', 'compriamo', 'pane fresco'],
    ['Il mio amico', 'legge', 'un libro'],
    ['Lei', 'ascolta', 'la musica'],
    ['Il cane', 'cerca', 'la palla'],
    ['Tu', 'cucini', 'una zuppa'],
    ['Mio fratello', 'dipinge', 'un quadro'],
    ['Il medico', 'scrive', 'una lettera'],
    ['Loro', 'visitano', 'il museo'],
    ['Il bambino', 'mangia', 'una mela'],
    ['Il vicino', 'innaffia', 'i fiori'],
  ],
  pt: [
    ['Eu', 'bebo', 'um café'],
    ['O gato', 'observa', 'um pássaro'],
    ['Nós', 'compramos', 'pão fresco'],
    ['Meu amigo', 'lê', 'um livro'],
    ['Ela', 'ouve', 'música'],
    ['O cachorro', 'busca', 'a bola'],
    ['Você', 'cozinha', 'uma sopa'],
    ['Meu irmão', 'pinta', 'um quadro'],
    ['A médica', 'escreve', 'uma carta'],
    ['Eles', 'visitam', 'o museu'],
    ['A criança', 'come', 'uma maçã'],
    ['O vizinho', 'rega', 'as flores'],
  ],
  ja: [
    ['私は', 'コーヒーを', '飲みます'],
    ['猫は', '鳥を', '見ます'],
    ['友達は', '本を', '読みます'],
    ['私たちは', 'パンを', '買います'],
    ['彼女は', '音楽を', '聴きます'],
    ['犬は', 'ボールを', '探します'],
    ['あなたは', 'スープを', '作ります'],
    ['兄は', '絵を', '描きます'],
    ['医者は', '手紙を', '書きます'],
    ['彼らは', '公園を', '歩きます'],
    ['子供は', 'りんごを', '食べます'],
    ['隣人は', '花に水を', 'あげます'],
  ],
};

const StreamHeroRiver = React.memo(function StreamHeroRiver({ triples }) {
  const [step, setStep] = useState(0); // 0..11
  const wrapRefs = useRef([null, null, null]);
  const trackRefs = useRef([null, null, null]);
  const itemRefs = useRef([[], [], []]);
  const motionRef = useRef({
    initialized: false,
    x: [0, 0, 0],
    baseTarget: [0, 0, 0],
    stepStartMs: 0,
    prevStep: 0,
  });

  // Cycle active sentence every 3.4s without ever stopping row motion
  useEffect(() => {
    const id = setInterval(() => {
      setStep((s) => (s + 1) % 12);
    }, 3400);
    return () => clearInterval(id);
  }, []);

  // Re-measure anchor targets when step or language changes (with invisible modular wrap on 11 -> 0)
  useEffect(() => {
    const anchors = [0.43, 0.5, 0.57];
    const m = motionRef.current;

    const measureSlot = (colIdx, slotIdx) => {
      const wrap = wrapRefs.current[colIdx];
      const el = itemRefs.current[colIdx]?.[slotIdx];
      if (!wrap || !el) return 0;
      const targetX = wrap.clientWidth * anchors[colIdx];
      const elCenter = el.offsetLeft + el.offsetWidth / 2;
      return targetX - elCenter;
    };

    const nextBase = [0, 1, 2].map((colIdx) => {
      const slot = colIdx === 1 ? 35 - step : 12 + step;
      return measureSlot(colIdx, slot);
    });

    if (!m.initialized) {
      m.initialized = true;
      // Start slightly upstream so even on first paint the breeze is already gliding in
      m.x = [nextBase[0] + 18, nextBase[1] - 18, nextBase[2] + 18];
    } else if (m.prevStep === 11 && step === 0) {
      // Seamless infinite wrap: shift current x by one exact 12-item period so flow never jumps
      [0, 1, 2].forEach((colIdx) => {
        const slot12 = colIdx === 1 ? 23 : 24;
        const slot0 = colIdx === 1 ? 35 : 12;
        const periodDelta = measureSlot(colIdx, slot0) - measureSlot(colIdx, slot12);
        m.x[colIdx] += periodDelta;
      });
    }

    m.baseTarget = nextBase;
    m.stepStartMs = performance.now();
    m.prevStep = step;
  }, [step, triples]);

  // Continuous 60/120fps breeze loop: smoothly chases a steadily drifting moving target
  // so velocity gently accelerates into a gust for the next word and settles into constant cruise
  // without EVER decelerating to zero.
  useEffect(() => {
    let rafId = 0;
    let lastMs = performance.now();
    const CRUISE_SPEED = 15; // px/sec constant gentle breeze
    const CHASE_RATE = 2.6; // smooth exponential convergence into cruise

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
      lastMs = now;
      const m = motionRef.current;

      if (m.initialized) {
        const elapsed = (now - m.stepStartMs) / 1000;
        const alpha = 1 - Math.exp(-CHASE_RATE * dt);

        for (let colIdx = 0; colIdx < 3; colIdx += 1) {
          const dir = colIdx === 1 ? 1 : -1;
          // Target passes cleanly through center at ~1.1s and keeps drifting at CRUISE_SPEED
          const movingTarget = m.baseTarget[colIdx] + dir * CRUISE_SPEED * (elapsed - 1.1);
          m.x[colIdx] += (movingTarget - m.x[colIdx]) * alpha;

          const track = trackRefs.current[colIdx];
          if (track) {
            track.style.transform = `translate3d(${m.x[colIdx].toFixed(2)}px, 0, 0)`;
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="relative -ml-[max(0.75rem,env(safe-area-inset-left))] -mr-[max(0.75rem,env(safe-area-inset-right))] sm:-mx-6 mb-3 space-y-1 overflow-hidden pointer-events-none select-none"
    >
      <HeroEdgeWind />
      {[0, 1, 2].map((colIdx) => {
        const isRight = colIdx === 1;
        const base = triples.map((tr, sIdx) => ({ text: tr[colIdx], sIdx }));
        const ordered = isRight ? [...base].reverse() : base;
        const strip = [...ordered, ...ordered, ...ordered, ...ordered]; // 48 items
        const activeSlot = isRight ? 35 - step : 12 + step;

        return (
          <div
            key={`stream_hero_row_${colIdx}`}
            ref={(el) => {
              wrapRefs.current[colIdx] = el;
            }}
            className="atlas-marquee-mask overflow-hidden py-0.5"
          >
            <div
              ref={(el) => {
                trackRefs.current[colIdx] = el;
              }}
              className="flex items-center gap-1.5 w-max will-change-transform"
            >
              {strip.map((item, i) => {
                const isLit = i === activeSlot;
                return (
                  <span
                    key={`${colIdx}_${i}`}
                    ref={(el) => {
                      if (!itemRefs.current[colIdx]) itemRefs.current[colIdx] = [];
                      itemRefs.current[colIdx][i] = el;
                    }}
                    className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] leading-tight font-semibold border transition-all duration-700 whitespace-nowrap ${
                      isLit
                        ? 'bg-amber-300/22 border-amber-300/70 text-amber-100 shadow-[0_0_14px_rgba(251,191,36,0.32)]'
                        : 'bg-white/[0.025] border-white/[0.07] text-slate-400/60'
                    }`}
                  >
                    {item.text}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
});

const SentenceStream = () => {
  const { t, i18n } = useTranslation();
  const { userLanguage, userLearningLanguage } = useContext(AppContext);
  const { userWordAssociations } = useAuth();
  const uiLang = i18n.language || userLanguage || 'en';

  const effectiveTarget = getEffectiveTarget(userLanguage, userLearningLanguage);

  // Practice-only state (intentionally zero localStorage writes)
  const [streamLevel, setStreamLevel] = useState('all');
  const [blueprintMode, setBlueprintMode] = useState('auto'); // 'auto' | blueprint.id
  const [activeBlueprintId, setActiveBlueprintId] = useState(() => {
    const avail = getBlueprintsForLevel('all');
    return avail[Math.floor(Math.random() * avail.length)]?.id || 'simple_action';
  });
  const [selectedThemes, setSelectedThemes] = useState([]);
  const [showThemeDrawer, setShowThemeDrawer] = useState(false);
  const [showMobileOptions, setShowMobileOptions] = useState(false);
  const [preferSaved, setPreferSaved] = useState(true);
  const [showGlosses, setShowGlosses] = useState(true);
  const [pausedLanes, setPausedLanes] = useState({});

  const [picks, setPicks] = useState({});
  const [editingStepIdx, setEditingStepIdx] = useState(null);
  const [seed, setSeed] = useState(1);
  const [laneSeeds, setLaneSeeds] = useState({});
  const [storyLog, setStoryLog] = useState([]);
  const [copiedId, setCopiedId] = useState(null);
  const [langReadyTick, setLangReadyTick] = useState(0);

  // Ensure active source, target, and English (semantic anchor) chunks are loaded
  useEffect(() => {
    let cancelled = false;
    ensureLanguagesLoaded([userLanguage, effectiveTarget, 'en'])
      .then(() => {
        if (!cancelled) setLangReadyTick((n) => n + 1);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userLanguage, effectiveTarget]);

  // Reset picks when target language changes
  useEffect(() => {
    setPicks({});
    setEditingStepIdx(null);
  }, [effectiveTarget]);

  const availableBlueprints = useMemo(() => getBlueprintsForLevel(streamLevel), [streamLevel]);

  // Keep activeBlueprintId valid when CEFR level or blueprintMode changes
  useEffect(() => {
    if (blueprintMode !== 'auto') {
      setActiveBlueprintId(blueprintMode);
      setPicks({});
      setEditingStepIdx(null);
      return;
    }
    const stillValid = availableBlueprints.some((b) => b.id === activeBlueprintId);
    if (!stillValid && availableBlueprints.length > 0) {
      setActiveBlueprintId(availableBlueprints[0].id);
      setPicks({});
      setEditingStepIdx(null);
    }
  }, [blueprintMode, availableBlueprints, activeBlueprintId]);

  const allWords = useMemo(
    () => getAllWordsForStream(userLanguage, effectiveTarget),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userLanguage, effectiveTarget, langReadyTick]
  );

  const savedWordIds = useMemo(() => {
    const ids = new Set();
    for (const [idStr, assoc] of Object.entries(userWordAssociations || {})) {
      if (isWordMarked(assoc, effectiveTarget)) ids.add(Number(idStr));
    }
    return ids;
  }, [userWordAssociations, effectiveTarget]);

  const activeBlueprint = useMemo(
    () => BLUEPRINTS.find((b) => b.id === activeBlueprintId) || BLUEPRINTS[0],
    [activeBlueprintId]
  );

  const steps = useMemo(
    () => getBlueprintSteps(activeBlueprint.id, effectiveTarget),
    [activeBlueprint.id, effectiveTarget]
  );

  // Determine which step is currently expanded
  const firstUnpickedIdx = useMemo(
    () => steps.findIndex((s) => !picks[s.id]),
    [steps, picks]
  );

  const activeStepIdx =
    editingStepIdx !== null && editingStepIdx < steps.length
      ? editingStepIdx
      : firstUnpickedIdx;

  const streamCtx = useMemo(
    () => ({
      allWords,
      cefrLevel: streamLevel,
      selectedThemes,
      savedWordIds,
      preferSaved,
      seed,
      laneSeeds,
    }),
    [allWords, streamLevel, selectedThemes, savedWordIds, preferSaved, seed, laneSeeds]
  );

  const assembled = useMemo(
    () => assembleSentence(activeBlueprint.id, effectiveTarget, picks),
    [activeBlueprint.id, effectiveTarget, picks]
  );

  const stepRefs = useRef({});

  // Smoothly keep the newly expanded river lane visible below the sticky Sentence Bar
  useEffect(() => {
    if (activeStepIdx < 0) return;
    const stepId = steps[activeStepIdx]?.id;
    const el = stepId ? stepRefs.current[stepId] : null;
    if (el && Object.keys(picks).length > 0) {
      const t = setTimeout(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 120);
      return () => clearTimeout(t);
    }
  }, [activeStepIdx, steps, picks]);

  const handleSelectOption = useCallback(
    (step, option) => {
      // Only use base dictionary MP3 when pill matches uninflected base word;
      // otherwise speak the exact inflected text (e.g., "trinke", "einen Kaffee", "im Park")
      const spokenText = option.sepPrefix ? `${option.text} ${option.sepPrefix}` : option.text;
      speakText(
        spokenText,
        effectiveTarget,
        1.0,
        !option.isInflected && option.wordId ? { wordId: option.wordId } : null
      );

      setPicks((prev) =>
        reconcileDependentPicks({ ...prev, [step.id]: option }, step.id, effectiveTarget)
      );
      setEditingStepIdx(null);
    },
    [effectiveTarget]
  );

  const localizedFullGloss = useMemo(
    () =>
      assembled.tokens
        .map((tok) => {
          if (!tok.gloss) return '';
          return tok.wordId ? tok.gloss : localizeStreamGloss(tok.gloss, uiLang);
        })
        .filter(Boolean)
        .join(' '),
    [assembled.tokens, uiLang]
  );

  const handleNextSentence = useCallback(
    (saveToStory = true) => {
      if (saveToStory && assembled.isComplete && assembled.fullText) {
        setStoryLog((prev) => [
          {
            id: `${Date.now()}_${Math.random()}`,
            text: assembled.fullText,
            gloss: localizedFullGloss || assembled.fullGloss,
            icon: activeBlueprint.icon,
            blueprintTitle: activeBlueprint.shortTitle,
            lang: effectiveTarget,
          },
          ...prev.slice(0, 14),
        ]);
      }

      if (blueprintMode === 'auto' && availableBlueprints.length > 1) {
        const others = availableBlueprints.filter((b) => b.id !== activeBlueprintId);
        const nextBp = others[Math.floor(Math.random() * others.length)];
        setActiveBlueprintId(nextBp.id);
      }

      setPicks({});
      setEditingStepIdx(null);
      setSeed((s) => s + 1);
      setLaneSeeds({});
    },
    [
      assembled.isComplete,
      assembled.fullText,
      assembled.fullGloss,
      localizedFullGloss,
      activeBlueprint.icon,
      activeBlueprint.shortTitle,
      effectiveTarget,
      blueprintMode,
      availableBlueprints,
      activeBlueprintId,
    ]
  );

  const handleShuffleLane = useCallback((stepId) => {
    setLaneSeeds((prev) => ({ ...prev, [stepId]: (prev[stepId] || 0) + 1 }));
  }, []);

  const handleCopy = useCallback((text, id = 'current') => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  }, []);

  const toggleTheme = (themeId) => {
    setSelectedThemes((prev) =>
      prev.includes(themeId) ? prev.filter((id) => id !== themeId) : [...prev, themeId]
    );
  };

  const grammarNote = localizeBlueprintGrammarNote(activeBlueprint, effectiveTarget, uiLang);

  const toggleLanePause = (stepId) => {
    setPausedLanes((prev) => ({ ...prev, [stepId]: !prev[stepId] }));
  };

  const heroTriples = HERO_SENTENCES[effectiveTarget] || HERO_SENTENCES.de;

  const slowSentenceStatus = useSpeechStatus('draft:slow');

  const activeOptionsCount =
    (blueprintMode !== 'auto' ? 1 : 0) +
    (streamLevel !== 'all' ? 1 : 0) +
    selectedThemes.length;

  return (
    <div className="pwa-page celestial-backdrop min-h-dvh text-white">
      <div className="pt-[calc(env(safe-area-inset-top)+4rem)] sm:pt-20 pb-[calc(env(safe-area-inset-bottom)+5.5rem)] lg:pb-24 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-6 max-w-5xl mx-auto">
      {/* Compact 3-Row Animated Sentence Draft Preview — smoothly glides all 3 highlighted words into view */}
      <StreamHeroRiver triples={heroTriples} />

      {/* Ultra-Slim Draft Title Row (no dead space above the writing sheet on mobile) */}
      <div className="mb-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2 min-w-0">
            <h1 className="text-lg sm:text-3xl font-extrabold tracking-tight text-white truncate flex items-center gap-2">
              <DraftIcon className="w-5 h-5 sm:w-7 sm:h-7 text-sky-300/90 shrink-0" />
              <span className="truncate">{t('stream.title', 'Draft')}</span>
            </h1>
            <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-amber-300/80 shrink-0">
              {effectiveTarget.toUpperCase()}
            </span>
          </div>

          {/* Right Controls: Saved First + Hints on desktop; compact Options toggle on mobile */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPreferSaved((v) => !v)}
              title={t('stream.myWordsTitle')}
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors active:scale-95 ${
                preferSaved
                  ? 'bg-amber-400/20 text-amber-100'
                  : 'bg-white/[0.06] text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <FaStar className="text-[11px]" />
              <span>{t('stream.savedFirst', 'Saved first')}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowGlosses((v) => !v)}
              title={t('stream.hintsTitle')}
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors active:scale-95 ${
                showGlosses
                  ? 'bg-white/[0.08] text-white'
                  : 'bg-indigo-500/25 text-indigo-100'
              }`}
            >
              {showGlosses ? <FaEye className="text-[11px]" /> : <FaEyeSlash className="text-[11px]" />}
              <span>{showGlosses ? t('stream.glossesOn', 'Hints') : t('stream.blindMode', 'Challenge')}</span>
            </button>

            {/* Mobile-only compact Options trigger (keeps title → writing sheet tight!) */}
            <button
              type="button"
              onClick={() => setShowMobileOptions((v) => !v)}
              className={`sm:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors active:scale-95 ${
                showMobileOptions || activeOptionsCount > 0
                  ? 'bg-amber-300/20 text-amber-100'
                  : 'bg-white/[0.07] text-slate-200 hover:bg-white/12'
              }`}
            >
              <FaSliders className="text-[11px]" />
              <span>{t('stream.options')}</span>
              {activeOptionsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-300 text-slate-950 font-mono text-[10px] font-extrabold leading-tight">
                  {activeOptionsCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Filter & Option Controls: Always open on sm+, smoothly collapsible on mobile */}
        <div
          className={`${
            showMobileOptions ? 'block' : 'hidden sm:block'
          } pt-2.5 border-t border-white/10 space-y-2.5`}
        >
          {/* Mobile-only Saved First + Hints row inside Options */}
          <div className="flex sm:hidden items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setPreferSaved((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors active:scale-95 ${
                preferSaved
                  ? 'bg-amber-400/20 text-amber-100'
                  : 'bg-white/[0.06] text-slate-300 hover:text-white'
              }`}
            >
              <FaStar className="text-[11px]" />
              <span>{t('stream.savedFirst', 'Saved first')}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowGlosses((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors active:scale-95 ${
                showGlosses
                  ? 'bg-white/[0.08] text-white'
                  : 'bg-indigo-500/25 text-indigo-100'
              }`}
            >
              {showGlosses ? <FaEye className="text-[11px]" /> : <FaEyeSlash className="text-[11px]" />}
              <span>{showGlosses ? t('stream.glossesOn', 'Hints') : t('stream.blindMode', 'Challenge')}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Blueprint Dropdown */}
            <select
              value={blueprintMode}
              onChange={(e) => setBlueprintMode(e.target.value)}
              aria-label={t('stream.blueprintAria')}
              className="bg-white/[0.06] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-semibold text-white focus:outline-none focus:border-amber-300/60 max-w-full sm:max-w-[260px]"
            >
              <option value="auto" className="bg-slate-950 text-white">
                {t('stream.mixForLevel', {
                  level: streamLevel === 'all' ? t('stream.allLevels') : streamLevel.toUpperCase(),
                  count: availableBlueprints.length,
                  defaultValue: `🎲 Mix for ${streamLevel.toUpperCase()} (${availableBlueprints.length} patterns)`,
                })}
              </option>
              {LEVEL_GROUPS.map((grp) => (
                <optgroup key={grp.id} label={t(grp.key, grp.fallback)} className="bg-slate-950 text-slate-300">
                  {BLUEPRINTS.filter((b) => b.minLevel === grp.id).map((bp) => (
                    <option key={bp.id} value={bp.id} className="bg-slate-950 text-white">
                      {bp.icon} {t(`stream.blueprints.${bp.id}`, bp.title)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>

            {/* CEFR Level Selector (All + A1–C2) */}
            <div className="flex items-center gap-0.5 bg-white/[0.05] rounded-lg p-0.5">
              {['all', ...CEFR_ORDER].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setStreamLevel(lvl)}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold uppercase transition-colors ${
                    streamLevel === lvl
                      ? 'bg-white text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {lvl === 'all' ? t('stream.allLevels') : lvl}
                </button>
              ))}
            </div>

            {/* Theme Filter Button */}
            <button
              type="button"
              onClick={() => setShowThemeDrawer((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ml-auto ${
                selectedThemes.length > 0 || showThemeDrawer
                  ? 'bg-fuchsia-500/20 text-fuchsia-100'
                  : 'bg-white/[0.06] text-slate-200 hover:bg-white/10'
              }`}
            >
              <FaSliders className="text-[11px]" />
              <span>
                {selectedThemes.length > 0
                  ? t('stream.themeCount', { count: selectedThemes.length })
                  : t('stream.themes', 'Themes')}
              </span>
            </button>
          </div>

          {/* Smoothly Collapsible Multi-Theme Picker (unboxed subtle band) */}
          <div className="stream-collapse" data-open={showThemeDrawer ? 'true' : 'false'}>
            <div className="stream-collapse-inner">
              <div className="pt-2 pb-1 border-t border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
                    {t('stream.themeDrawerHint', 'Optional Theme Focus (essentials stay mixed in)')}
                  </span>
                  {selectedThemes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedThemes([])}
                      className="text-xs text-amber-200 hover:text-white inline-flex items-center gap-1"
                    >
                      <FaXmark /> {t('stream.clearAll', 'Clear all')}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {THEMES.map((th) => {
                    const active = selectedThemes.includes(th.id);
                    return (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => toggleTheme(th.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-all ${
                          active
                            ? 'bg-amber-300 text-slate-950 shadow-sm'
                            : 'bg-white/[0.06] text-slate-200 hover:bg-white/12'
                        }`}
                      >
                        <span>{th.icon}</span>
                        <span>{t(`themes.${th.id}`, th.id)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Live Sentence Stage — Tactile Lined Field-Notebook Sheet (exact 36px baseline grid) */}
      <div className="sticky top-[calc(env(safe-area-inset-top)+3.35rem)] sm:top-[64px] z-20 mb-5 rounded-2xl bg-[#f7f1e3] text-slate-900 border border-amber-900/20 shadow-[0_18px_42px_rgba(0,0,0,0.48)] overflow-hidden relative">
        {/* Classic notebook vertical rose margin line */}
        <div
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute top-0 bottom-0 left-10 w-px bg-rose-400/45 z-10"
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
                onClick={() => {
                  setPicks({});
                  setEditingStepIdx(null);
                }}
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
                  onClick={() => handleCopy(assembled.fullText, 'current')}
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
                  onClick={() => handleNextSentence(true)}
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
                    onClick={() => stepIdx >= 0 && setEditingStepIdx(stepIdx)}
                    className={`inline-flex items-center gap-1.5 h-[28px] px-2.5 rounded-md border-b-2 text-xs sm:text-sm font-bold leading-none transition-all ${
                      isCurrent
                        ? 'border-[#8a324d] bg-amber-300/55 text-[#5a1f32]'
                        : 'border-dashed border-slate-400/80 text-slate-500 hover:border-slate-600 hover:text-slate-700'
                    }`}
                  >
                    {isCurrent && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#8a324d] animate-pulse" />
                    )}
                    <span>
                      {STEP_LABEL_KEY_MAP[tok.placeholder]
                        ? t(`stream.stepLabels.${STEP_LABEL_KEY_MAP[tok.placeholder]}`, tok.placeholder)
                        : tok.placeholder}
                    </span>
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
                  onClick={() => stepIdx >= 0 && setEditingStepIdx(stepIdx)}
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

          {/* Native Gloss — sits cleanly on its own 36px ruled line */}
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

      {/* The River: Open-Canvas Stepping-Stone Steps */}
      <div className="space-y-0.5">
        {steps.map((step, idx) => {
          const chosen = picks[step.id];
          const isExpanded = idx === activeStepIdx;
          const isCompleted = Boolean(chosen) && !isExpanded;
          const isUpcoming = !chosen && !isExpanded;

          const options = isExpanded ? step.getOptions(picks, streamCtx) : [];
          const driftOptions =
            isExpanded && step.getDriftOptions ? step.getDriftOptions(picks, streamCtx) : [];
          const hasDriftRiver = (!step.closedClass && options.length > 0) || driftOptions.length > 0;
          const isLanePaused = Boolean(pausedLanes[step.id]);

          const rowCount = step.closedClass
            ? 1
            : options.length > 16
            ? 3
            : options.length > 8
            ? 2
            : 1;
          const rows = isExpanded
            ? step.closedClass
              ? driftOptions.length > 0
                ? [driftOptions]
                : []
              : splitIntoRows(options, rowCount)
            : [];
          const chosenAssoc = chosen?.wordId ? userWordAssociations?.[chosen.wordId] : null;
          const chosenBg = hasColor(chosenAssoc?.highlightColor) ? chosenAssoc.highlightColor : null;

          return (
            <section
              key={`${activeBlueprint.id}_${step.id}`}
              ref={(el) => {
                stepRefs.current[step.id] = el;
              }}
              className={`scroll-mt-44 transition-all duration-300 ${
                isExpanded
                  ? 'relative my-2 rounded-2xl px-3 sm:px-4 py-3.5 bg-[radial-gradient(ellipse_at_top,rgba(154,48,82,0.36),rgba(92,24,46,0.18)_58%,rgba(45,12,24,0.06)_100%)] border border-white/50 overflow-hidden'
                  : `py-3 border-b border-white/10 last:border-b-0 ${isUpcoming ? 'opacity-45' : 'opacity-100'}`
              }`}
            >
              {isExpanded && <ActiveStepWind />}
              {/* Step Header / Collapsed Frozen Row */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (isCompleted) setEditingStepIdx(idx);
                  else if (isExpanded && chosen) setEditingStepIdx(null);
                  else if (isUpcoming && idx <= firstUnpickedIdx) setEditingStepIdx(idx);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (isCompleted) setEditingStepIdx(idx);
                    else if (isExpanded && chosen) setEditingStepIdx(null);
                  }
                }}
                className={`relative z-10 py-1 flex items-center justify-between gap-2.5 ${
                  isCompleted || (isExpanded && chosen) ? 'cursor-pointer group' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
                  <span
                    className={`font-mono text-sm font-semibold tabular-nums w-6 shrink-0 ${
                      isCompleted
                        ? 'text-emerald-300'
                        : isExpanded
                        ? 'text-amber-300'
                        : 'text-slate-500'
                    }`}
                  >
                    {isCompleted ? '✓' : `0${idx + 1}`}
                  </span>

                  <span
                    className={`text-sm sm:text-base font-bold tracking-tight inline-flex items-center gap-1.5 ${
                      isExpanded ? 'text-white' : 'text-slate-200'
                    }`}
                  >
                    <span>
                      {STEP_LABEL_KEY_MAP[step.label]
                        ? t(`stream.stepLabels.${STEP_LABEL_KEY_MAP[step.label]}`, step.label)
                        : step.label}
                    </span>
                    {isExpanded && (
                      <svg
                        viewBox="0 0 26 22"
                        fill="none"
                        aria-hidden="true"
                        className="w-5 h-5 text-amber-300 shrink-0 overflow-visible"
                      >
                        {/* Animated ink squiggle drawn beneath the pencil tip */}
                        <path
                          d="M3.5 19.2 Q 6.2 17.6, 8.8 19.2 T 14.2 19.2 T 19 19"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          className="ww-pencil-line"
                        />
                        {/* Animated writing pencil */}
                        <g className="ww-pencil-write">
                          <path
                            d="M11.6 3.2 L14.4 6 L6.8 13.6 L3.6 14.4 L4.4 11.2 Z"
                            fill="currentColor"
                            stroke="currentColor"
                            strokeWidth="1.1"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M12.6 2.2 L15.4 5 L14.4 6 L11.6 3.2 Z"
                            fill="#fde68a"
                          />
                        </g>
                      </svg>
                    )}
                  </span>

                  <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-slate-400">
                    · {localizeGrammarTag(step.grammarTag, uiLang)}
                  </span>

                  {/* Frozen Chosen Stepping Stone Pill (when collapsed) */}
                  {isCompleted && chosen && (
                    <span
                      style={chosenBg ? { backgroundColor: chosenBg } : undefined}
                      className={`stream-token-pop inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold border ${
                        chosenBg
                          ? 'text-slate-950 border-white/60'
                          : 'bg-amber-300/15 text-amber-100 border-amber-300/35'
                      }`}
                    >
                      {hasDoodle(chosenAssoc?.doodle) ? (
                        <DoodleSvg doodle={chosenAssoc.doodle} className="w-5 h-5" />
                      ) : chosenAssoc?.emoji ? (
                        <span>{chosenAssoc.emoji}</span>
                      ) : null}
                      <span>{chosen.text}</span>
                      {showGlosses && chosen.gloss && (() => {
                        const g = chosen.wordId
                          ? chosen.gloss
                          : localizeStreamGloss(chosen.gloss, uiLang);
                        if (!g || g.trim().toLowerCase() === (chosen.text || '').trim().toLowerCase()) {
                          return null;
                        }
                        return (
                          <span
                            className={`text-[11px] font-medium ${
                              chosenBg ? 'text-slate-700' : 'text-amber-200/80'
                            }`}
                          >
                            · {g}
                          </span>
                        );
                      })()}
                    </span>
                  )}
                </div>

                {/* Right-side Per-River Actions: Change (collapsed) OR Pause + Fresh Words (expanded river) */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {isCompleted && (
                    <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400 group-hover:text-amber-200 transition-colors">
                      {t('stream.change', 'Change')}
                    </span>
                  )}
                  {isExpanded && hasDriftRiver && (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleLanePause(step.id);
                        }}
                        title={isLanePaused ? t('stream.resumeRiver') : t('stream.pauseRiver')}
                        aria-label={isLanePaused ? t('stream.resumeRiver') : t('stream.pauseRiver')}
                        className={`p-1.5 rounded-lg text-xs transition-colors active:scale-95 ${
                          isLanePaused
                            ? 'bg-amber-300/20 text-amber-200'
                            : 'bg-white/[0.06] text-slate-300 hover:text-white hover:bg-white/12'
                        }`}
                      >
                        {isLanePaused ? (
                          <FaPlay className="text-[10px]" />
                        ) : (
                          <FaPause className="text-[10px]" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleShuffleLane(step.id);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.07] hover:bg-white/15 text-xs font-semibold text-amber-200 hover:text-white active:scale-95 transition-all"
                      >
                        <FaShuffle className="text-[11px]" />
                        <span>{t('stream.freshWords', 'Fresh words')}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Smoothly Expanding / Collapsing Multi-Row Drifting River Directly on Canvas */}
              <div
                className="relative z-10 -mx-3 sm:-mx-4 stream-collapse"
                data-open={isExpanded ? 'true' : 'false'}
              >
                <div className="stream-collapse-inner">
                  <div className="pt-2 pb-2.5 space-y-2.5">
                    {/* Static Closed-Class Options (Pronouns, Modals, Question Words) */}
                    {step.closedClass && (
                      <div className="flex flex-wrap items-center justify-center gap-1.5 px-3 sm:px-4 py-1">
                        {options.map((opt, optIdx) => (
                          <StreamWordPill
                            key={`${step.id}_${opt.key}`}
                            option={opt}
                            assoc={opt.wordId ? userWordAssociations?.[opt.wordId] : null}
                            showGloss={showGlosses}
                            uiLang={uiLang}
                            isSelected={chosen?.key === opt.key}
                            onSelect={(o) => handleSelectOption(step, o)}
                            fadeDelayMs={Math.min(optIdx * 24, 180)}
                          />
                        ))}
                      </div>
                    )}

                    {/* Drifting River Rows (open-class nouns/verbs/adjs OR animate people/animal subjects under Who?) */}
                    {rows.length > 0 && (
                      <div
                        className={`flex flex-col gap-1.5 ${isLanePaused ? 'stream-paused' : ''}`}
                      >
                        {step.closedClass && (
                          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400/80 text-center">
                            {t('stream.orPickPerson')}
                          </p>
                        )}
                        {rows.map((rowItems, rIdx) => {
                          const driftRight = rIdx % 2 === 1;
                          const minHalf = 14;
                          const repeatTimes = Math.max(1, Math.ceil(minHalf / rowItems.length));
                          const half = [];
                          for (let k = 0; k < repeatTimes; k += 1) {
                            half.push(...rowItems);
                          }
                          const loopItems = [...half, ...half];
                          const durationSec = Math.max(36, half.length * 4.2 + rIdx * 4);
                          return (
                            <div
                              key={`${step.id}_row_${rIdx}_${laneSeeds[step.id] || 0}`}
                              className="stream-row-wrap stream-marquee-mask overflow-x-auto no-scrollbar pt-2.5 pb-1"
                            >
                              <div
                                style={{ '--stream-duration': `${durationSec}s` }}
                                className={`${
                                  driftRight ? 'stream-track-right' : 'stream-track-left'
                                } gap-2.5 pr-2.5 items-center`}
                              >
                                {loopItems.map((opt, i) => (
                                  <StreamWordPill
                                    key={`${opt.key}_${i}`}
                                    option={opt}
                                    assoc={opt.wordId ? userWordAssociations?.[opt.wordId] : null}
                                    showGloss={showGlosses}
                                    uiLang={uiLang}
                                    isSelected={chosen?.key === opt.key}
                                    onSelect={(o) => handleSelectOption(step, o)}
                                    fadeDelayMs={i < rowItems.length ? Math.min(i * 22, 180) : 0}
                                  />
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Completion Strip — Clean Left-Accented Callout */}
      {assembled.isComplete && (
        <div className="stream-fade-in mt-6 border-l-2 border-amber-300 bg-amber-300/[0.06] pl-4 pr-3 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-extrabold text-amber-200">
              {t('stream.completeTitle', '✨ Sentence complete!')}
            </p>
            <p className="text-xs text-slate-300/90 mt-0.5">
              {t(
                'stream.completeSubtitle',
                'Tap any collapsed step above to swap a word, or hop into the next sentence.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleNextSentence(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold shadow-lg shadow-amber-500/20 transition-all active:scale-95"
          >
            <span>{t('stream.nextSentence', 'Next Sentence')}</span>
            <FaArrowRight />
          </button>
        </div>
      )}

      {/* Session Story Log — Ruled Editorial Journal (ephemeral — zero localStorage) */}
      {storyLog.length > 0 && (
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
                  handleCopy(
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
                onClick={() => setStoryLog([])}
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
      )}
      </div>
    </div>
  );
};

export default SentenceStream;
