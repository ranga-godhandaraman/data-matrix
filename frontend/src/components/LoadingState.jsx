import React from 'react';

export function LoadingState({ rows = 8, cols = 5 }) {
  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-4 animate-pulse space-y-3">
      {/* Header skeleton */}
      <div className="h-10 bg-zinc-200/60 dark:bg-zinc-800/50 rounded-xl w-full" />
      
      {/* Table skeleton */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden space-y-2 p-2">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="flex gap-3 py-2">
            <div className="h-6 w-8 bg-zinc-200/50 dark:bg-zinc-800/40 rounded" />
            {Array.from({ length: cols }).map((_, c) => (
              <div key={c} className="h-6 flex-1 bg-zinc-200/50 dark:bg-zinc-800/40 rounded" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
