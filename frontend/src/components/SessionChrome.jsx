import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Clock } from 'lucide-react';

export function formatRemaining(seconds) {
  if (seconds == null || Number.isNaN(seconds)) return '--:--';
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function secondsUntil(expiresAtMs) {
  if (expiresAtMs == null) return null;
  return Math.max(0, Math.floor((expiresAtMs - Date.now()) / 1000));
}

/** Local tick only — keeps parent trees from re-rendering every second. */
export function useExpiresCountdown(expiresAtMs, { onExpire, warningSeconds = 300 } = {}) {
  const [remaining, setRemaining] = useState(() => secondsUntil(expiresAtMs));
  const expiredRef = useRef(false);

  useEffect(() => {
    expiredRef.current = false;
    if (expiresAtMs == null) {
      setRemaining(null);
      return undefined;
    }

    const tick = () => {
      const next = secondsUntil(expiresAtMs);
      setRemaining(next);
      if (next === 0 && !expiredRef.current) {
        expiredRef.current = true;
        onExpire?.();
      }
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAtMs, onExpire]);

  return {
    remaining,
    warning: remaining != null && remaining > 0 && remaining <= warningSeconds,
  };
}

export function ExpiresCountdownText({ expiresAtMs, className = '' }) {
  const { remaining } = useExpiresCountdown(expiresAtMs);
  return <span className={className}>{formatRemaining(remaining)}</span>;
}

export function SessionStatusPill({
  expiresAtMs,
  warningSeconds = 300,
  onContinue,
  onExpire,
}) {
  const { remaining, warning } = useExpiresCountdown(expiresAtMs, {
    onExpire,
    warningSeconds,
  });

  if (remaining == null) return null;

  if (warning || remaining <= 60) {
    return (
      <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-[11px]">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span className="font-medium">
          Expires in {formatRemaining(remaining)}
        </span>
        {onContinue && (
          <button
            type="button"
            onClick={onContinue}
            className="ml-0.5 px-2 py-0.5 rounded-md bg-amber-600 text-white text-[10px] font-semibold hover:bg-amber-700"
          >
            Continue
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 px-2 py-1 rounded-md border border-slate-200 dark:border-[#1E2638] bg-slate-50 dark:bg-[#131927] text-slate-600 dark:text-slate-300 text-[11px]">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
      <span className="font-medium">Active</span>
      <span className="text-slate-300 dark:text-slate-600">·</span>
      <Clock className="w-3 h-3 opacity-60" />
      <span className="font-mono font-medium tabular-nums">{formatRemaining(remaining)}</span>
    </div>
  );
}

export function SessionExpiredModal({ onStartNew }) {
  return (
    <div className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[10px] border border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#0D111D] shadow-xl p-6 text-center font-sans">
        <div className="mx-auto w-10 h-10 rounded-full bg-amber-500/10 text-amber-600 flex items-center justify-center mb-4">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-2">
          Session expired
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
          Your temporary Parquet files, exports and session history have been securely removed.
        </p>
        <button
          type="button"
          onClick={onStartNew}
          className="px-4 py-2 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold hover:opacity-90"
        >
          Start new session
        </button>
      </div>
    </div>
  );
}
