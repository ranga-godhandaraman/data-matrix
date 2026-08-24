import { useCallback, useEffect, useMemo, useState } from 'react';

export const SESSION_IDLE_MINUTES = 30;
export const SESSION_WARNING_MINUTES = 5;

const SETTINGS_KEY = 'parquet_explorer_settings';

const DEFAULT_SETTINGS = {
  theme: 'system', // controlled separately in viewer; kept for settings panel
  tableDensity: 'comfortable',
  pageSize: 100,
  nullRepresentation: 'NULL',
  dateFormat: 'iso',
  numberFormat: 'locale',
  idleWarning: true,
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function formatClock(date = new Date()) {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function useWorkspaceSession() {
  const [sessionStartedAt] = useState(() => new Date());
  const [lastActivityAt, setLastActivityAt] = useState(() => new Date());
  const [history, setHistory] = useState([]);
  const [exports, setExports] = useState([]);
  const [settings, setSettingsState] = useState(loadSettings);
  const [sessionExpired, setSessionExpired] = useState(false);

  const pushHistory = useCallback((action, detail = '') => {
    setHistory((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        at: new Date(),
        timeLabel: formatClock(),
        action,
        detail,
      },
      ...prev,
    ].slice(0, 100));
  }, []);

  const markActivity = useCallback(() => {
    setLastActivityAt(new Date());
  }, []);

  const updateSettings = useCallback((patch) => {
    setSettingsState((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const addExport = useCallback((entry) => {
    const item = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date(),
      timeLabel: formatClock(),
      status: 'completed',
      ...entry,
    };
    setExports((prev) => [item, ...prev].slice(0, 50));
    pushHistory(
      `Exported ${entry.rowsLabel || 'rows'}`,
      `${entry.filename} → ${String(entry.format || '').toUpperCase()}`
    );
    return item;
  }, [pushHistory]);

  const updateExport = useCallback((id, patch) => {
    setExports((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  }, []);

  const clearSessionLocal = useCallback(() => {
    setHistory([]);
    setExports([]);
    setSessionExpired(true);
  }, []);

  const startNewSession = useCallback(() => {
    setHistory([]);
    setExports([]);
    setLastActivityAt(new Date());
    setSessionExpired(false);
    pushHistory('Session started', 'Temporary workspace ready');
  }, [pushHistory]);

  useEffect(() => {
    pushHistory('Session started', 'Temporary workspace ready');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sessionMeta = useMemo(() => ({
    startedAt: sessionStartedAt,
    startedLabel: formatClock(sessionStartedAt),
    lastActivityAt,
    lastActivityLabel: formatClock(lastActivityAt),
  }), [sessionStartedAt, lastActivityAt]);

  return {
    history,
    exports,
    settings,
    updateSettings,
    pushHistory,
    markActivity,
    addExport,
    updateExport,
    sessionExpired,
    setSessionExpired,
    clearSessionLocal,
    startNewSession,
    sessionMeta,
    SESSION_IDLE_MINUTES,
    SESSION_WARNING_MINUTES,
  };
}
