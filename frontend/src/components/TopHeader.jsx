import React from 'react';
import {
  HelpCircle,
  RefreshCw,
  Download,
  Upload,
} from 'lucide-react';
import { SessionStatusPill } from './SessionChrome';

function formatBytes(bytes) {
  if (!bytes) return null;
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

function formatRows(num) {
  if (num == null) return null;
  if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M rows`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K rows`;
  return `${num.toLocaleString()} rows`;
}

export function TopHeader({
  activeFile,
  onRefresh,
  onOpenExport,
  onNewUpload,
  loading,
  expiresAtMs,
  onContinueSession,
  onSessionExpire,
}) {
  const metaBits = activeFile
    ? [
        formatBytes(activeFile.file_size),
        formatRows(activeFile.rows),
        activeFile.columns != null ? `${activeFile.columns} columns` : null,
      ].filter(Boolean)
    : [];

  const uploadedLabel = activeFile?.uploaded_at
    ? new Date(activeFile.uploaded_at).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <header className="border-b border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#0D111D] px-5 py-3 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h2 className="font-semibold text-[15px] text-slate-900 dark:text-white font-mono tracking-tight truncate">
            {activeFile ? activeFile.filename : 'Parquet Explorer'}
          </h2>
          {activeFile && (
            <span className="px-1.5 py-0.5 rounded text-[10px] font-medium tracking-wide uppercase text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20">
              Ready
            </span>
          )}
        </div>

        {activeFile ? (
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            <span className="font-mono">{metaBits.join(' · ')}</span>
            {uploadedLabel && (
              <span className="text-slate-400"> · Uploaded {uploadedLabel}</span>
            )}
          </p>
        ) : (
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Temporary session · expires after 30 min of inactivity
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
        <SessionStatusPill
          expiresAtMs={expiresAtMs}
          onContinue={onContinueSession}
          onExpire={onSessionExpire}
        />

        <button
          className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#161D2F]"
          title="Help"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        {activeFile && (
          <>
            <button
              onClick={onRefresh}
              disabled={loading}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#131927] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#161D2F] text-xs font-medium"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              onClick={onOpenExport}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#131927] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#161D2F] text-xs font-medium"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          </>
        )}

        <button
          onClick={onNewUpload}
          className={`flex items-center gap-1.5 text-xs font-semibold transition-colors ${
            activeFile
              ? 'px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-[#1E2638] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#161D2F]'
              : 'px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white'
          }`}
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{activeFile ? 'Upload' : 'Upload file'}</span>
        </button>
      </div>
    </header>
  );
}
