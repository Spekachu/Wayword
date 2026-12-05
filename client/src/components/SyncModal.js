import React, { useMemo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { QRCodeSVG } from 'qrcode.react';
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
      return { payload: null, summary: null, error: err?.message || 'Invalid sync link.' };
    }
  }, [pasteText]);

  if (!isOpen || !syncInfo) return null;

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const hasProgress = syncInfo.wordCount > 0;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(syncInfo.url);
      setCopied(true);
      addNotification('Sync link copied to clipboard', 'success', 2800);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      addNotification('Could not copy automatically — select the link manually.', 'error', 4000);
    }
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        title: 'Word Wanderer Progress Sync',
        text: `Sync my Word Wanderer progress (${syncInfo.wordCount} words)`,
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
      setPasteError(decodedPreview?.error || 'Paste a valid Word Wanderer sync link.');
      return;
    }
    try {
      const count = importProgressJson(decodedPreview.payload);
      addNotification(`Merged ${count} words into this device!`, 'success', 4000);
      onClose();
    } catch (err) {
      setPasteError(err?.message || 'Failed to merge progress.');
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Sync progress across devices"
    >
      <div
        className="w-full max-w-md rounded-3xl bg-[#14172a]/95 border border-[#c58b99]/35 shadow-2xl overflow-hidden text-white"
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
              <h2 className="text-base font-bold leading-tight">Sync Across Devices</h2>
              <p className="text-[11px] text-rose-100/80">
                No account needed · Non-destructive merge
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sync modal"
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
                  ? 'bg-[#8a5663] text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <FaQrcode className="text-[11px]" /> Send from here
            </button>
            <button
              type="button"
              onClick={() => setTab('receive')}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition-all inline-flex items-center justify-center gap-1.5 ${
                tab === 'receive'
                  ? 'bg-[#8a5663] text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <FaArrowDown className="text-[11px]" /> Receive link
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {tab === 'send' ? (
            !hasProgress ? (
              <div className="py-8 px-4 text-center space-y-2 rounded-2xl bg-white/5 border border-white/10">
                <p className="text-2xl">✨</p>
                <p className="text-sm font-bold text-white">No progress to sync yet</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Highlight a word, add a sticker, or mark a word learned — then come back
                  here to generate a QR code and sync link.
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
                      Scan with your phone camera to merge{' '}
                      <strong className="text-white">{syncInfo.wordCount}</strong>{' '}
                      {syncInfo.wordCount === 1 ? 'word' : 'words'} into that device.
                    </p>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-amber-400/10 border border-amber-300/30 text-xs text-amber-100 leading-relaxed">
                    Your wordbook has <strong>{syncInfo.wordCount} words</strong>, which is
                    too large for a scannable QR code. Use <strong>Copy Sync Link</strong> or{' '}
                    <strong>Share</strong> below (or Export JSON) to transfer everything!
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
                    {copied ? 'Copied Link!' : 'Copy Sync Link'}
                  </button>
                  {canNativeShare && (
                    <button
                      type="button"
                      onClick={handleNativeShare}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#8a5663] hover:bg-[#a0677a] text-xs font-bold text-white transition-colors"
                    >
                      <FaShareNodes /> Share…
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed text-center">
                  Using Word Wanderer as an iPhone Home Screen app? Copy or AirDrop the link
                  and paste it in the <strong className="text-slate-200">Receive link</strong>{' '}
                  tab on your phone.
                </p>
              </>
            )
          ) : (
            <div className="space-y-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-200">
                  Paste a sync link (or backup JSON) from your other device:
                </span>
                <textarea
                  rows={4}
                  value={pasteText}
                  onChange={(e) => {
                    setPasteText(e.target.value);
                    setPasteError('');
                  }}
                  placeholder="https://spekachu.github.io/Word-Wanderer/#/sync?d=..."
                  className="w-full rounded-2xl bg-slate-950/70 border border-white/15 focus:border-[#c58b99] focus:outline-none p-3 text-xs text-white placeholder-slate-500 font-mono resize-none"
                />
              </label>

              {decodedPreview?.summary && (
                <div className="p-3 rounded-2xl bg-emerald-400/10 border border-emerald-300/30 text-xs text-emerald-100 flex items-center gap-2">
                  <FaWandMagicSparkles className="shrink-0 text-emerald-300" />
                  <span>
                    Ready to merge <strong>{decodedPreview.summary.wordCount}</strong> words
                    {decodedPreview.summary.masteredCount > 0 &&
                      ` (${decodedPreview.summary.masteredCount} mastered)`}
                    {decodedPreview.summary.bestStreak > 0 &&
                      ` · Best streak ${decodedPreview.summary.bestStreak}`}
                    .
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
                className="w-full py-2.5 px-4 rounded-xl bg-[#8a5663] hover:bg-[#a0677a] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-white transition-colors"
              >
                Merge Progress into This Device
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
