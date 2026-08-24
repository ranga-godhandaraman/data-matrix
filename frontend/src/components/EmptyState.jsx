import React from 'react';
import { Database, SearchX } from 'lucide-react';

export function EmptyState({ 
  title = "No Parquet File Loaded", 
  description = "Upload a .parquet file above to instantly explore its data schema, rows, and metadata." 
}) {
  return (
    <div className="w-full max-w-xl mx-auto my-12 p-8 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white/50 dark:bg-zinc-900/30 text-center font-sans">
      <div className="inline-flex p-3 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-400 mb-3">
        <Database className="w-8 h-8" />
      </div>
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
        {title}
      </h3>
      <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
        {description}
      </p>
    </div>
  );
}
