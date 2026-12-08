import React, { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppContext } from '../contexts/AppContext';
import { useNotification } from '../contexts/NotificationContext';
import {
  FaCompass,
  FaArrowRight,
  FaRoute,
  FaStar,
  FaClock,
  FaVolumeHigh,
  FaDownload,
  FaKeyboard,
  FaGithub,
  FaGlobe,
  FaMobileScreenButton,
  FaCheck,
  FaLightbulb,
  FaCommentDots,
} from 'react-icons/fa6';

const HIGHLIGHTS = [
  {
    icon: <FaRoute className="text-amber-300" />,
    title: 'Archipelago Path',
    body: 'Instead of scrolling flat flashcard tables, wander along a swaying semantic trail of cozy 1-to-10-word mini-islands linked by starry bridges.',
  },
  {
    icon: <FaGlobe className="text-sky-300" />,
    title: '2,578 Words · 7 Languages',
    body: 'Switch freely between English, German, French, Spanish, Italian, Portuguese, and Japanese across CEFR levels A1–C2 and 20 everyday situational themes.',
  },
  {
    icon: <FaStar className="text-rose-200" />,
    title: 'Visual Memory Personalization',
    body: 'Mark words with pastel highlighter swipes and emoji memory stickers, then filter to your own ⭐ Saved constellation anytime.',
  },
  {
    icon: <FaClock className="text-emerald-300" />,
    title: 'Quiz Mode & Spaced Repetition',
    body: 'Adding a highlight or sticker queues a word for spaced review (1d → 3d → 7d → 14d → 30d → 60d). Review Due tests recall with Choice, Flip, or Type Meaning, and marking a word Mastered graduates it out of the queue.',
  },
  {
    icon: <FaVolumeHigh className="text-indigo-300" />,
    title: 'Context, Breakdowns & Neural Audio',
    body: 'Every word includes contextual example sentences, literal compound breakdowns, a 7-language polyglot peek (with Japanese kana & romaji), and studio Neural TTS audio with 0.7× slow playback.',
  },
  {
    icon: <FaDownload className="text-amber-200" />,
    title: 'Offline-Ready, Private & Portable',
    body: 'Installable as a Progressive Web App that works offline. Your progress stays in your browser with JSON backup/restore and Flashcards CSV export for Anki, Quizlet, Excel, or Google Sheets.',
  },
];

const SHORTCUTS = [
  { keys: '← ↑ ↓ →', desc: 'Hop between neighboring words on the map' },
  { keys: 'Space', desc: 'Listen to the selected word' },
  { keys: 'Shift + Space', desc: 'Listen to the contextual example sentence' },
  { keys: '1 – 4 / Enter', desc: 'Answer in Quiz Mode and jump to the next word' },
  { keys: 'Esc', desc: 'Close an open picker or dismiss the word card' },
  { keys: 'Drag / Pinch', desc: 'Pan and zoom smoothly across constellations' },
];

