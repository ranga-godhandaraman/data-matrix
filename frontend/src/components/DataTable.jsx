import React, { useState } from 'react';
import { ArrowUp, ArrowDown, Check, Copy } from 'lucide-react';
import { LoadingState } from './LoadingState';
import { EmptyState } from './EmptyState';

export function DataTable({
  tableData,
  schema = [],
  loading,
  page,
  pageSize,
  sortBy,
  sortOrder,
  onSort,
  onRowClick,
  selectedRowIdx,
  error,
}) {
  const [selectedRows, setSelectedRows] = useState({});

  if (loading) {
    return <LoadingState rows={10} cols={6} />;
  }

  if (error) {
    return <EmptyState title="Could not load data" description={error} />;
  }

  if (!tableData || !tableData.rows || tableData.rows.length === 0) {
    return <EmptyState title="No matching data found" description="Try clearing your search query or column filters." />;
  }

  // Columns come from the server projection — no client-side filtering
  const { rows, columns } = tableData;

  // Build type mapping from schema
  const typeMap = {};
  if (Array.isArray(schema)) {
    schema.forEach((col) => {
      typeMap[col.name] = col.dtype;
    });
  }

  const toggleSelectAll = (e) => {
    if (e.target.checked) {
      const all = {};
      rows.forEach((_, idx) => (all[idx] = true));
      setSelectedRows(all);
    } else {
      setSelectedRows({});
    }
  };

  const toggleSelectRow = (idx, e) => {
    e.stopPropagation();
    setSelectedRows((prev) => ({
      ...prev,
      [idx]: !prev[idx]
    }));
  };

  const renderCellContent = (value, colName) => {
    if (value === null || value === undefined) {
      return (
        <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1E2638] text-slate-400 dark:text-slate-500 select-none">
          NULL
        </span>
      );
    }

    if (typeof value === 'boolean') {
      return (
        <span
          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
            value
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
          }`}
        >
          {value ? 'TRUE' : 'FALSE'}
        </span>
      );
    }

    // Special status column formatting matching screenshot!
    if (colName.toLowerCase() === 'status') {
      const strVal = String(value).toLowerCase();
      let colorClass = 'bg-slate-500/10 text-slate-500 border-slate-500/20';
      if (strVal === 'completed') colorClass = 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
      if (strVal === 'processing') colorClass = 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20';
      if (strVal === 'pending') colorClass = 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20';
      if (strVal === 'cancelled' || strVal === 'failed') colorClass = 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20';
      if (strVal === 'refunded') colorClass = 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20';

      return (
        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${colorClass} capitalize`}>
          {String(value)}
        </span>
      );
    }

    // Complex Types: Object / Array
    if (typeof value === 'object') {
      const isArray = Array.isArray(value);
      const displayStr = isArray ? `[List (${value.length})]` : `{Struct}`;
      const jsonStr = JSON.stringify(value);

      return (
        <div className="flex items-center gap-1.5 font-mono text-xs text-indigo-500 max-w-[200px] truncate">
          <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-[10px] font-medium shrink-0">
            {displayStr}
          </span>
          <span className="truncate text-slate-500 dark:text-slate-400 text-[11px]">
            {jsonStr}
          </span>
        </div>
      );
    }

    const strVal = String(value);
    const isLong = strVal.length > 32;
    const truncatedStr = isLong ? strVal.substring(0, 32) + '...' : strVal;

    return (
      <span className="font-mono text-xs text-slate-800 dark:text-slate-200 truncate block max-w-[240px]" title={strVal}>
        {truncatedStr}
      </span>
    );
  };

  return (
    <div className="w-full flex-1 overflow-auto relative font-sans text-xs">
      <table className="w-full text-left border-collapse">
        
        {/* Sticky Header */}
        <thead className="bg-slate-50 dark:bg-[#0D111D] sticky top-0 z-20 border-b border-slate-200 dark:border-[#1E2638]">
          <tr>
            {/* Checkbox Column */}
            <th className="py-2 px-3 w-10 text-center border-r border-slate-200 dark:border-[#1E2638]/60 bg-slate-50 dark:bg-[#0D111D] sticky left-0 z-30">
              <input
                type="checkbox"
                onChange={toggleSelectAll}
                className="rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500"
              />
            </th>

            <th className="py-2 px-3 w-12 text-center font-mono text-[10px] text-slate-400 border-r border-slate-200 dark:border-[#1E2638]/60 bg-slate-50 dark:bg-[#0D111D] sticky left-10 z-30">
              #
            </th>

            {columns.map((col) => {
              const isSorted = sortBy === col;
              const dtype = typeMap[col] || 'string';

              return (
                <th
                  key={col}
                  onClick={() => onSort(col)}
                  className="py-2 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#161D2F] cursor-pointer select-none border-r border-slate-200/60 dark:border-[#1E2638]/40 whitespace-nowrap min-w-[120px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-col">
                      <span className="font-mono text-[11px] font-medium text-slate-900 dark:text-white">
                        {col}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400 font-normal">
                        {dtype}
                      </span>
                    </div>
                    <div className="text-slate-400">
                      {isSorted ? (
                        sortOrder === 'asc' ? (
                          <ArrowUp className="w-3 h-3 text-indigo-500" />
                        ) : (
                          <ArrowDown className="w-3 h-3 text-indigo-500" />
                        )
                      ) : null}
                    </div>
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>

        {/* Table Body */}
        <tbody className="divide-y divide-slate-100 dark:divide-[#1E2638]/60 bg-white dark:bg-[#0D111D]">
          {rows.map((row, rowIdx) => {
            const globalRowIdx = (page - 1) * pageSize + rowIdx + 1;
            const isSelectedRow = selectedRowIdx === globalRowIdx;
            const isChecked = !!selectedRows[rowIdx];

            return (
              <tr
                key={rowIdx}
                onClick={() => onRowClick(row, globalRowIdx)}
                className={`hover:bg-slate-50 dark:hover:bg-[#131927] cursor-pointer transition-colors ${
                  isSelectedRow ? 'bg-indigo-500/10 dark:bg-indigo-600/15' : isChecked ? 'bg-indigo-500/5' : ''
                }`}
              >
                {/* Checkbox Cell */}
                <td className="py-1.5 px-3 text-center border-r border-slate-200/60 dark:border-[#1E2638]/60 sticky left-0 bg-white dark:bg-[#0D111D] z-10" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={(e) => toggleSelectRow(rowIdx, e)}
                    className="rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500"
                  />
                </td>

                <td className="py-1.5 px-3 text-center font-mono text-[10px] text-slate-400 border-r border-slate-200/60 dark:border-[#1E2638]/60 sticky left-10 bg-white dark:bg-[#0D111D] z-10">
                  {globalRowIdx}
                </td>

                {columns.map((col) => (
                  <td
                    key={col}
                    className="py-1.5 px-3 border-r border-slate-100 dark:border-[#1E2638]/30 whitespace-nowrap"
                  >
                    {renderCellContent(row[col], col)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>

      </table>
    </div>
  );
}
