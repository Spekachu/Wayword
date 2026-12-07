import React, { useMemo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useTranslation } from 'react-i18next';
import {
  FaQrcode,
  FaCopy,
  FaCheck,
  FaShareNodes,
  FaXmark,
  FaArrowDown,
  FaWandMagicSparkles,
} from 'react-icons/fa6';
import { useAuth } from '../contexts/AuthContext';
import { useNotification } from '../contexts/NotificationContext';
import {
  buildSyncLink,
  decodeSyncCode,
  summarizeSyncPayload,
} from '../utils/syncLink';

const SyncModal = ({ isOpen, onClose }) => {
  const { t } = useTranslation();
  const { exportProgressJson, importProgressJson } = useAuth();
  const { addNotification } = useNotification();
  const [tab, setTab] = useState('send'); // 'send' | 'receive'
  const [copied, setCopied] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteError, setPasteError] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setCopied(false);
      setPasteText('');
      setPasteError('');
      setTab('send');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const syncInfo = useMemo(() => {
    if (!isOpen) return null;
    return buildSyncLink(exportProgressJson());
  }, [isOpen, exportProgressJson]);

  const decodedPreview = useMemo(() => {
    const trimmed = pasteText.trim();
    if (!trimmed) return null;
    try {
      const payload = decodeSyncCode(trimmed);
      return { payload, summary: summarizeSyncPayload(payload), error: null };
    } catch (err) {
      return {
        payload: null,
        summary: null,
        error: err?.message || t('sync.invalidLink'),
      };
    }
  }, [pasteText, t]);

  if (!isOpen || !syncInfo) return null;

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const hasProgress = syncInfo.wordCount > 0;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(syncInfo.url);
      setCopied(true);
      addNotification(t('sync.copiedToast'), 'success', 2800);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      addNotification(t('sync.copyFailedToast'), 'error', 4000);
    }
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        title: t('sync.shareTitle'),
        text: t('sync.shareText', { count: syncInfo.wordCount }),
        url: syncInfo.url,
      });
    } catch (err) {
      // User dismissed share sheet — ignore AbortError
      if (err?.name !== 'AbortError') {
        handleCopy();
      }
    }
  };

  const handleMergePasted = () => {
    if (!decodedPreview?.payload) {
      setPasteError(decodedPreview?.error || t('sync.pasteValidPrompt'));
      return;
    }
    try {
      const count = importProgressJson(decodedPreview.payload);
      addNotification(t('sync.mergedToast', { count }), 'success', 4000);
      onClose();
    } catch (err) {
      setPasteError(err?.message || t('sync.mergeFailed'));
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('sync.title')}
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
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center text-rose-200">
              <FaQrcode />
            </span>
            <div>
              <h2 className="text-base font-bold leading-tight">{t('sync.title')}</h2>
              <p className="text-[11px] text-rose-100/80">{t('sync.subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('sync.close')}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <FaXmark />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-white/5 border border-white/10">
            <button
              type="button"
              onClick={() => setTab('send')}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition-all inline-flex items-center justify-center gap-1.5 ${
                tab === 'send'
                  ? 'bg-[rgb(var(--ww-accent))] text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <FaQrcode className="text-[11px]" /> {t('sync.sendTab')}
            </button>
            <button
              type="button"
              onClick={() => setTab('receive')}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition-all inline-flex items-center justify-center gap-1.5 ${
                tab === 'receive'
                  ? 'bg-[rgb(var(--ww-accent))] text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <FaArrowDown className="text-[11px]" /> {t('sync.receiveTab')}
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {tab === 'send' ? (
            !hasProgress ? (
              <div className="py-8 px-4 text-center space-y-2 rounded-2xl bg-white/5 border border-white/10">
                <p className="text-2xl">✨</p>
                <p className="text-sm font-bold text-white">{t('sync.emptyTitle')}</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {t('sync.emptyBody')}
                </p>
              </div>
            ) : (
              <>
                {syncInfo.qrFits ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="p-3.5 bg-white rounded-2xl shadow-lg">
                      <QRCodeSVG
                        value={syncInfo.url}
                        size={200}
                        level="L"
                        bgColor="#ffffff"
                        fgColor="#1a1220"
                      />
                    </div>
                    <p className="text-xs text-slate-300 text-center">
                      {t('sync.scanHint', { count: syncInfo.wordCount })}
                    </p>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-amber-400/10 border border-amber-300/30 text-xs text-amber-100 leading-relaxed">
                    {t('sync.qrTooLarge', { count: syncInfo.wordCount })}
                  </div>
                )}

                {/* Share / Copy Buttons */}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white transition-colors"
                  >
                    {copied ? <FaCheck className="text-emerald-300" /> : <FaCopy />}
                    {copied ? t('sync.copiedLink') : t('sync.copyLink')}
                  </button>
                  {canNativeShare && (
                    <button
                      type="button"
                      onClick={handleNativeShare}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[rgb(var(--ww-accent))] hover:bg-[rgb(var(--ww-accent-hover))] text-xs font-bold text-white transition-colors"
                    >
                      <FaShareNodes /> {t('sync.shareButton')}
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed text-center">
                  {t('sync.iosHint')}
                </p>
              </>
            )
          ) : (
            <div className="space-y-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-200">
                  {t('sync.pasteLabel')}
                </span>
                <textarea
                  rows={4}
                  value={pasteText}
                  onChange={(e) => {
                    setPasteText(e.target.value);
                    setPasteError('');
                  }}
                  placeholder="https://spekachu.github.io/Word-Wanderer/#/sync?d=..."
                  className="w-full rounded-2xl bg-slate-950/70 border border-white/15 focus:border-[rgb(var(--ww-border))] focus:outline-none p-3 text-xs text-white placeholder-slate-500 font-mono resize-none"
                />
              </label>

              {decodedPreview?.summary && (
                <div className="p-3 rounded-2xl bg-emerald-400/10 border border-emerald-300/30 text-xs text-emerald-100 flex items-center gap-2">
                  <FaWandMagicSparkles className="shrink-0 text-emerald-300" />
                  <span>
                    {t('sync.readyToMerge', { count: decodedPreview.summary.wordCount })}
                    {decodedPreview.summary.masteredCount > 0 &&
                      ` (${t('sync.masteredCount', { count: decodedPreview.summary.masteredCount })})`}
                    {decodedPreview.summary.bestStreak > 0 &&
                      ` · ${t('sync.bestStreakCount', { count: decodedPreview.summary.bestStreak })}`}
                  </span>
                </div>
              )}

              {(pasteError || (pasteText.trim() && decodedPreview?.error)) && (
                <p className="text-xs text-rose-300">
                  {pasteError || decodedPreview?.error}
                </p>
              )}

              <button
                type="button"
                onClick={handleMergePasted}
                disabled={!decodedPreview?.payload}
                className="w-full py-2.5 px-4 rounded-xl bg-[rgb(var(--ww-accent))] hover:bg-[rgb(var(--ww-accent-hover))] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-white transition-colors"
              >
                {t('sync.mergeButton')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default SyncModal;