const About = () => {
  const navigate = useNavigate();
  const { resetOnboardingTips } = useContext(AppContext);
  const { addNotification } = useNotification();
  const [installEvent, setInstallEvent] = useState(null);
  const [isStandalone, setIsStandalone] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  });

  const isIos =
    typeof navigator !== 'undefined' &&
    /iphone|ipad|ipod/i.test(navigator.userAgent);

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setInstallEvent(e);
    };
    const onInstalled = () => {
      setIsStandalone(true);
      setInstallEvent(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!installEvent) return;
    installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    if (outcome === 'accepted') {
      setIsStandalone(true);
    }
    setInstallEvent(null);
  };

  const handleReplayTips = () => {
    resetOnboardingTips();
    addNotification('Onboarding tips enabled — tap any word on the map!', 'info', 3500);
    navigate('/');
  };

  return (
    <div className="pwa-page celestial-backdrop min-h-dvh text-white pt-[calc(env(safe-area-inset-top)+5.25rem)] pb-16 px-4 sm:px-6 relative z-10">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Centered Editorial Field-Guide Hero (distinct from Atlas's left-aligned progress dashboard) */}
        <section className="text-center space-y-5 pt-2 sm:pt-4">
          <div className="inline-flex flex-col items-center gap-3">
            <span className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[rgb(var(--ww-accent-bright))] via-[rgb(var(--ww-accent))] to-amber-500 flex items-center justify-center shadow-xl shadow-[rgb(var(--ww-accent)/0.45)] border border-white/25">
              <FaCompass className="text-white text-2xl" />
            </span>
            <span className="px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/35 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-200">
              Field Guide &amp; Story
            </span>
          </div>

          <h1 className="font-pacifico text-4xl sm:text-5xl text-white drop-shadow">
            Word Wanderer
          </h1>

          <p className="text-sm sm:text-base text-slate-200/95 leading-relaxed max-w-2xl mx-auto">
            An interactive spatial vocabulary atlas designed to make language learning feel
            more like exploring a night sky than grinding through a spreadsheet. Tap a word
            to hear studio neural audio, attach highlights and emoji memory stickers, and
            revisit words right when they’re due for review.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[rgb(var(--ww-accent-grad-from))] to-[rgb(var(--ww-accent))] hover:brightness-110 text-white text-xs sm:text-sm font-bold shadow-md transition-all"
            >
              <span>Start Wandering</span>
              <FaArrowRight className="text-xs" />
            </Link>
            <button
              type="button"
              onClick={handleReplayTips}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/40 text-amber-100 text-xs sm:text-sm font-semibold transition-colors"
            >
              <FaLightbulb className="text-amber-300 text-xs" />
              <span>Show Onboarding Tips</span>
            </button>
            <a
              href="https://github.com/Spekachu/Word-Wanderer/issues"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <FaCommentDots className="text-sky-300 text-xs" />
              <span>Send Feedback</span>
            </a>
            {isStandalone ? (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-xs font-semibold">
                <FaCheck className="text-[11px]" />
                Installed · Offline Ready
              </span>
            ) : installEvent ? (
              <button
                type="button"
                onClick={handleInstall}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold shadow-md transition-colors"
              >
                <FaMobileScreenButton />
                <span>Install App (Offline)</span>
              </button>
            ) : null}
          </div>

          {!isStandalone && isIos && (
            <p className="text-xs text-slate-300 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 inline-block">
              📱 On iPhone or iPad: tap <strong className="text-white">Share</strong> →{' '}
              <strong className="text-white">Add to Home Screen</strong> to install Word Wanderer for full-screen offline use.
            </p>
          )}
        </section>

        {/* Decorative Editorial Divider */}
        <div className="flex items-center justify-center gap-4 text-amber-300/40">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-300/30" />
          <span className="text-xs tracking-[0.35em]">✦ ✦ ✦</span>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-300/30" />
        </div>

        {/* Cross-Language Mnemonic Superpower */}
        <section
          className="backdrop-blur-xl border-l-4 border-l-amber-300 border border-amber-300/25 rounded-2xl p-5 sm:p-6 flex items-start gap-4"
          style={{ background: 'var(--ww-callout-grad)' }}
        >
          <div className="w-11 h-11 rounded-2xl bg-amber-400/15 border border-amber-300/35 flex items-center justify-center text-2xl shrink-0">
            ✨
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base sm:text-lg font-extrabold text-amber-200">
              Learn One Language, Jump-Start the Next
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              Every highlight color and emoji memory sticker you assign is tied to the{' '}
              <strong className="text-white">concept</strong> rather than a single language.
              When you fill out a constellation in one language and later switch to another,
              all of your visual mnemonic connections carry right over—giving you an instant
              mental anchor for every word in your next language.
            </p>
          </div>
        </section>

        {/* Editorial 2-Column Numbered Feature Guide */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              How Word Wanderer Works
            </h2>
            <span className="text-[11px] font-mono uppercase tracking-widest text-amber-200/75">
              6 Core Pillars
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {HIGHLIGHTS.map((item, idx) => (
              <div
                key={item.title}
                className="bg-slate-950/40 backdrop-blur-xl border border-white/10 rounded-2xl p-5 flex items-start gap-4"
              >
                <div className="flex flex-col items-center gap-1 shrink-0">
                  <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center text-base">
                    {item.icon}
                  </div>
                  <span className="font-mono text-[10px] font-bold text-slate-500">
                    0{idx + 1}
                  </span>
                </div>
                <div className="space-y-1 min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-slate-300 leading-relaxed">
                    {item.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Shortcuts & Tips */}
        <section className="bg-slate-950/45 backdrop-blur-xl border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <FaKeyboard className="text-amber-300 text-lg" />
              <h2 className="text-lg sm:text-xl font-bold text-white">
                Keyboard &amp; Navigation Shortcuts
              </h2>
            </div>
            <button
              type="button"
              onClick={handleReplayTips}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200 hover:text-amber-100 transition-colors"
            >
              <FaLightbulb className="text-[11px]" />
              <span>Replay map tips</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SHORTCUTS.map((sc) => (
              <div
                key={sc.keys}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10"
              >
                <span className="text-xs text-slate-300">{sc.desc}</span>
                <kbd className="shrink-0 px-2 py-1 rounded-lg bg-white/10 border border-white/15 font-mono text-[11px] font-bold text-amber-200">
                  {sc.keys}
                </kbd>
              </div>
            ))}
          </div>
        </section>

        {/* Creator & Links */}
        <section className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-rose-200">
              Built with care
            </p>
            <p className="text-sm sm:text-base font-semibold text-white">
              Created by Spencer Johnson
            </p>
            <p className="text-xs text-slate-400">
              100% static React app hosted on GitHub Pages · No trackers, no ads, no lock-in.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="https://github.com/Spekachu/Word-Wanderer/issues"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors"
            >
              <FaCommentDots className="text-xs text-sky-300" />
              <span>Feedback</span>
            </a>
            <a
              href="https://spekachu.github.io/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors"
            >
              <FaGlobe className="text-xs text-amber-300" />
              <span>Portfolio</span>
            </a>
            <a
              href="https://github.com/Spekachu/Word-Wanderer"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors"
            >
              <FaGithub className="text-sm" />
              <span>Source on GitHub</span>
            </a>
          </div>
        </section>
      </div>
    </div>
  );
};

export default About;
