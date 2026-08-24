import React from 'react';
import {
  Compass,
  History,
  Download,
  Timer,
  Settings,
  Database,
  Plus,
  Trash2,
  Sun,
  Moon,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileDown,
  Power,
} from 'lucide-react';
import { ExpiresCountdownText } from './SessionChrome';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function formatRows(num) {
  if (!num) return '0';
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(0)}K`;
  return String(num);
}

function NavButton({ active, onClick, icon: Icon, label, badge }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md font-medium transition-colors ${
        active
          ? 'bg-slate-100 dark:bg-[#161D2F] text-slate-900 dark:text-white'
          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-[#131927]'
      }`}
    >
      <div className="flex items-center gap-2">
        <Icon className={`w-4 h-4 ${active ? 'text-indigo-600 dark:text-indigo-400' : ''}`} />
        <span>{label}</span>
      </div>
      {badge != null && badge > 0 && (
        <span className="min-w-5 h-5 px-1 rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-[10px] font-bold flex items-center justify-center">
          {badge > 9 ? '9+' : badge}
        </span>
      )}
    </button>
  );
}

function ExplorerPanel({
  sessionFiles,
  activeFile,
  onSelectFile,
  onDeleteFile,
  onNewUpload,
  expiresAtMs,
}) {
  return (
    <div className="p-3 space-y-3">
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
          Current session
        </span>
        <button
          type="button"
          onClick={onNewUpload}
          className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          title="Upload file"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {sessionFiles.length === 0 ? (
        <div className="rounded-lg border border-slate-200 dark:border-[#1E2638] p-3 space-y-2">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">No files uploaded</div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Your uploaded files are available only for the current session.
          </p>
          <button
            type="button"
            onClick={onNewUpload}
            className="w-full px-2.5 py-1.5 rounded-md bg-indigo-600 text-white text-[11px] font-semibold hover:bg-indigo-700"
          >
            Upload Parquet
          </button>
        </div>
      ) : (
        <>
          <div className="rounded-lg border border-slate-200 dark:border-[#1E2638] bg-slate-50/80 dark:bg-[#131927]/50 px-2.5 py-2 text-[11px] space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Status</span>
              <span className="flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Active
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Expires in</span>
              <ExpiresCountdownText
                expiresAtMs={expiresAtMs}
                className="font-mono tabular-nums text-slate-800 dark:text-slate-200"
              />
            </div>
          </div>

          <div className="space-y-1">
            {sessionFiles.map((file) => {
              const isActive = activeFile?.file_id === file.file_id;
              return (
                <div
                  key={file.file_id}
                  onClick={() => onSelectFile(file.file_id)}
                  className={`group relative flex items-center justify-between p-2 rounded-md cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-slate-100 dark:bg-[#161D2F] text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-[#131927]'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isActive ? 'bg-indigo-500' : 'bg-emerald-500'}`} />
                    <div className="truncate">
                      <div className="font-mono text-xs font-medium truncate">{file.filename}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {formatBytes(file.file_size)} · {formatRows(file.rows)} rows
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteFile(file.file_id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500"
                    title="Remove from session"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onNewUpload}
            className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md border border-dashed border-slate-300 dark:border-[#1E2638] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 text-[11px] font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            Upload another file
          </button>
        </>
      )}
    </div>
  );
}

function HistoryPanel({ history }) {
  return (
    <div className="p-3 space-y-2">
      <div className="px-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400">
        Session History
      </div>
      {history.length === 0 ? (
        <p className="text-[11px] text-slate-400 px-1 py-6 text-center">
          Activity during this session will appear here.
        </p>
      ) : (
        <div className="space-y-2">
          {history.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-slate-200/80 dark:border-[#1E2638] bg-white dark:bg-[#131927] p-2.5"
            >
              <div className="font-mono text-[10px] text-slate-400">{item.timeLabel}</div>
              <div className="text-xs font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                {item.detail || item.action}
              </div>
              {item.detail && item.detail !== item.action && (
                <div className="text-[10px] text-slate-500 mt-0.5">{item.action}</div>
              )}
            </div>
          ))}
        </div>
      )}
      <p className="text-[10px] text-slate-400 px-1 pt-2">
        History disappears when the session expires.
      </p>
    </div>
  );
}

function ExportsPanel({ exports, onRetry }) {
  const inProgress = exports.filter((e) => e.status === 'in_progress');
  const completed = exports.filter((e) => e.status === 'completed');
  const failed = exports.filter((e) => e.status === 'failed');

  const Section = ({ title, items, empty }) => (
    <div className="space-y-1.5">
      <div className="px-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400">
        {title}
      </div>
      {items.length === 0 ? (
        <p className="text-[11px] text-slate-400 px-1 py-2">{empty}</p>
      ) : (
        items.map((item) => (
          <div
            key={item.id}
            className="rounded-lg border border-slate-200/80 dark:border-[#1E2638] bg-white dark:bg-[#131927] p-2.5 space-y-1"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-mono text-xs font-medium truncate text-slate-800 dark:text-slate-100">
                  {item.filename}
                </div>
                <div className="text-[10px] text-slate-400">
                  {item.rowsLabel || ''}{item.rowsLabel ? ' • ' : ''}{item.timeLabel}
                </div>
              </div>
              {item.status === 'in_progress' && <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />}
              {item.status === 'completed' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
              {item.status === 'failed' && <AlertCircle className="w-3.5 h-3.5 text-red-500" />}
            </div>
            {item.status === 'in_progress' && (
              <div className="text-[10px] text-indigo-500">Generating...</div>
            )}
            {item.status === 'completed' && item.url && (
              <a
                href={item.url}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                <FileDown className="w-3 h-3" />
                Download
              </a>
            )}
            {item.status === 'failed' && (
              <button
                type="button"
                onClick={() => onRetry?.(item)}
                className="text-[10px] font-semibold text-amber-600 hover:underline"
              >
                Retry
              </button>
            )}
          </div>
        ))
      )}
    </div>
  );

  return (
    <div className="p-3 space-y-4">
      <Section title="In Progress" items={inProgress} empty="No exports running." />
      <Section title="Completed" items={completed} empty="No completed exports yet." />
      <Section title="Failed" items={failed} empty="No failed exports." />
      <p className="text-[10px] text-slate-400 px-1">
        Exports are automatically removed when the session expires.
      </p>
    </div>
  );
}

function SessionPanel({
  sessionMeta,
  sessionFiles,
  storageBytes,
  expiresAtMs,
  onEndSession,
}) {
  const expiresLabel = expiresAtMs
    ? new Date(expiresAtMs).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : '--';

  return (
    <div className="p-3 space-y-3">
      <div className="px-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400">
        Session
      </div>
      <div className="rounded-xl border border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#131927] divide-y divide-slate-100 dark:divide-[#1E2638] text-[11px]">
        {[
          ['Status', <span key="st" className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />Active</span>],
          ['Session started', sessionMeta.startedLabel],
          ['Last activity', sessionMeta.lastActivityLabel],
          ['Session expires', expiresLabel],
          ['Time remaining', <ExpiresCountdownText key="cd" expiresAtMs={expiresAtMs} className="font-mono tabular-nums" />],
          ['Data retention', 'Temporary'],
          ['Auto cleanup', 'Enabled'],
          ['Files in session', String(sessionFiles.length)],
          ['Storage used', formatBytes(storageBytes)],
          ['Idle timeout', '30 min'],
          ['Idle warning', 'At 5 min remaining'],
        ].map(([label, value]) => (
          <div key={label} className="flex items-center justify-between px-3 py-2">
            <span className="text-slate-500">{label}</span>
            <span className="font-medium text-slate-800 dark:text-slate-200 text-right">{value}</span>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={onEndSession}
        className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 text-xs font-semibold hover:bg-red-500/15"
      >
        <Power className="w-3.5 h-3.5" />
        End Session
      </button>
    </div>
  );
}

function SettingsPanel({
  settings,
  updateSettings,
  darkMode,
  setDarkMode,
  backendHealthy,
  pageSize,
  onPageSizeChange,
}) {
  const Row = ({ label, children }) => (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="text-slate-500">{label}</span>
      <div className="shrink-0">{children}</div>
    </div>
  );

  const selectClass =
    'px-2 py-1 rounded-md border border-slate-200 dark:border-[#1E2638] bg-slate-50 dark:bg-[#0D111D] text-[11px] text-slate-800 dark:text-slate-200';

  return (
    <div className="p-3 space-y-4 text-[11px]">
      <section className="space-y-1">
        <div className="px-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400">
          Appearance
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#131927] px-3 divide-y divide-slate-100 dark:divide-[#1E2638]">
          <Row label="Theme">
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setDarkMode(true)}
                className={`px-2 py-1 rounded-md ${darkMode ? 'bg-[#1E2638] text-white' : 'text-slate-500'}`}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDarkMode(false)}
                className={`px-2 py-1 rounded-md ${!darkMode ? 'bg-white text-slate-900 border border-slate-200' : 'text-slate-500'}`}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
            </div>
          </Row>
          <Row label="Table density">
            <select
              className={selectClass}
              value={settings.tableDensity}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => updateSettings({ tableDensity: e.target.value })}
            >
              <option value="compact">Compact</option>
              <option value="comfortable">Comfortable</option>
            </select>
          </Row>
          <Row label="Page size">
            <select
              className={selectClass}
              value={pageSize}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => onPageSizeChange?.(Number(e.target.value))}
            >
              {[25, 50, 100, 250, 500].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </Row>
        </div>
      </section>

      <section className="space-y-1">
        <div className="px-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400">
          Data Display
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#131927] px-3 divide-y divide-slate-100 dark:divide-[#1E2638]">
          <Row label="NULL representation">
            <select
              className={selectClass}
              value={settings.nullRepresentation}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => updateSettings({ nullRepresentation: e.target.value })}
            >
              <option value="NULL">NULL</option>
              <option value="-">dash</option>
              <option value="">empty</option>
            </select>
          </Row>
          <Row label="Date format">
            <select
              className={selectClass}
              value={settings.dateFormat}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => updateSettings({ dateFormat: e.target.value })}
            >
              <option value="iso">ISO</option>
              <option value="locale">Locale</option>
            </select>
          </Row>
          <Row label="Number format">
            <select
              className={selectClass}
              value={settings.numberFormat}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => updateSettings({ numberFormat: e.target.value })}
            >
              <option value="locale">Locale</option>
              <option value="raw">Raw</option>
            </select>
          </Row>
        </div>
      </section>

      <section className="space-y-1">
        <div className="px-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400">
          Session
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#131927] px-3 divide-y divide-slate-100 dark:divide-[#1E2638]">
          <Row label="Auto cleanup">
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">ON</span>
          </Row>
          <Row label="Session timeout">
            <span className="font-mono text-slate-700 dark:text-slate-300">30 min</span>
          </Row>
          <Row label="Idle warning">
            <button
              type="button"
              onClick={() => updateSettings({ idleWarning: !settings.idleWarning })}
              className={`px-2 py-0.5 rounded-md font-semibold ${
                settings.idleWarning
                  ? 'bg-emerald-500/10 text-emerald-600'
                  : 'bg-slate-100 dark:bg-[#0D111D] text-slate-400'
              }`}
            >
              {settings.idleWarning ? 'ON' : 'OFF'}
            </button>
          </Row>
        </div>
        <p className="text-[10px] text-slate-400 px-1">
          Retention policy is fixed for security and resource management.
        </p>
      </section>

      <section className="space-y-1">
        <div className="px-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400">
          Application
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#131927] px-3 divide-y divide-slate-100 dark:divide-[#1E2638]">
          <Row label="Backend status">
            <span className={`font-semibold ${backendHealthy ? 'text-emerald-600' : 'text-amber-600'}`}>
              {backendHealthy ? 'Healthy' : 'Unknown'}
            </span>
          </Row>
          <Row label="Version">
            <span className="font-mono">1.0.0</span>
          </Row>
        </div>
      </section>
    </div>
  );
}

export function Sidebar({
  activeTab,
  setActiveTab,
  sessionFiles = [],
  activeFile,
  onSelectFile,
  onDeleteFile,
  onNewUpload,
  darkMode,
  setDarkMode,
  history = [],
  exports = [],
  onRetryExport,
  sessionMeta,
  storageBytes = 0,
  expiresAtMs,
  onEndSession,
  settings,
  updateSettings,
  pageSize,
  onPageSizeChange,
  backendHealthy = true,
}) {
  return (
    <aside className="w-56 border-r border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#0D111D] flex flex-col h-screen sticky top-0 shrink-0 select-none text-xs">
      <div className="px-3 py-3 border-b border-slate-100 dark:border-[#1E2638]/60 flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 flex items-center justify-center">
          <Database className="w-3.5 h-3.5" />
        </div>
        <div className="min-w-0">
          <h1 className="font-semibold text-[12px] text-slate-900 dark:text-white tracking-wide uppercase">
            Data Matrix
          </h1>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            Parquet Explorer
          </p>
        </div>
      </div>

      <div className="p-3 space-y-1 border-b border-slate-100 dark:border-[#1E2638]/60">
        <NavButton
          active={activeTab === 'explorer'}
          onClick={() => setActiveTab('explorer')}
          icon={Compass}
          label="Explorer"
          badge={sessionFiles.length}
        />
        <NavButton
          active={activeTab === 'history'}
          onClick={() => setActiveTab('history')}
          icon={History}
          label="Session History"
        />
        <NavButton
          active={activeTab === 'exports'}
          onClick={() => setActiveTab('exports')}
          icon={Download}
          label="Exports"
          badge={exports.length}
        />
      </div>

      <div className="p-3 space-y-1 border-b border-slate-100 dark:border-[#1E2638]/60">
        <NavButton
          active={activeTab === 'session'}
          onClick={() => setActiveTab('session')}
          icon={Timer}
          label="Session"
        />
        <NavButton
          active={activeTab === 'settings'}
          onClick={() => setActiveTab('settings')}
          icon={Settings}
          label="Settings"
        />
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 overscroll-contain">
        {activeTab === 'explorer' && (
          <ExplorerPanel
            sessionFiles={sessionFiles}
            activeFile={activeFile}
            onSelectFile={onSelectFile}
            onDeleteFile={onDeleteFile}
            onNewUpload={onNewUpload}
            expiresAtMs={expiresAtMs}
          />
        )}
        {activeTab === 'history' && <HistoryPanel history={history} />}
        {activeTab === 'exports' && (
          <ExportsPanel exports={exports} onRetry={onRetryExport} />
        )}
        {activeTab === 'session' && (
          <SessionPanel
            sessionMeta={sessionMeta}
            sessionFiles={sessionFiles}
            storageBytes={storageBytes}
            expiresAtMs={expiresAtMs}
            onEndSession={onEndSession}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsPanel
            settings={settings}
            updateSettings={updateSettings}
            darkMode={darkMode}
            setDarkMode={setDarkMode}
            backendHealthy={backendHealthy}
            pageSize={pageSize}
            onPageSizeChange={onPageSizeChange}
          />
        )}
      </div>
    </aside>
  );
}
