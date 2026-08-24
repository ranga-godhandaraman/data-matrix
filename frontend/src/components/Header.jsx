import React, { useState, useEffect } from 'react';
import { 
  Database, 
  Sun, 
  Moon, 
  FileSpreadsheet, 
  Download, 
  Table, 
  Upload, 
  ChevronDown,
  Trash2,
  Plus
} from 'lucide-react';

export function Header({ 
  activeFile, 
  recentFiles, 
  onSelectFile, 
  onDeleteFile, 
  onOpenSchema, 
  onOpenExport, 
  onNewUpload 
}) {
  const [darkMode, setDarkMode] = useState(() => {
    return document.documentElement.classList.contains('dark') || 
      !('theme' in localStorage) || 
      localStorage.theme === 'dark';
  });
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.theme = 'dark';
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.theme = 'light';
    }
  }, [darkMode]);

  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 sticky top-0 z-30 transition-colors">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        
        {/* Left: Brand logo & Title */}
        <div 
          onClick={onNewUpload}
          className="flex items-center gap-3 cursor-pointer group"
          title="Return to Home / Upload"
        >
          <div className="p-1.5 rounded-lg bg-blue-600/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 border border-blue-500/20 group-hover:bg-blue-500/20 transition-colors">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-semibold text-sm sm:text-base text-zinc-900 dark:text-zinc-100 tracking-tight">
                Parquet Explorer
              </h1>
              <span className="px-1.5 py-0.5 text-[10px] font-mono font-medium rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                v1.0
              </span>
            </div>
            <p className="hidden md:block text-xs text-zinc-500 dark:text-zinc-400">
              High-performance PyArrow file viewer
            </p>
          </div>
        </div>

        {/* Center: File Selector Dropdown if active file */}
        {activeFile && (
          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 text-xs font-mono text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shadow-2xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-blue-500" />
              <span className="max-w-[160px] sm:max-w-[240px] truncate">{activeFile.filename}</span>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            </button>

            {dropdownOpen && (
              <div className="absolute left-1/2 -translate-x-1/2 mt-1 w-72 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xl z-50 py-1 font-sans text-xs">
                <div className="px-3 py-1.5 text-[10px] font-mono text-zinc-400 uppercase tracking-wider border-b border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
                  <span>Recent Files</span>
                  <span className="text-[10px] font-normal text-zinc-500">{recentFiles.length} files</span>
                </div>
                <div className="max-h-48 overflow-y-auto">
                  {recentFiles.map((file) => (
                    <div 
                      key={file.file_id}
                      className={`flex items-center justify-between px-3 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 cursor-pointer ${file.file_id === activeFile.file_id ? 'bg-blue-50/50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 font-semibold' : 'text-zinc-700 dark:text-zinc-300'}`}
                      onClick={() => {
                        onSelectFile(file.file_id);
                        setDropdownOpen(false);
                      }}
                    >
                      <div className="truncate flex-1 font-mono text-[11px]">
                        {file.filename}
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteFile(file.file_id);
                        }}
                        className="p-1 hover:text-red-500 rounded transition-colors text-zinc-400"
                        title="Remove file"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="border-t border-zinc-100 dark:border-zinc-800/80 p-1">
                  <button
                    onClick={() => {
                      onNewUpload();
                      setDropdownOpen(false);
                    }}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/60 font-medium transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Upload New Parquet File
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Right Action Controls */}
        <div className="flex items-center gap-2">
          
          {/* Explicit Upload Button ALWAYS Visible */}
          <button
            onClick={onNewUpload}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors shadow-xs"
            title="Upload a new Parquet file"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload File</span>
          </button>

          {activeFile && (
            <>
              <button
                onClick={onOpenSchema}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 transition-colors font-medium"
                title="View Schema"
              >
                <Table className="w-3.5 h-3.5 text-blue-500" />
                <span className="hidden sm:inline">Schema</span>
              </button>

              <button
                onClick={onOpenExport}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 transition-colors font-medium"
                title="Export Data"
              >
                <Download className="w-3.5 h-3.5 text-emerald-500" />
                <span className="hidden sm:inline">Export</span>
              </button>
            </>
          )}

          {/* Theme Toggle */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            title="Toggle theme"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

      </div>
    </header>
  );
}
