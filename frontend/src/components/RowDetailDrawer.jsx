import React, { useState } from 'react';
import { X, Copy, Check, Code, FileText } from 'lucide-react';

export function RowDetailDrawer({ rowData, rowIndex, onClose, schema = [] }) {
  const [copied, setCopied] = useState(false);
  const [copiedField, setCopiedField] = useState(null);

  if (!rowData) return null;

  // Build type mapping
  const typeMap = {};
  if (Array.isArray(schema)) {
    schema.forEach((col) => {
      typeMap[col.name] = col.dtype;
    });
  }

  const handleCopyRowJSON = () => {
    navigator.clipboard.writeText(JSON.stringify(rowData, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleCopyField = (key, val) => {
    const textToCopy = typeof val === 'object' ? JSON.stringify(val, null, 2) : String(val);
    navigator.clipboard.writeText(textToCopy);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end">
      <div 
        className="w-full max-w-lg bg-white dark:bg-zinc-950 h-full border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col animate-in slide-in-from-right duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Drawer Header */}
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50 dark:bg-zinc-900/60">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-500" />
            <div>
              <h2 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                Row #{rowIndex}
              </h2>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">
                Detailed cell key-value inspector
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyRowJSON}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors font-mono"
              title="Copy row as JSON"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'JSON'}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Drawer Body - Fields List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 font-sans text-xs">
          {Object.entries(rowData).map(([key, value]) => {
            const dtype = typeMap[key] || '';
            const isNull = value === null || value === undefined;
            const isComplex = typeof value === 'object' && !isNull;

            return (
              <div
                key={key}
                className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-900/40 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors group"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100 font-mono text-xs">
                      {key}
                    </span>
                    {dtype && (
                      <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-zinc-200/60 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                        {dtype}
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => handleCopyField(key, value)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-opacity"
                    title="Copy value"
                  >
                    {copiedField === key ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>

                {/* Field Value Display */}
                {isNull ? (
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-200/50 dark:bg-zinc-800 text-zinc-400">
                    NULL
                  </span>
                ) : isComplex ? (
                  <div className="mt-1">
                    <pre className="p-2.5 rounded-md bg-zinc-900 text-zinc-200 dark:bg-zinc-900/90 font-mono text-[11px] overflow-x-auto border border-zinc-800">
                      {JSON.stringify(value, null, 2)}
                    </pre>
                  </div>
                ) : (
                  <div className="font-mono text-xs text-zinc-800 dark:text-zinc-200 break-words">
                    {String(value)}
                  </div>
                )}
              </div>
            );
          })}
        </div>

      </div>
    </div>
  );
}
