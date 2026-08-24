import React from 'react';
import { FileText, Layers, Columns, HardDrive, Cpu, Percent } from 'lucide-react';

function formatBytes(bytes, decimals = 2) {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

function formatNumber(num) {
  if (num === undefined || num === null) return '0';
  return num.toLocaleString();
}

export function FileSummary({ metadata }) {
  if (!metadata) return null;

  const stats = [
    {
      label: 'Filename',
      value: metadata.filename,
      icon: FileText,
      color: 'text-blue-500',
    },
    {
      label: 'Total Rows',
      value: formatNumber(metadata.rows),
      icon: Layers,
      color: 'text-indigo-500',
    },
    {
      label: 'Columns',
      value: formatNumber(metadata.columns),
      icon: Columns,
      color: 'text-emerald-500',
    },
    {
      label: 'File Size',
      value: formatBytes(metadata.file_size),
      icon: HardDrive,
      color: 'text-purple-500',
    },
    {
      label: 'Row Groups',
      value: formatNumber(metadata.row_groups),
      icon: Cpu,
      color: 'text-amber-500',
    },
    {
      label: 'Compression',
      value: metadata.codec || 'SNAPPY',
      icon: Percent,
      color: 'text-cyan-500',
    },
  ];

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div
              key={idx}
              className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/60 shadow-xs hover:border-zinc-300 dark:hover:border-zinc-700/80 transition-colors"
            >
              <div className="flex items-center gap-2 mb-1.5">
                <Icon className={`w-3.5 h-3.5 ${stat.color}`} />
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  {stat.label}
                </span>
              </div>
              <div className="font-mono text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {stat.value}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
