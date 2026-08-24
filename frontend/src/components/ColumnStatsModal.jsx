import React, { useState, useEffect } from 'react';
import { X, BarChart2, Loader2, Hash, Percent, Layers, Activity } from 'lucide-react';
import { fetchColumnStats } from '../services/api';

export function ColumnStatsModal({ fileId, columnName, onClose }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!fileId || !columnName) return;
    setLoading(true);
    setError(null);

    fetchColumnStats(fileId, columnName)
      .then((data) => setStats(data))
      .catch((err) => setError(err.message || 'Failed to load column stats'))
      .finally(() => setLoading(false));
  }, [fileId, columnName]);

  if (!columnName) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div 
        className="w-full max-w-lg bg-white dark:bg-zinc-950 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden font-sans animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Modal Header */}
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50 dark:bg-zinc-900/60">
          <div className="flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-blue-500" />
            <div>
              <h3 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                Column Analysis: <span className="font-mono text-blue-600 dark:text-blue-400">{columnName}</span>
              </h3>
              {stats && (
                <span className="text-[10px] font-mono text-zinc-500">
                  Data Type: {stats.data_type}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-5 text-xs">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-8 space-y-3">
              <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
              <span className="text-zinc-500">Calculating DuckDB statistics...</span>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-red-500/10 text-red-500 text-center">
              {error}
            </div>
          ) : stats ? (
            <>
              {/* Main Metric Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40">
                  <div className="text-[10px] uppercase font-medium text-zinc-400 mb-1">Distinct Values</div>
                  <div className="font-mono text-base font-bold text-zinc-900 dark:text-zinc-100">
                    {stats.distinct_count?.toLocaleString()}
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40">
                  <div className="text-[10px] uppercase font-medium text-zinc-400 mb-1">Null Count</div>
                  <div className="font-mono text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center justify-between">
                    <span>{stats.null_count?.toLocaleString()}</span>
                    <span className="text-[10px] text-zinc-400 font-normal">
                      ({Number(stats.null_pct ?? 0).toFixed(1)}%)
                    </span>
                  </div>
                </div>

                {stats.min !== null && stats.min !== undefined && (
                  <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40">
                    <div className="text-[10px] uppercase font-medium text-zinc-400 mb-1">Minimum</div>
                    <div className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {String(stats.min)}
                    </div>
                  </div>
                )}

                {stats.max !== null && stats.max !== undefined && (
                  <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40">
                    <div className="text-[10px] uppercase font-medium text-zinc-400 mb-1">Maximum</div>
                    <div className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {String(stats.max)}
                    </div>
                  </div>
                )}
              </div>

              {stats.mean !== null && stats.mean !== undefined && (
                <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40">
                  <div className="text-[10px] uppercase font-medium text-zinc-400 mb-1">Mean (Average)</div>
                  <div className="font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {typeof stats.mean === 'number' ? stats.mean.toFixed(4) : String(stats.mean)}
                  </div>
                </div>
              )}

              {/* Frequency Distribution */}
              {stats.top_values && stats.top_values.length > 0 && (
                <div>
                  <div className="font-semibold text-zinc-800 dark:text-zinc-200 mb-2">
                    Top Frequent Values
                  </div>
                  <div className="space-y-2">
                    {stats.top_values.map((item, idx) => {
                      const maxCount = stats.top_values[0].count;
                      const pct = Math.round((item.count / maxCount) * 100);

                      return (
                        <div key={idx} className="space-y-1">
                          <div className="flex justify-between font-mono text-[11px]">
                            <span className="truncate max-w-[240px] text-zinc-800 dark:text-zinc-200">
                              {String(item.value)}
                            </span>
                            <span className="text-zinc-400 font-semibold">{item.count.toLocaleString()}</span>
                          </div>
                          <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                            <div 
                              className="bg-blue-500 h-full rounded-full transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>

      </div>
    </div>
  );
}
