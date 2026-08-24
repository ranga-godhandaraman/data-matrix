import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({ page, totalPages, totalRows, pageSize, onPageChange, onPageSizeChange }) {
  if (!totalRows || totalRows === 0) return null;

  const startRow = (page - 1) * pageSize + 1;
  const endRow = Math.min(page * pageSize, totalRows);
  const [goto, setGoto] = useState('');

  const submitGoto = (e) => {
    e.preventDefault();
    const n = parseInt(goto, 10);
    if (!Number.isFinite(n)) return;
    const clamped = Math.min(totalPages, Math.max(1, n));
    onPageChange(clamped);
    setGoto('');
  };

  return (
    <div className="px-5 py-2 border-t border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#0D111D] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
      <div className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
        Rows {startRow.toLocaleString()}–{endRow.toLocaleString()} of {totalRows.toLocaleString()}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          className="px-2 py-1 rounded-md border border-slate-200 dark:border-[#1E2638] text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-[#161D2F] disabled:opacity-30"
        >
          <span className="inline-flex items-center gap-0.5">
            <ChevronLeft className="w-3.5 h-3.5" /> Previous
          </span>
        </button>

        <span className="px-2 font-mono tabular-nums text-slate-700 dark:text-slate-300">
          {page.toLocaleString()} / {totalPages.toLocaleString()}
        </span>

        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          className="px-2 py-1 rounded-md border border-slate-200 dark:border-[#1E2638] text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-[#161D2F] disabled:opacity-30"
        >
          <span className="inline-flex items-center gap-0.5">
            Next <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </button>

        <form onSubmit={submitGoto} className="hidden md:flex items-center gap-1.5 ml-2">
          <span className="text-slate-400">Go to</span>
          <input
            value={goto}
            onChange={(e) => setGoto(e.target.value)}
            placeholder="page"
            className="w-16 px-2 py-1 rounded-md border border-slate-200 dark:border-[#1E2638] bg-slate-50 dark:bg-[#131927] font-mono text-slate-800 dark:text-slate-200"
          />
        </form>
      </div>

      {onPageSizeChange && (
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          className="px-2 py-1 rounded-md border border-slate-200 dark:border-[#1E2638] bg-slate-50 dark:bg-[#131927] font-mono text-slate-800 dark:text-slate-200"
        >
          {[25, 50, 100, 250, 500].map((sz) => (
            <option key={sz} value={sz}>{sz} / page</option>
          ))}
        </select>
      )}
    </div>
  );
}
