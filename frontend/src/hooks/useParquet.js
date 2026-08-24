import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  uploadParquetFile,
  fetchFileMetadata,
  fetchFileData,
  fetchFileList,
  deleteFile,
  heartbeatFile,
} from '../services/api';

const FILE_LIST_POLL_MS = 30_000;
const ACTIVITY_HEARTBEAT_MS = 60_000;
export const CACHE_IDLE_MINUTES = 30;
export const CACHE_WARNING_MINUTES = 5;

export function useParquet() {
  const [activeFile, setActiveFile] = useState(null);
  const [recentFiles, setRecentFiles] = useState([]);
  
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState('');
  const [sortOrder, setSortOrder] = useState('asc');
  const [filters, setFiltersState] = useState({});
  const [visibleColumns, setVisibleColumns] = useState(null);

  const [tableData, setTableData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

  const [selectedRow, setSelectedRow] = useState(null);
  const [isSchemaOpen, setIsSchemaOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [selectedColumnForStats, setSelectedColumnForStats] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const clearActiveWorkspace = useCallback((message = null) => {
    setActiveFile(null);
    setTableData(null);
    setSelectedRow(null);
    setPage(1);
    setSearch('');
    setSortBy('');
    setFiltersState({});
    setVisibleColumns(null);
    if (message) setError(message);
  }, []);

  const setFilters = useCallback((next) => {
    setFiltersState(next);
    setPage(1);
  }, []);

  const schemaColumnNames = useMemo(
    () => activeFile?.schema?.map((s) => s.name) || [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeFile?.file_id, (activeFile?.schema || []).map((s) => s.name).join('|')]
  );

  // Keep visible-column prefs aligned with the active file schema (UI only)
  useEffect(() => {
    if (!schemaColumnNames.length) {
      setVisibleColumns(null);
      return;
    }
    setVisibleColumns((prev) => {
      if (!prev) return schemaColumnNames;
      const kept = prev.filter((c) => schemaColumnNames.includes(c));
      if (
        kept.length === prev.length &&
        kept.every((c, i) => c === prev[i])
      ) {
        return prev;
      }
      return kept.length ? kept : schemaColumnNames;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFile?.file_id]);

  const columnsQueryKey = useMemo(() => {
    if (!visibleColumns?.length || !schemaColumnNames.length) return '';
    const allVisible =
      visibleColumns.length === schemaColumnNames.length &&
      schemaColumnNames.every((c) => visibleColumns.includes(c));
    return allVisible ? '' : visibleColumns.join('\u0001');
  }, [visibleColumns, schemaColumnNames]);

  const expiredMessage = `This file was cleared after ${CACHE_IDLE_MINUTES} minutes of inactivity. Upload it again to continue.`;

  const refreshFiles = useCallback(async () => {
    try {
      const files = await fetchFileList();
      setRecentFiles(files);

      setActiveFile((current) => {
        if (!current?.file_id) return current;
        const stillAlive = files.some((f) => f.file_id === current.file_id);
        if (!stillAlive) {
          setTableData(null);
          setSelectedRow(null);
          setError(expiredMessage);
          return null;
        }
        const latest = files.find((f) => f.file_id === current.file_id);
        if (latest) {
          return {
            ...current,
            uploaded_at: latest.uploaded_at ?? current.uploaded_at,
            expires_at: latest.expires_at ?? current.expires_at,
            expires_in_seconds: latest.expires_in_seconds ?? current.expires_in_seconds,
          };
        }
        return current;
      });
    } catch (err) {
      console.error("Error fetching file list:", err);
    }
  }, [expiredMessage]);

  useEffect(() => {
    refreshFiles();
    const interval = setInterval(refreshFiles, FILE_LIST_POLL_MS);
    return () => clearInterval(interval);
  }, [refreshFiles]);

  // Keep idle timer alive while the user is actively interacting with the page
  useEffect(() => {
    if (!activeFile?.file_id) return undefined;

    let lastSent = 0;
    const sendHeartbeat = async () => {
      const now = Date.now();
      if (now - lastSent < ACTIVITY_HEARTBEAT_MS) return;
      lastSent = now;
      try {
        const data = await heartbeatFile(activeFile.file_id);
        setActiveFile((current) => {
          if (!current || current.file_id !== activeFile.file_id) return current;
          return {
            ...current,
            expires_at: data.expires_at ?? current.expires_at,
            expires_in_seconds: data.expires_in_seconds ?? current.expires_in_seconds,
          };
        });
      } catch {
        clearActiveWorkspace(expiredMessage);
        refreshFiles();
      }
    };

    const onActivity = () => {
      if (document.visibilityState === 'hidden') return;
      sendHeartbeat();
    };

    const events = ['pointerdown', 'keydown', 'scroll', 'mousemove'];
    events.forEach((evt) => window.addEventListener(evt, onActivity, { passive: true }));
    document.addEventListener('visibilitychange', onActivity);
    sendHeartbeat();

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, onActivity));
      document.removeEventListener('visibilitychange', onActivity);
    };
  }, [activeFile?.file_id, clearActiveWorkspace, expiredMessage, refreshFiles]);

  const loadData = useCallback(async () => {
    if (!activeFile?.file_id) return;
    setLoading(true);
    setError(null);

    try {
      const data = await fetchFileData({
        fileId: activeFile.file_id,
        page,
        pageSize,
        search: debouncedSearch,
        sortBy,
        sortOrder,
        filters,
        columns: columnsQueryKey ? columnsQueryKey.split('\u0001') : null,
      });
      setTableData(data);
    } catch (err) {
      const message = err.message || 'Failed to load Parquet data';
      if (/not found|expired|inactivity|No files found/i.test(message)) {
        clearActiveWorkspace(expiredMessage);
        refreshFiles();
      } else {
        setTableData(null);
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }, [activeFile?.file_id, page, pageSize, debouncedSearch, sortBy, sortOrder, filters, columnsQueryKey, clearActiveWorkspace, expiredMessage, refreshFiles]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectFile = async (fileId) => {
    if (!fileId) {
      clearActiveWorkspace();
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const meta = await fetchFileMetadata(fileId);
      setActiveFile(meta);
      setPage(1);
      setSearch('');
      setSortBy('');
      setFiltersState({});
      setVisibleColumns(null);
    } catch (err) {
      const message = err.message || 'Failed to load file metadata';
      if (/not found|expired|inactivity|No files found/i.test(message)) {
        clearActiveWorkspace(expiredMessage);
        await refreshFiles();
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (file) => {
    setUploading(true);
    setError(null);
    try {
      const meta = await uploadParquetFile(file);
      setActiveFile(meta);
      setTableData(null);
      setPage(1);
      setSearch('');
      setSortBy('');
      setFiltersState({});
      setVisibleColumns(null);
      await refreshFiles();
    } catch (err) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteFile = async (fileId) => {
    try {
      await deleteFile(fileId);
      if (activeFile?.file_id === fileId) {
        clearActiveWorkspace();
        setError(null);
      }
      await refreshFiles();
    } catch (err) {
      setError(err.message || 'Failed to delete file');
    }
  };

  const handleSort = (columnName) => {
    if (sortBy === columnName) {
      if (sortOrder === 'asc') {
        setSortOrder('desc');
      } else {
        setSortBy('');
        setSortOrder('asc');
      }
    } else {
      setSortBy(columnName);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const applySort = useCallback((columnName, order = 'asc') => {
    setSortBy(columnName);
    setSortOrder(order === 'desc' ? 'desc' : 'asc');
    setPage(1);
  }, []);

  const clearSort = useCallback(() => {
    setSortBy('');
    setSortOrder('asc');
    setPage(1);
  }, []);

  const continueSession = useCallback(async () => {
    if (!activeFile?.file_id) {
      await refreshFiles();
      return null;
    }
    try {
      const data = await heartbeatFile(activeFile.file_id);
      setActiveFile((current) => {
        if (!current || current.file_id !== activeFile.file_id) return current;
        return {
          ...current,
          expires_at: data.expires_at ?? current.expires_at,
          expires_in_seconds: data.expires_in_seconds ?? current.expires_in_seconds,
        };
      });
      return data;
    } catch {
      clearActiveWorkspace(expiredMessage);
      await refreshFiles();
      return null;
    }
  }, [activeFile?.file_id, clearActiveWorkspace, expiredMessage, refreshFiles]);

  const expiresInSeconds = (() => {
    if (activeFile?.expires_in_seconds != null) return activeFile.expires_in_seconds;
    if (!recentFiles.length) return null;
    return Math.min(
      ...recentFiles.map((f) =>
        f.expires_in_seconds != null ? f.expires_in_seconds : Number.POSITIVE_INFINITY
      )
    );
  })();

  return {
    activeFile,
    recentFiles,
    page,
    setPage,
    pageSize,
    setPageSize,
    search,
    setSearch,
    sortBy,
    sortOrder,
    filters,
    setFilters,
    visibleColumns,
    setVisibleColumns,
    schemaColumnNames,
    tableData,
    loading,
    uploading,
    error,
    setError,
    selectedRow,
    setSelectedRow,
    isSchemaOpen,
    setIsSchemaOpen,
    isExportOpen,
    setIsExportOpen,
    selectedColumnForStats,
    setSelectedColumnForStats,
    handleUpload,
    selectFile,
    handleDeleteFile,
    handleSort,
    applySort,
    clearSort,
    loadData,
    continueSession,
    refreshFiles,
    expiresInSeconds: Number.isFinite(expiresInSeconds) ? expiresInSeconds : null,
    clearActiveWorkspace,
  };
}
