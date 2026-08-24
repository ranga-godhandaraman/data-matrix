import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, X, Copy, Check, Terminal, Activity } from 'lucide-react';

export function BottomInspector({ 
  selectedRow, 
  onClose, 
  activeFile, 
  onSelectPrevRow, 
  onSelectNextRow,
  onOpenStatsModal
}) {
  const [activeTab, setActiveTab] = useState('details');
  const [copied, setCopied] = useState(false);

  if (!selectedRow && !activeFile) return null;

  const rowData = selectedRow?.row || {};
  const rowIdx = selectedRow?.idx || 1;

  const handleCopyJSON = () => {
    navigator.clipboard.writeText(JSON.stringify(rowData, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  // Group fields into primitive vs complex
  const primitives = [];
  const complex = [];

  if (selectedRow) {
    Object.entries(rowData).forEach(([k, v]) => {
      if (typeof v === 'object' && v !== null) {
        complex.push([k, v]);
      } else {
        primitives.push([k, v]);
      }
    });
  }

  return (
    <div className="border-t border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#0D111D] flex flex-col shrink-0 font-sans text-xs transition-colors">
      
      {/* Tab Navigation & Row Switcher Bar */}
      <div className="px-6 border-b border-slate-200 dark:border-[#1E2638] flex items-center justify-between bg-slate-50/50 dark:bg-[#131927]/60">
        
        {/* Tabs */}
        <div className="flex items-center gap-6">
          <button
            onClick={() => setActiveTab('details')}
            className={`py-2.5 font-medium text-xs border-b-2 transition-colors ${
              activeTab === 'details'
                ? 'border-slate-900 dark:border-white text-slate-900 dark:text-white'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Row Details
          </button>
          <button
            onClick={() => {
              setActiveTab('statistics');
              if (activeFile?.schema?.[0]?.name) {
                onOpenStatsModal(activeFile.schema[0].name);
              }
            }}
            className={`py-2.5 font-medium text-xs border-b-2 transition-colors ${
              activeTab === 'statistics'
                ? 'border-slate-900 dark:border-white text-slate-900 dark:text-white'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Statistics
          </button>
        </div>

        {/* Row Stepper & Actions */}
        {selectedRow && (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 font-mono text-xs">
              <span className="text-slate-400">Row</span>
              <span className="font-bold text-slate-900 dark:text-white">#{rowIdx}</span>
              <div className="flex items-center gap-0.5 ml-2">
                <button
                  onClick={onSelectPrevRow}
                  className="p-1 rounded hover:bg-slate-200 dark:hover:bg-[#1E2638] text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  title="Previous Row"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={onSelectNextRow}
                  className="p-1 rounded hover:bg-slate-200 dark:hover:bg-[#1E2638] text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  title="Next Row"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <button
              onClick={handleCopyJSON}
              className="flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#131927] font-mono text-[11px] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#161D2F]"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied' : 'JSON'}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Row Details Grid Content */}
      {activeTab === 'details' && !selectedRow && (
        <div className="px-5 py-8 text-center text-slate-400 text-xs">
          Select a row to inspect its complete data
        </div>
      )}

      {selectedRow && activeTab === 'details' && (
        <div className="p-4 max-h-56 overflow-y-auto">
          <div className="mb-2 font-mono text-[11px] text-slate-500">Row #{rowIdx}</div>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <div className="md:col-span-2 grid grid-cols-2 gap-x-6 gap-y-1 font-mono text-xs">
              {primitives.map(([k, v]) => (
                <div key={k} className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-[#1E2638]/40">
                  <span className="text-slate-400 text-[11px] truncate max-w-[100px]">{k}</span>
                  {v === null ? (
                    <span className="text-[10px] text-slate-500">NULL</span>
                  ) : (
                    <span className="font-medium text-slate-900 dark:text-white truncate max-w-[140px]">
                      {String(v)}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {complex.map(([k, v]) => (
              <div key={k} className="space-y-1">
                <span className="font-mono text-[11px] font-medium text-slate-400">{k}</span>
                <pre className="p-2.5 rounded-md bg-slate-900 text-slate-200 dark:bg-[#070A12] border border-slate-800 font-mono text-[11px] overflow-x-auto max-h-36">
                  {JSON.stringify(v, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="px-5 py-1.5 border-t border-slate-200 dark:border-[#1E2638] bg-slate-50 dark:bg-[#070A12] flex items-center justify-between gap-4 text-[11px] font-mono text-slate-500 dark:text-slate-400 overflow-x-auto">
        <div className="flex items-center gap-4 shrink-0">
          <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Local
          </span>
          {activeFile && (
            <>
              <span className="truncate max-w-[180px]">{activeFile.filename}</span>
              <span>{activeFile.rows >= 1000000 ? `${(activeFile.rows / 1000000).toFixed(2)}M` : activeFile.rows?.toLocaleString()} rows</span>
              <span>{activeFile.columns} columns</span>
            </>
          )}
        </div>

        {activeFile && (
          <div className="hidden md:flex items-center gap-4 shrink-0">
            <span>{(activeFile.file_size / (1024 * 1024 * 1024)).toFixed(2)} GB</span>
            <span>{activeFile.row_groups} row groups</span>
            <span>{activeFile.codec || 'SNAPPY'}</span>
          </div>
        )}
      </div>

    </div>
  );
}
