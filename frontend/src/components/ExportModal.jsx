import React, { useState } from 'react';
import {
  X,
  Download,
  FileSpreadsheet,
  FileCode,
  FileText,
  Braces,
  Table2,
  FileType2,
  Database,
} from 'lucide-react';
import { getExportUrl } from '../services/api';

const EXPORT_FORMATS = [
  {
    id: 'csv',
    label: 'CSV',
    ext: '.csv',
    description: 'Universal spreadsheet / Excel-friendly',
    icon: FileSpreadsheet,
  },
  {
    id: 'excel',
    label: 'Excel',
    ext: '.xlsx',
    description: 'Native Excel workbook',
    icon: Table2,
  },
  {
    id: 'json',
    label: 'JSON',
    ext: '.json',
    description: 'Pretty-printed array of records',
    icon: Braces,
  },
  {
    id: 'ndjson',
    label: 'NDJSON',
    ext: '.ndjson',
    description: 'Newline-delimited JSON for pipelines',
    icon: FileCode,
  },
  {
    id: 'xml',
    label: 'XML',
    ext: '.xml',
    description: 'Structured markup for integrations',
    icon: FileType2,
  },
  {
    id: 'html',
    label: 'HTML',
    ext: '.html',
    description: 'Standalone styled data table',
    icon: FileText,
  },
  {
    id: 'tsv',
    label: 'TSV',
    ext: '.tsv',
    description: 'Tab-separated values',
    icon: FileSpreadsheet,
  },
  {
    id: 'markdown',
    label: 'Markdown',
    ext: '.md',
    description: 'GitHub / docs-ready table',
    icon: FileText,
  },
  {
    id: 'parquet',
    label: 'Parquet',
    ext: '.parquet',
    description: 'Re-export filtered columnar data',
    icon: Database,
  },
];

export function ExportModal({
  isOpen,
  onClose,
  activeFile,
  search,
  sortBy,
  sortOrder,
  filters,
  columns = null,
  onExported,
}) {
  const [format, setFormat] = useState('csv');

  if (!isOpen || !activeFile) return null;

  const selected = EXPORT_FORMATS.find((f) => f.id === format) || EXPORT_FORMATS[0];

  const handleExport = () => {
    const url = getExportUrl(
      activeFile.file_id,
      format,
      search,
      sortBy,
      sortOrder,
      filters,
      columns,
    );
    window.open(url, '_blank');
    onExported?.({
      filename: `${(activeFile.filename || 'export').replace(/\.parquet$/i, '')}_export${selected.ext}`,
      format,
      url,
      rowsLabel: 'up to 10,000 rows',
      status: 'completed',
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className="w-full max-w-2xl bg-white dark:bg-zinc-950 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden font-sans animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50 dark:bg-zinc-900/60">
          <div className="flex items-center gap-2">
            <Download className="w-4 h-4 text-emerald-500" />
            <h3 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
              Export Dataset
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          <p className="text-zinc-600 dark:text-zinc-400">
            Export the active dataset with current search, sort, and column filters applied
            (up to 10,000 rows).
          </p>

          <div className="space-y-2">
            <label className="block text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
              Select Export Format
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {EXPORT_FORMATS.map((option) => {
                const Icon = option.icon;
                const isActive = format === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setFormat(option.id)}
                    className={`p-3 rounded-xl border text-left flex flex-col gap-1.5 transition-all ${
                      isActive
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="font-semibold text-xs">{option.label}</span>
                      <span className="ml-auto font-mono text-[10px] opacity-70">{option.ext}</span>
                    </div>
                    <span className={`text-[10px] leading-snug ${isActive ? 'opacity-90' : 'text-zinc-400'}`}>
                      {option.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-2">
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              onClick={handleExport}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700 shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              Download {selected.label}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
