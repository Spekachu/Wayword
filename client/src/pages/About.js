import React, { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AppContext } from '../contexts/AppContext';
import { useNotification } from '../contexts/NotificationContext';
import {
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
import WordWandererLogo from '../components/WordWandererLogo';
import { APP_VERSION } from '../version';

const HIGHLIGHTS = [
  { icon: <FaRoute className="text-amber-300" />, titleKey: 'about.p1Title', bodyKey: 'about.p1Body' },
  { icon: <FaGlobe className="text-sky-300" />, titleKey: 'about.p2Title', bodyKey: 'about.p2Body' },
  { icon: <FaStar className="text-rose-200" />, titleKey: 'about.p3Title', bodyKey: 'about.p3Body' },
  { icon: <FaClock className="text-emerald-300" />, titleKey: 'about.p4Title', bodyKey: 'about.p4Body' },
  { icon: <FaVolumeHigh className="text-indigo-300" />, titleKey: 'about.p5Title', bodyKey: 'about.p5Body' },
  { icon: <FaDownload className="text-amber-200" />, titleKey: 'about.p6Title', bodyKey: 'about.p6Body' },
];

const SHORTCUTS = [
  { keys: '← ↑ ↓ →', descKey: 'about.scArrows' },
  { keys: 'Space', descKey: 'about.scSpace' },
  { keys: 'Shift + Space', descKey: 'about.scShiftSpace' },
  { keys: '1 – 4 / Enter', descKey: 'about.scQuiz' },
  { keys: 'Esc', descKey: 'about.scEsc' },
  { keysKey: 'about.scDragKeys', descKey: 'about.scDrag' },
];

const About = () => {
  const { t } = useTranslation();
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
    addNotification(t('tips.enabledToast'), 'info', 3500);
    navigate('/');
  };

  return (
    <div className="pwa-page celestial-backdrop min-h-dvh text-white pt-[calc(env(safe-area-inset-top)+5.5rem)] pb-[calc(env(safe-area-inset-bottom)+5.5rem)] lg:pb-20 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6 relative z-10">
      <div className="max-w-4xl mx-auto space-y-14">
        {/* Centered Editorial Field-Guide Hero */}
        <section className="text-center space-y-5 pt-2 sm:pt-6">
          <div className="inline-flex flex-col items-center gap-3.5">
            <span className="w-14 h-14 rounded-2xl overflow-hidden bg-gradient-to-br from-[#5a243d] via-[#3a1d28] to-[#1e1226] flex items-center justify-center shadow-xl shadow-black/50 border border-amber-300/35">
              <WordWandererLogo className="w-full h-full" />
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.26em] text-amber-300/85">
              {t('about.badge')}
            </span>
          </div>

          <h1 className="font-pacifico text-5xl sm:text-6xl text-white drop-shadow leading-tight">
            Wayword
          </h1>

          <p className="text-sm sm:text-base text-slate-300/95 leading-relaxed max-w-xl mx-auto">
            {t('about.intro')}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[rgb(var(--ww-accent-grad-from))] to-[rgb(var(--ww-accent))] hover:brightness-110 text-white text-xs sm:text-sm font-bold shadow-md transition-all"
            >
              <span>{t('about.startWandering')}</span>
              <FaArrowRight className="text-xs" />
            </Link>
            <button
              type="button"
              onClick={handleReplayTips}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-amber-200 text-xs sm:text-sm font-semibold transition-colors"
            >
              <FaLightbulb className="text-amber-300 text-xs" />
              <span>{t('about.showTips')}</span>
            </button>
            <a
              href="https://github.com/Spekachu/Wayword/issues"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 hover:text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <FaCommentDots className="text-sky-300 text-xs" />
              <span>{t('about.sendFeedback')}</span>
            </a>
            {isStandalone ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 text-emerald-300 font-mono text-[11px] uppercase tracking-wider">
                <FaCheck className="text-[11px]" />
                {t('about.installedBadge')}
              </span>
            ) : installEvent ? (
              <button
                type="button"
                onClick={handleInstall}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-slate-950 text-xs sm:text-sm font-extrabold shadow-md transition-colors"
              >
                <FaMobileScreenButton />
                <span>{t('about.installApp')}</span>
              </button>
            ) : null}
          </div>

          {!isStandalone && isIos && (
            <p className="text-xs text-slate-400 pt-1">
              📱 {t('about.iosInstallPrefix')}{' '}
              <strong className="text-white">{t('about.iosShare')}</strong> →{' '}
              <strong className="text-white">{t('about.iosAddHome')}</strong>{' '}
              {t('about.iosInstallSuffix')}
            </p>
          )}
        </section>

        {/* Decorative Editorial Divider */}
        <div className="flex items-center justify-center gap-4 text-amber-300/40">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-300/30" />
          <span className="text-xs tracking-[0.35em]">✦ ✦ ✦</span>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-300/30" />
        </div>

        {/* Cross-Language Mnemonic Superpower — Unboxed Editorial Pull-Quote */}
        <section className="max-w-2xl mx-auto border-l-2 border-amber-300/75 pl-5 sm:pl-7 py-1 space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-300/85">
            ✨ {t('about.crossLangTitle')}
          </p>
          <p className="text-sm sm:text-base text-slate-200/95 leading-relaxed">
            {t('about.crossLangBody1')}{' '}
            <strong className="text-white font-bold">{t('about.crossLangConcept')}</strong>{' '}
            {t('about.crossLangBody2')}
          </p>
        </section>

        {/* 01 · How It Works — Open 2-Column Numbered Editorial Guide */}
        <section className="space-y-7 pt-2">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/10 pb-3.5">
            <div className="space-y-1">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-300/80">
                01 · {t('about.sixPillars')}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {t('about.howItWorks')}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
            {HIGHLIGHTS.map((item, idx) => (
              <div key={item.titleKey} className="flex items-start gap-4">
                <span className="font-mono text-2xl font-light text-amber-300/45 leading-none pt-0.5 tabular-nums shrink-0">
                  0{idx + 1}
                </span>
                <div className="space-y-1.5 min-w-0">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span className="text-sm opacity-90">{item.icon}</span>
                    <span>{t(item.titleKey)}</span>
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300/85 leading-relaxed">
                    {t(item.bodyKey)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 02 · Shortcuts & Tips — Clean Ruled Two-Column Index */}
        <section className="space-y-5 pt-2">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/10 pb-3.5">
            <div className="space-y-1">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-300/80 flex items-center gap-1.5">
                <FaKeyboard className="text-xs" /> 02 · Controls
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {t('about.shortcutsTitle')}
              </h2>
            </div>
            <button
              type="button"
              onClick={handleReplayTips}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200/90 hover:text-amber-100 transition-colors"
            >
              <FaLightbulb className="text-[11px]" />
              <span>{t('about.replayTips')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10">
            {SHORTCUTS.map((sc) => (
              <div
                key={sc.descKey}
                className="flex items-center justify-between gap-4 py-3 border-b border-white/[0.08]"
              >
                <span className="text-xs sm:text-sm text-slate-300/90">{t(sc.descKey)}</span>
                <kbd className="shrink-0 px-2 py-0.5 rounded bg-white/[0.07] font-mono text-[11px] font-semibold text-amber-200">
                  {sc.keysKey ? t(sc.keysKey) : sc.keys}
                </kbd>
              </div>
            ))}
          </div>
        </section>

        {/* Creator & Links — Open Editorial Colophon */}
        <section className="pt-2 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6">
          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-300/80">
              {t('about.builtWithCare')} · v{APP_VERSION}
            </p>
            <p className="text-base font-bold text-white">{t('about.createdBy')}</p>
            <p className="text-xs text-slate-400 max-w-md">{t('about.footerNote')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-5 shrink-0 text-xs font-semibold">
            <a
              href="https://github.com/Spekachu/Wayword/issues"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
            >
              <FaCommentDots className="text-xs text-sky-300" />
              <span>{t('about.feedback')}</span>
            </a>
            <a
              href="https://spekachu.github.io/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
            >
              <FaGlobe className="text-xs text-amber-300" />
              <span>{t('about.portfolio')}</span>
            </a>
            <a
              href="https://github.com/Spekachu/Wayword"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
            >
              <FaGithub className="text-sm" />
              <span>{t('about.sourceOnGithub')}</span>
            </a>
          </div>
        </section>
      </div>
    </div>
  );
};

export default About;
