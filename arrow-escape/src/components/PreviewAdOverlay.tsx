import React, { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { PreviewAdRequest, adManager } from '../ads/AdManager';

export const PreviewAdOverlay: React.FC = () => {
  const [request, setRequest] = useState<PreviewAdRequest | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    adManager.registerPreviewListener((req) => {
      setRequest(req);
      if (req) {
        setSecondsLeft(req.format === 'rewarded' ? 2 : 1);
      }
    });
    return () => adManager.registerPreviewListener(null);
  }, []);

  useEffect(() => {
    if (!request || secondsLeft <= 0) return;
    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [request, secondsLeft]);

  if (!request) return null;

  const isRewarded = request.format === 'rewarded';
  const canComplete = secondsLeft === 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-3 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Preview Ad Slot"
    >
      <div className="animate-modal-in w-full max-w-[330px] overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-2.5">
          <div className="text-[11px] font-semibold text-slate-300">
            Preview Ad Slot · {isRewarded ? 'Rewarded' : 'Short Break'}
          </div>
          {canComplete ? (
            <button
              type="button"
              onClick={() => adManager.completeActivePreview(isRewarded)}
              className="flex h-6 w-6 items-center justify-center rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700"
              aria-label="Close preview ad"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
              {secondsLeft}s
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 px-4 py-3.5">
          <img
            src="/icon.svg"
            alt="Arrow Escape mark"
            className="h-11 w-11 shrink-0 rounded-xl shadow-sm"
          />
          <div className="min-w-0 flex-1 text-left">
            <h3 className="font-display truncate text-sm font-bold tracking-tight">
              {isRewarded ? 'Simulated Rewarded Ad' : 'Next Level Ad Break'}
            </h3>
            <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400">
              {request.testMode ? 'TEST · ' : 'PROD · '}
              {request.adUnitId}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-slate-800 px-3.5 py-2.5">
          {isRewarded && (
            <button
              type="button"
              onClick={() => adManager.completeActivePreview(false)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-[11px] font-semibold text-slate-300 hover:bg-slate-700"
            >
              Skip
            </button>
          )}
          <button
            type="button"
            disabled={!canComplete}
            onClick={() => adManager.completeActivePreview(isRewarded)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:bg-blue-500 disabled:opacity-45"
          >
            {canComplete && <CheckCircle2 className="h-3.5 w-3.5" />}
            {canComplete
              ? isRewarded
                ? request.rewardLabel || 'Claim Reward'
                : 'Continue'
              : `Continue in ${secondsLeft}s`}
          </button>
        </div>
      </div>
    </div>
  );
};
