import React, { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FaCheck, FaFire, FaQrcode, FaStar, FaTriangleExclamation } from 'react-icons/fa6';
import { useAuth } from '../contexts/AuthContext';
import { useNotification } from '../contexts/NotificationContext';
import { decodeSyncCode, summarizeSyncPayload } from '../utils/syncLink';

const SyncImport = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { importProgressJson } = useAuth();
  const { addNotification } = useNotification();

  const rawCode = searchParams.get('d') || '';

  const result = useMemo(() => {
    if (!rawCode) {
      return { payload: null, summary: null, error: 'No sync data was found in this link.' };
    }
    try {
      const payload = decodeSyncCode(rawCode);
      return { payload, summary: summarizeSyncPayload(payload), error: null };
    } catch (err) {
      return {
        payload: null,
        summary: null,
        error: err?.message || 'This sync link could not be decoded.',
      };
    }
  }, [rawCode]);

  const handleConfirmMerge = () => {
    if (!result.payload) return;
    try {
      const count = importProgressJson(result.payload);
      addNotification(`Synced ${count} words into this device!`, 'success', 4500);
      navigate('/atlas', { replace: true });
    } catch (err) {
      addNotification(err?.message || 'Failed to sync progress.', 'error', 5000);
    }
  };

  return (
    <div className="pwa-page celestial-backdrop min-h-dvh text-white pt-[calc(env(safe-area-inset-top)+5.5rem)] pb-16 px-4 flex items-center justify-center relative z-10">
      <div className="w-full max-w-md rounded-3xl bg-white/5 backdrop-blur-xl border border-[#c58b99]/35 p-6 sm:p-7 space-y-5 shadow-2xl">
        {result.error ? (
          <>
            <div className="flex items-center gap-3 text-rose-200">
              <span className="w-10 h-10 rounded-2xl bg-rose-500/20 flex items-center justify-center text-lg">
                <FaTriangleExclamation />
              </span>
              <div>
                <h1 className="text-lg font-bold text-white">Sync Link Invalid</h1>
                <p className="text-xs text-slate-300">We couldn&apos;t read this link.</p>
              </div>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">{result.error}</p>
            <button
              type="button"
              onClick={() => navigate('/atlas', { replace: true })}
              className="w-full py-2.5 px-4 rounded-xl bg-[#8a5663] hover:bg-[#a0677a] text-sm font-bold text-white transition-colors"
            >
              Go to Atlas
            </button>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-2xl bg-[#8a5663]/40 border border-[#c58b99]/40 flex items-center justify-center text-rose-100 text-lg">
                <FaQrcode />
              </span>
              <div>
                <h1 className="text-lg font-bold text-white">Sync Word Wanderer Progress</h1>
                <p className="text-xs text-rose-200/80">
                  Ready to merge into this device
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-slate-950/60 border border-white/10 p-3 text-center">
                <p className="text-xl font-extrabold text-white flex items-center justify-center gap-1">
                  <FaStar className="text-amber-300 text-sm" />
                  {result.summary.wordCount}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">Words</p>
              </div>
              <div className="rounded-2xl bg-slate-950/60 border border-white/10 p-3 text-center">
                <p className="text-xl font-extrabold text-emerald-300 flex items-center justify-center gap-1">
                  <FaCheck className="text-sm" />
                  {result.summary.masteredCount}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">Mastered</p>
              </div>
              <div className="rounded-2xl bg-slate-950/60 border border-white/10 p-3 text-center">
                <p className="text-xl font-extrabold text-amber-300 flex items-center justify-center gap-1">
                  <FaFire className="text-orange-400 text-sm" />
                  {result.summary.bestStreak}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">Best Streak</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              This is a <strong className="text-white">safe merge</strong>: your existing
              highlights, stickers, mastered words, and review schedules on this device will
              be kept and combined with the incoming progress.
            </p>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => navigate('/', { replace: true })}
                className="flex-1 py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-sm font-semibold text-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmMerge}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#8a5663] hover:bg-[#a0677a] text-sm font-bold text-white transition-colors shadow-lg"
              >
                Merge Progress
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default SyncImport;
