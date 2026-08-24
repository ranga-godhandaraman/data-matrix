import React, { useState, useRef } from 'react';
import { FileUp, AlertCircle, Loader2 } from 'lucide-react';

export function FileUploader({ onUpload, uploading, error, setError }) {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const validateAndUpload = (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.parquet')) {
      setError('Unsupported file type. Please upload a Parquet (.parquet) file.');
      return;
    }
    setError(null);
    onUpload(file);
  };

  return (
    <div className="w-full max-w-xl mx-auto my-8 px-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragOver(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          if (uploading) return;
          const files = e.dataTransfer.files;
          if (files?.[0]) validateAndUpload(files[0]);
        }}
        onClick={() => !uploading && fileInputRef.current?.click()}
        className={`relative border border-dashed rounded-lg p-10 text-center cursor-pointer select-none transition-colors ${
          isDragOver
            ? 'border-indigo-500 bg-indigo-500/5'
            : uploading
            ? 'border-slate-300 dark:border-[#1E2638] bg-slate-50 dark:bg-[#131927] cursor-not-allowed opacity-80'
            : 'border-slate-300 dark:border-[#1E2638] bg-white dark:bg-[#0D111D] hover:border-slate-400 dark:hover:border-slate-600'
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={(e) => e.target.files?.[0] && validateAndUpload(e.target.files[0])}
          accept=".parquet"
          disabled={uploading}
          className="hidden"
        />

        <div className="flex flex-col items-center gap-3">
          {uploading ? (
            <Loader2 className="w-7 h-7 text-slate-500 animate-spin" />
          ) : (
            <FileUp className="w-7 h-7 text-slate-400" />
          )}

          <div>
            <h3 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100">
              {uploading ? 'Processing Parquet file...' : 'Open a Parquet dataset'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
              {uploading
                ? 'Validating metadata and preparing a streaming dataset...'
                : 'Drop a .parquet file here or browse your computer.'}
            </p>
          </div>

          {!uploading && (
            <button
              type="button"
              className="mt-1 px-3.5 py-1.5 rounded-md bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              Browse files
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 text-center text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
        <p>Parquet only · Files are processed temporarily</p>
        <p>No account required · Data is automatically removed when the session expires</p>
      </div>

      {error && (
        <div className="mt-4 p-3 rounded-md bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 flex items-start gap-2 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="flex-1">{error}</div>
          <button onClick={() => setError(null)} className="font-bold">×</button>
        </div>
      )}
    </div>
  );
}
