import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParquet } from '../hooks/useParquet';
import { useWorkspaceSession } from '../hooks/useWorkspaceSession';
import { Sidebar } from '../components/Sidebar';
import { TopHeader } from '../components/TopHeader';
import { MetricCards } from '../components/MetricCards';
import { FilterToolbar } from '../components/FilterToolbar';
import { DataTable } from '../components/DataTable';
import { RightSchemaPanel } from '../components/RightSchemaPanel';
import { Pagination } from '../components/Pagination';
import { BottomInspector } from '../components/BottomInspector';
import { FileUploader } from '../components/FileUploader';
import { ColumnStatsModal } from '../components/ColumnStatsModal';
import { ExportModal } from '../components/ExportModal';
import { SessionExpiredModal } from '../components/SessionChrome';
import { endSession } from '../services/api';

function getInitialDarkMode() {
  if (typeof window === 'undefined') return true;
  const stored = localStorage.getItem('theme');
  if (stored === 'light') return false;
  if (stored === 'dark') return true;
  return true;
}

export function ParquetViewer() {
  const {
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
    expiresInSeconds,
    clearActiveWorkspace,
  } = useParquet();

  const {
    history,
    exports,
    settings,
    updateSettings,
    pushHistory,
    markActivity,
    addExport,
    sessionExpired,
    setSessionExpired,
    clearSessionLocal,
    startNewSession,
    sessionMeta,
  } = useWorkspaceSession();

  const [activeTab, setActiveTab] = useState('explorer');
  const [darkMode, setDarkMode] = useState(getInitialDarkMode);
  const [expiresAtMs, setExpiresAtMs] = useState(null);
  const prevFilters = useRef(filters);
  const loggedSchema = useRef(false);
  const didInitPageSize = useRef(false);
  const expiryHandledRef = useRef(false);

  const allColumns = schemaColumnNames.length
    ? schemaColumnNames
    : tableData?.all_columns || tableData?.columns || [];

  const handlePageSizeChange = (sz) => {
    const next = Number(sz);
    if (!Number.isFinite(next) || next <= 0) return;
    setPageSize(next);
    setPage(1);
    updateSettings({ pageSize: next });
    markActivity();
  };

  const handleClearAll = () => {
    setSearch('');
    setFilters({});
    clearSort();
    if (allColumns.length) setVisibleColumns(allColumns);
    setPage(1);
    pushHistory('Cleared filters', activeFile?.filename || '');
    markActivity();
  };

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Apply saved page size once on mount
  useEffect(() => {
    if (didInitPageSize.current) return;
    didInitPageSize.current = true;
    if (settings.pageSize && settings.pageSize !== pageSize) {
      setPageSize(settings.pageSize);
      setPage(1);
    }
  }, [settings.pageSize, pageSize, setPageSize, setPage]);

  // Sync absolute expiry timestamp from server (do NOT tick parent state every second)
  useEffect(() => {
    if (expiresInSeconds == null) {
      setExpiresAtMs(null);
      return;
    }
    expiryHandledRef.current = false;
    setExpiresAtMs(Date.now() + expiresInSeconds * 1000);
  }, [expiresInSeconds]);

  const handleSessionExpire = useCallback(() => {
    if (expiryHandledRef.current) return;
    expiryHandledRef.current = true;
    clearActiveWorkspace();
    clearSessionLocal();
    setSessionExpired(true);
    refreshFiles();
  }, [clearActiveWorkspace, clearSessionLocal, setSessionExpired, refreshFiles]);

  // Session history: uploads / opens
  const lastFileId = useRef(null);
  useEffect(() => {
    if (!activeFile?.file_id) {
      lastFileId.current = null;
      loggedSchema.current = false;
      return;
    }
    if (lastFileId.current !== activeFile.file_id) {
      lastFileId.current = activeFile.file_id;
      pushHistory('Opened', activeFile.filename);
      markActivity();
      loggedSchema.current = false;
    }
  }, [activeFile?.file_id, activeFile?.filename, pushHistory, markActivity]);

  useEffect(() => {
    if (JSON.stringify(prevFilters.current) === JSON.stringify(filters)) return;
    prevFilters.current = filters;
    const keys = Object.keys(filters || {});
    if (keys.length === 0) return;
    const parts = keys.map((k) => {
      const spec = filters[k];
      return `${k} ${spec?.op || '='} ${spec?.value ?? ''}`.trim();
    });
    pushHistory('Filtered', parts.join(', '));
    markActivity();
  }, [filters, pushHistory, markActivity]);

  useEffect(() => {
    if (!selectedColumnForStats || loggedSchema.current) return;
    pushHistory('Viewed Schema', selectedColumnForStats);
    markActivity();
  }, [selectedColumnForStats, pushHistory, markActivity]);

  const storageBytes = useMemo(
    () => recentFiles.reduce((acc, f) => acc + (f.file_size || 0), 0),
    [recentFiles]
  );

  const handleSelectPrevRow = () => {
    if (!selectedRow || !tableData?.rows) return;
    const offset = (page - 1) * pageSize;
    const localIdx = selectedRow.idx - offset;
    if (localIdx > 0) {
      setSelectedRow({ row: tableData.rows[localIdx - 1], idx: selectedRow.idx - 1 });
    } else if (page > 1) {
      setPage(page - 1);
      // Select last row of previous page once data arrives
      setSelectedRow({ row: null, idx: offset - 1, pendingPageEdge: 'last' });
    }
  };

  const handleSelectNextRow = () => {
    if (!selectedRow || !tableData?.rows) return;
    const offset = (page - 1) * pageSize;
    const localIdx = selectedRow.idx - offset;
    if (localIdx < tableData.rows.length - 1) {
      setSelectedRow({ row: tableData.rows[localIdx + 1], idx: selectedRow.idx + 1 });
    } else if (page < (tableData.total_pages || 1)) {
      setPage(page + 1);
      setSelectedRow({ row: null, idx: offset + tableData.rows.length, pendingPageEdge: 'first' });
    }
  };

  // After server page change, resolve pending cross-page row selection
  useEffect(() => {
    if (!selectedRow?.pendingPageEdge || loading) return;
    if (!tableData?.rows?.length || tableData.page !== page) return;
    if (selectedRow.pendingPageEdge === 'last') {
      const last = tableData.rows.length - 1;
      setSelectedRow({
        row: tableData.rows[last],
        idx: (page - 1) * pageSize + last,
      });
    } else if (selectedRow.pendingPageEdge === 'first') {
      setSelectedRow({
        row: tableData.rows[0],
        idx: (page - 1) * pageSize,
      });
    }
  }, [tableData, page, pageSize, selectedRow?.pendingPageEdge, loading]);

  const handleEndSession = async () => {
    try {
      await endSession();
    } catch {
      // still clear local state
    }
    clearActiveWorkspace();
    clearSessionLocal();
    await refreshFiles();
    setActiveTab('explorer');
  };

  const handleStartNewSession = () => {
    startNewSession();
    clearActiveWorkspace();
    setError(null);
    setActiveTab('explorer');
    refreshFiles();
  };

  const handleContinueSession = async () => {
    markActivity();
    const data = await continueSession();
    if (data?.expires_in_seconds != null) {
      expiryHandledRef.current = false;
      setExpiresAtMs(Date.now() + data.expires_in_seconds * 1000);
    }
    pushHistory('Continued session', 'Idle timer reset');
  };

  const handleUploadWrapped = async (file) => {
    await handleUpload(file);
    pushHistory('Uploaded', file.name);
    markActivity();
    setActiveTab('explorer');
  };

  const handleSelectFileWrapped = async (fileId) => {
    await selectFile(fileId);
    markActivity();
    if (fileId) setActiveTab('explorer');
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#FAFAFA] dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 font-sans">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sessionFiles={recentFiles}
        activeFile={activeFile}
        onSelectFile={handleSelectFileWrapped}
        onDeleteFile={async (id) => {
          const file = recentFiles.find((f) => f.file_id === id);
          await handleDeleteFile(id);
          pushHistory('Removed file', file?.filename || id);
          markActivity();
        }}
        onNewUpload={() => {
          selectFile(null);
          setActiveTab('explorer');
        }}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        history={history}
        exports={exports}
        onRetryExport={(item) => {
          if (item?.url) window.open(item.url, '_blank');
        }}
        sessionMeta={sessionMeta}
        storageBytes={storageBytes}
        expiresAtMs={expiresAtMs}
        onEndSession={handleEndSession}
        settings={settings}
        updateSettings={updateSettings}
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        backendHealthy
      />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <TopHeader
          activeFile={activeFile}
          onRefresh={() => {
            loadData();
            markActivity();
          }}
          onOpenExport={() => setIsExportOpen(true)}
          onNewUpload={() => selectFile(null)}
          loading={loading}
          expiresAtMs={expiresAtMs}
          onContinueSession={handleContinueSession}
          onSessionExpire={handleSessionExpire}
        />

        {!activeFile ? (
          <div className="flex-1 flex items-center justify-center p-8 bg-slate-50/50 dark:bg-[#0D111D]/50 overflow-y-auto">
            <FileUploader
              onUpload={handleUploadWrapped}
              uploading={uploading}
              error={error}
              setError={setError}
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <MetricCards metadata={activeFile} />

            <FilterToolbar
              search={search}
              setSearch={setSearch}
              pageSize={pageSize}
              setPageSize={handlePageSizeChange}
              columns={allColumns}
              filters={filters}
              setFilters={setFilters}
              onClearAll={handleClearAll}
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSortChange={(col, order) => {
                applySort(col, order);
                pushHistory('Sorted', `${col} ${order}`);
                markActivity();
              }}
              onClearSort={() => {
                clearSort();
                markActivity();
              }}
              visibleColumns={visibleColumns || allColumns}
              onVisibleColumnsChange={(cols) => {
                setVisibleColumns(cols);
                markActivity();
              }}
            />

            <div className="flex-1 flex min-h-0 overflow-hidden">
              <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
                <DataTable
                  tableData={tableData}
                  schema={activeFile.schema}
                  loading={loading}
                  error={error}
                  page={page}
                  pageSize={pageSize}
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={handleSort}
                  onRowClick={(row, idx) => setSelectedRow({ row, idx })}
                  selectedRowIdx={selectedRow?.idx}
                />

                {tableData && (
                  <Pagination
                    page={page}
                    totalPages={tableData.total_pages}
                    totalRows={tableData.total_rows}
                    pageSize={pageSize}
                    onPageChange={(p) => setPage(p)}
                    onPageSizeChange={handlePageSizeChange}
                  />
                )}
              </div>

              <RightSchemaPanel
                schema={activeFile.schema || []}
                onSelectColumnForStats={(colName) => {
                  setSelectedColumnForStats(colName);
                  pushHistory('Viewed Schema', colName);
                  markActivity();
                }}
              />
            </div>

            <BottomInspector
              selectedRow={selectedRow}
              onClose={() => setSelectedRow(null)}
              activeFile={activeFile}
              onSelectPrevRow={handleSelectPrevRow}
              onSelectNextRow={handleSelectNextRow}
              onOpenStatsModal={(colName) => setSelectedColumnForStats(colName)}
            />
          </div>
        )}
      </div>

      {selectedColumnForStats && activeFile && (
        <ColumnStatsModal
          fileId={activeFile.file_id}
          columnName={selectedColumnForStats}
          onClose={() => setSelectedColumnForStats(null)}
        />
      )}

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        activeFile={activeFile}
        search={search}
        sortBy={sortBy}
        sortOrder={sortOrder}
        filters={filters}
        columns={
          visibleColumns &&
          allColumns.length &&
          !(
            visibleColumns.length === allColumns.length &&
            allColumns.every((c) => visibleColumns.includes(c))
          )
            ? visibleColumns
            : null
        }
        onExported={(entry) => {
          addExport(entry);
          markActivity();
          setActiveTab('exports');
        }}
      />

      {sessionExpired && (
        <SessionExpiredModal onStartNew={handleStartNewSession} />
      )}
    </div>
  );
}
