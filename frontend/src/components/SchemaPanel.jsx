import React from 'react';
import { X, Table, BarChart2, CheckCircle, XCircle } from 'lucide-react';

export function SchemaPanel({ isOpen, onClose, schema = [], onSelectColumnForStats }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end">
      <div 
        className="w-full max-w-md bg-white dark:bg-zinc-950 h-full border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col animate-in slide-in-from-right duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50 dark:bg-zinc-900/60">
          <div className="flex items-center gap-2">
            <Table className="w-4 h-4 text-blue-500" />
            <h2 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
              Parquet Schema ({schema.length} Columns)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Schema Table */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden font-sans text-xs">
            <table className="w-full text-left border-collapse">
              <thead className="bg-zinc-100 dark:bg-zinc-900/80 text-zinc-600 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800">
                <tr>
                  <th className="py-2 px-3 font-medium">Column</th>
                  <th className="py-2 px-3 font-medium">Type</th>
                  <th className="py-2 px-3 font-medium text-center">Nullable</th>
                  <th className="py-2 px-3 font-medium text-right">Stats</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {schema.map((col) => (
                  <tr key={col.name} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50">
                    <td className="py-2.5 px-3 font-mono font-medium text-zinc-900 dark:text-zinc-100 truncate max-w-[120px]">
                      {col.name}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-blue-600 dark:text-blue-400">
                      {col.dtype}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono">
                      {col.nullable ? (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                          Yes
                        </span>
                      ) : (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold">
                          No
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => onSelectColumnForStats(col.name)}
                        className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 hover:text-blue-500 transition-colors"
                        title={`Analyze statistics for ${col.name}`}
                      >
                        <BarChart2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
