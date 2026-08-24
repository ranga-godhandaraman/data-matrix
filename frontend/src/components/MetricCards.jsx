import React from 'react';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function MetricCards({ metadata }) {
  if (!metadata) return null;

  const items = [
    {
      label: 'Rows',
      value: metadata.rows?.toLocaleString() || '0',
    },
    {
      label: 'Columns',
      value: metadata.columns?.toString() || '0',
    },
    {
      label: 'File size',
      value: formatBytes(metadata.file_size),
    },
    {
      label: 'Groups',
      value: metadata.row_groups?.toString() || '1',
    },
    {
      label: 'Version',
      value: `Parquet ${metadata.format_version || '1.0'}`,
    },
    {
      label: 'Compression',
      value: metadata.codec || 'SNAPPY',
    },
  ];

  return (
    <div className="px-5 py-3 border-b border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#0D111D]">
      <div className="flex flex-wrap gap-x-8 gap-y-2">
        {items.map((item) => (
          <div key={item.label} className="min-w-[96px]">
            <div className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums tracking-tight">
              {item.value}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {item.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
