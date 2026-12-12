import React, { useState, useEffect, useRef } from 'react';
import { HeroEdgeWind } from './DraftWindOverlays';

export const HERO_SENTENCES = {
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
  const [inView, setInView] = useState(true);
  const rootRef = useRef(null);
  const wrapRefs = useRef([null, null, null]);
  const trackRefs = useRef([null, null, null]);
  const itemRefs = useRef([[], [], []]);
  const motionRef = useRef({
    initialized: false,
    x: [0, 0, 0],
    baseTarget: [0, 0, 0],
    stepStartMs: 0,
    pausedAtMs: 0,
    prevStep: 0,
  });

  // Pause animation & timers when scrolled out of view to save mobile CPU/battery
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Cycle active sentence every 3.4s while visible (and motion not reduced)
  useEffect(() => {
    if (!inView) return undefined;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }
    const id = setInterval(() => {
      setStep((s) => (s + 1) % 12);
    }, 3400);
    return () => clearInterval(id);
  }, [inView]);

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
      m.x = [nextBase[0] + 18, nextBase[1] - 18, nextBase[2] + 18];
      // Immediately position tracks once so reduced-motion still shows centered sentence
      [0, 1, 2].forEach((colIdx) => {
        const track = trackRefs.current[colIdx];
        if (track) {
          track.style.transform = `translate3d(${nextBase[colIdx].toFixed(2)}px, 0, 0)`;
        }
      });
    } else if (m.prevStep === 11 && step === 0) {
      [0, 1, 2].forEach((colIdx) => {
        const slot12 = colIdx === 1 ? 23 : 24;
        const slot0 = colIdx === 1 ? 35 : 12;
        const periodDelta = measureSlot(colIdx, slot0) - measureSlot(colIdx, slot12);
        m.x[colIdx] += periodDelta;
      });
    }

    m.baseTarget = nextBase;
    m.stepStartMs = performance.now();
    m.pausedAtMs = 0;
    m.prevStep = step;
  }, [step, triples]);

  // Continuous 60/120fps breeze loop (paused off-screen and under prefers-reduced-motion)
  useEffect(() => {
    const m = motionRef.current;
    if (!inView) {
      if (!m.pausedAtMs) m.pausedAtMs = performance.now();
      return undefined;
    }
    if (m.pausedAtMs) {
      // Shift stepStartMs forward by the off-screen pause duration so elapsed resumes seamlessly
      m.stepStartMs += performance.now() - m.pausedAtMs;
      m.pausedAtMs = 0;
    }
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }
    let rafId = 0;
    let lastMs = performance.now();
    const CRUISE_SPEED = 15;
    const CHASE_RATE = 2.6;

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
      lastMs = now;
      const mCur = motionRef.current;

      if (mCur.initialized) {
        const elapsed = Math.min(3.6, Math.max(0, (now - mCur.stepStartMs) / 1000));
        const alpha = 1 - Math.exp(-CHASE_RATE * dt);

        for (let colIdx = 0; colIdx < 3; colIdx += 1) {
          const dir = colIdx === 1 ? 1 : -1;
          const movingTarget = mCur.baseTarget[colIdx] + dir * CRUISE_SPEED * (elapsed - 1.1);
          mCur.x[colIdx] += (movingTarget - mCur.x[colIdx]) * alpha;

          const track = trackRefs.current[colIdx];
          if (track) {
            track.style.transform = `translate3d(${mCur.x[colIdx].toFixed(2)}px, 0, 0)`;
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView]);

  return (
    <div
      ref={rootRef}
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
              className="flex items-center gap-2 w-max will-change-transform"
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

export default StreamHeroRiver;
