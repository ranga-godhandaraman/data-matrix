import React, { useState } from 'react';
import { Search } from 'lucide-react';

export function RightSchemaPanel({ schema = [], onSelectColumnForStats }) {
  const [columnSearch, setColumnSearch] = useState('');

  const filteredSchema = schema.filter((c) =>
    c.name.toLowerCase().includes(columnSearch.toLowerCase()) ||
    c.dtype.toLowerCase().includes(columnSearch.toLowerCase())
  );

  return (
    <div className="w-72 border-l border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#0D111D] flex flex-col shrink-0 select-none text-xs">
      <div className="px-3 py-2.5 border-b border-slate-200 dark:border-[#1E2638]">
        <div className="font-semibold text-slate-900 dark:text-white">Schema</div>
        <div className="text-[11px] text-slate-500 font-mono mt-0.5">{schema.length} columns</div>
      </div>

      <div className="p-2.5 border-b border-slate-100 dark:border-[#1E2638]">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={columnSearch}
            onChange={(e) => setColumnSearch(e.target.value)}
            placeholder="Search columns..."
            className="w-full pl-8 pr-3 py-1.5 rounded-md border border-slate-200 dark:border-[#1E2638] bg-slate-50 dark:bg-[#131927] text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 dark:bg-[#131927] text-[10px] uppercase tracking-wide text-slate-400 border-b border-slate-100 dark:border-[#1E2638] sticky top-0">
            <tr>
              <th className="py-1.5 px-3 font-medium">Column</th>
              <th className="py-1.5 px-3 font-medium">Type</th>
              <th className="py-1.5 px-3 font-medium text-right">Null</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#1E2638]/60 font-mono text-[11px]">
            {filteredSchema.map((col) => (
              <tr
                key={col.name}
                onClick={() => onSelectColumnForStats(col.name)}
                className="hover:bg-slate-50 dark:hover:bg-[#161D2F] cursor-pointer"
              >
                <td className="py-1.5 px-3 font-medium text-slate-800 dark:text-slate-200 truncate max-w-[110px]">
                  {col.name}
                </td>
                <td className="py-1.5 px-3 text-slate-500 dark:text-slate-400 truncate max-w-[90px]">
                  {col.dtype}
                </td>
                <td className="py-1.5 px-3 text-right text-slate-400">
                  {col.nullable ? 'Yes' : 'No'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="px-3 py-2 border-t border-slate-200 dark:border-[#1E2638] text-[11px] text-slate-400">
        Showing {filteredSchema.length} of {schema.length}
      </div>
    </div>
  );
}
