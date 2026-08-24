import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  Columns,
  RotateCcw,
  Check,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';

export function FilterToolbar({
  search,
  setSearch,
  pageSize,
  setPageSize,
  columns = [],
  filters = {},
  setFilters,
  onClearAll,
  sortBy = '',
  sortOrder = 'asc',
  onSortChange,
  onClearSort,
  visibleColumns,
  onVisibleColumnsChange,
}) {
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [columnsMenuOpen, setColumnsMenuOpen] = useState(false);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [selectedCol, setSelectedCol] = useState(columns[0] || '');
  const [filterOp, setFilterOp] = useState('contains');
  const [filterVal, setFilterVal] = useState('');
  const toolbarRef = useRef(null);

  useEffect(() => {
    if (columns.length && !columns.includes(selectedCol)) {
      setSelectedCol(columns[0]);
    }
  }, [columns, selectedCol]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target)) {
        setFilterMenuOpen(false);
        setColumnsMenuOpen(false);
        setSortMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const addFilter = () => {
    if (!selectedCol) return;
    setFilters((prev) => ({
      ...prev,
      [selectedCol]: { op: filterOp, value: filterVal },
    }));
    setFilterVal('');
    setFilterMenuOpen(false);
  };

  const activeFilterKeys = Object.keys(filters);
  const shownColumns = Array.isArray(visibleColumns) ? visibleColumns : columns;
  const hiddenCount = Math.max(0, columns.length - shownColumns.length);

  const toggleColumn = (col) => {
    if (!onVisibleColumnsChange) return;
    if (shownColumns.includes(col)) {
      if (shownColumns.length <= 1) return; // keep at least one column
      onVisibleColumnsChange(shownColumns.filter((c) => c !== col));
    } else {
      // preserve original column order
      onVisibleColumnsChange(columns.filter((c) => shownColumns.includes(c) || c === col));
    }
  };

  const showAllColumns = () => onVisibleColumnsChange?.(columns);
  const hideAllButFirst = () => {
    if (columns[0]) onVisibleColumnsChange?.([columns[0]]);
  };

  const menuBtn = (active) =>
    `flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors ${
      active
        ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
        : 'border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#131927] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#161D2F]'
    }`;

  return (
    <div
      ref={toolbarRef}
      className="px-5 py-2.5 border-b border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#0D111D] flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs"
    >
      <div className="flex-1 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[280px] max-w-lg">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search all columns..."
            className="w-full pl-9 pr-3 py-1.5 rounded-md border border-slate-200 dark:border-[#1E2638] bg-slate-50 dark:bg-[#131927] text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {/* Filters */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setFilterMenuOpen((v) => !v);
              setColumnsMenuOpen(false);
              setSortMenuOpen(false);
            }}
            className={menuBtn(activeFilterKeys.length > 0 || filterMenuOpen)}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filter</span>
            {activeFilterKeys.length > 0 && (
              <span className="w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center">
                {activeFilterKeys.length}
              </span>
            )}
          </button>

          {filterMenuOpen && (
            <div className="absolute left-0 mt-2 w-72 rounded-2xl border border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#131927] shadow-2xl z-50 p-4 space-y-3 font-sans text-xs">
              <div className="font-semibold text-slate-900 dark:text-white border-b border-slate-100 dark:border-[#1E2638] pb-2">
                Add Column Filter
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Column</label>
                <select
                  value={selectedCol}
                  onChange={(e) => setSelectedCol(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-200 dark:border-[#1E2638] bg-slate-50 dark:bg-[#0D111D] text-slate-900 dark:text-white"
                >
                  {columns.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Operator</label>
                <select
                  value={filterOp}
                  onChange={(e) => setFilterOp(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-200 dark:border-[#1E2638] bg-slate-50 dark:bg-[#0D111D] text-slate-900 dark:text-white"
                >
                  <option value="contains">Contains</option>
                  <option value="eq">Equals (=)</option>
                  <option value="gte">Min (&gt;=)</option>
                  <option value="lte">Max (&lt;=)</option>
                  <option value="isnull">Is NULL</option>
                  <option value="notnull">Is NOT NULL</option>
                </select>
              </div>
              {!['isnull', 'notnull'].includes(filterOp) && (
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Value</label>
                  <input
                    type="text"
                    value={filterVal}
                    onChange={(e) => setFilterVal(e.target.value)}
                    placeholder="Filter value..."
                    className="w-full p-2 rounded-lg border border-slate-200 dark:border-[#1E2638] bg-slate-50 dark:bg-[#0D111D] text-slate-900 dark:text-white"
                  />
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-[#1E2638]">
                <button
                  type="button"
                  onClick={() => setFilterMenuOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1E2638]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={addFilter}
                  className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700"
                >
                  Apply
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Columns */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setColumnsMenuOpen((v) => !v);
              setFilterMenuOpen(false);
              setSortMenuOpen(false);
            }}
            className={menuBtn(hiddenCount > 0 || columnsMenuOpen)}
          >
            <Columns className="w-3.5 h-3.5" />
            <span>Columns</span>
            {hiddenCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center">
                {shownColumns.length}
              </span>
            )}
            <span className="opacity-60">▾</span>
          </button>

          {columnsMenuOpen && (
            <div className="absolute left-0 mt-2 w-64 rounded-2xl border border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#131927] shadow-2xl z-50 font-sans text-xs overflow-hidden">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-[#1E2638] flex items-center justify-between">
                <span className="font-semibold text-slate-900 dark:text-white">Visible columns</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={showAllColumns}
                    className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={hideAllButFirst}
                    className="text-[10px] font-semibold text-slate-400 hover:underline"
                  >
                    None
                  </button>
                </div>
              </div>
              <div className="max-h-64 overflow-y-auto p-1.5 space-y-0.5">
                {columns.map((col) => {
                  const checked = shownColumns.includes(col);
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => toggleColumn(col)}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-50 dark:hover:bg-[#161D2F] text-slate-700 dark:text-slate-300"
                    >
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                      <span className="font-mono truncate">{col}</span>
                    </button>
                  );
                })}
              </div>
              <div className="px-3 py-2 border-t border-slate-100 dark:border-[#1E2638] text-[10px] text-slate-400">
                {shownColumns.length} of {columns.length} visible
              </div>
            </div>
          )}
        </div>

        {/* Sort */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setSortMenuOpen((v) => !v);
              setFilterMenuOpen(false);
              setColumnsMenuOpen(false);
            }}
            className={menuBtn(!!sortBy || sortMenuOpen)}
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>Sort</span>
            {sortBy && (
              <span className="max-w-[90px] truncate font-mono text-[10px] opacity-80">
                {sortBy}
              </span>
            )}
            <span className="opacity-60">▾</span>
          </button>

          {sortMenuOpen && (
            <div className="absolute left-0 mt-2 w-72 rounded-2xl border border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#131927] shadow-2xl z-50 font-sans text-xs overflow-hidden">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-[#1E2638] flex items-center justify-between">
                <span className="font-semibold text-slate-900 dark:text-white">Sort by column</span>
                {sortBy && (
                  <button
                    type="button"
                    onClick={() => {
                      onClearSort?.();
                      setSortMenuOpen(false);
                    }}
                    className="text-[10px] font-semibold text-slate-400 hover:text-red-500"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="max-h-64 overflow-y-auto p-1.5 space-y-0.5">
                {columns.map((col) => {
                  const active = sortBy === col;
                  return (
                    <div
                      key={col}
                      className={`flex items-center gap-1 rounded-lg px-1.5 py-1 ${
                        active ? 'bg-indigo-500/10' : 'hover:bg-slate-50 dark:hover:bg-[#161D2F]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSortChange?.(col, 'asc');
                          setSortMenuOpen(false);
                        }}
                        className="flex-1 min-w-0 text-left px-1.5 py-1 font-mono truncate text-slate-700 dark:text-slate-300"
                      >
                        {col}
                      </button>
                      <button
                        type="button"
                        title="Sort ascending"
                        onClick={() => {
                          onSortChange?.(col, 'asc');
                          setSortMenuOpen(false);
                        }}
                        className={`p-1 rounded ${
                          active && sortOrder === 'asc'
                            ? 'text-indigo-600 bg-indigo-500/15'
                            : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                        }`}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Sort descending"
                        onClick={() => {
                          onSortChange?.(col, 'desc');
                          setSortMenuOpen(false);
                        }}
                        className={`p-1 rounded ${
                          active && sortOrder === 'desc'
                            ? 'text-indigo-600 bg-indigo-500/15'
                            : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                        }`}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {(search || activeFilterKeys.length > 0 || sortBy || hiddenCount > 0) && (
          <button
            type="button"
            onClick={onClearAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear All</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Row Size</span>
          <select
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-[#1E2638] bg-slate-50 dark:bg-[#131927] text-xs font-mono text-slate-900 dark:text-white focus:outline-none"
          >
            {[25, 50, 100, 250, 500].map((sz) => (
              <option key={sz} value={sz}>{sz}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
