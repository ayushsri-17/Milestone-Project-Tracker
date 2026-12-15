import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ProjectData } from '../types';
import { toLocalDateString } from '../utils/date';
import { formatBytes, getStorageUsageBytes, validateAndParseImport } from '../utils/storage';

interface DataManagementModalProps {
  isOpen: boolean;
  data: ProjectData;
  onClose: () => void;
  onRenameProject: (name: string) => void;
  onImportData: (data: ProjectData) => void;
  onResetSample: () => void;
  onClearAll: () => void;
}

export function DataManagementModal({
  isOpen,
  data,
  onClose,
  onRenameProject,
  onImportData,
  onResetSample,
  onClearAll,
}: DataManagementModalProps) {
  const [projectName, setProjectName] = useState(data.projectName);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [confirmMode, setConfirmMode] = useState<'sample' | 'empty' | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const storageBytes = getStorageUsageBytes();
  const maxApproxBytes = 5 * 1024 * 1024;
  const usagePercent = Math.min(100, Math.round((storageBytes / maxApproxBytes) * 100));

  const handleExport = () => {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `milestone-backup-${toLocalDateString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg({ type: 'success', text: 'Project data exported as JSON.' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = validateAndParseImport(text);
      if (result.error || !result.data) {
        setStatusMsg({ type: 'error', text: result.error || 'Import failed.' });
      } else {
        onImportData(result.data);
        setProjectName(result.data.projectName);
        setStatusMsg({
          type: 'success',
          text: `Imported ${result.data.tasks.length} tasks and ${result.data.activities.length} activity entries.`,
        });
      }
    } catch {
      setStatusMsg({ type: 'error', text: 'Could not read the selected file.' });
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-indigo-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Project & Data Management
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {statusMsg && (
            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                statusMsg.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300'
              }`}
            >
              {statusMsg.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              )}
              <span>{statusMsg.text}</span>
            </div>
          )}

          {/* Project Title */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Project Name
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => {
                  if (projectName.trim()) {
                    onRenameProject(projectName.trim());
                    setStatusMsg({ type: 'success', text: 'Project name updated.' });
                  }
                }}
                className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-700 dark:bg-indigo-600 dark:hover:bg-indigo-500"
              >
                Save
              </button>
            </div>
          </div>

          {/* LocalStorage Usage */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                LocalStorage Footprint
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {formatBytes(storageBytes)} / ~5 MB ({usagePercent}%)
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all ${
                  usagePercent > 80 ? 'bg-rose-500' : 'bg-indigo-500'
                }`}
                style={{ width: `${Math.max(2, usagePercent)}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              All tasks, team names, attachments, notes, and activity logs persist automatically in your browser.
            </p>
          </div>

          {/* Export / Import */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleExport}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/30"
            >
              <Download className="h-4 w-4 text-indigo-500" />
              Export JSON Backup
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/30"
            >
              <Upload className="h-4 w-4 text-emerald-500" />
              Import JSON Backup
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleImportFile}
            />
          </div>

          {/* Reset Options */}
          <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-3.5 dark:border-rose-900/50 dark:bg-rose-950/20">
            <p className="mb-2 text-xs font-semibold text-rose-800 dark:text-rose-300">
              Reset Workspace Data
            </p>

            {confirmMode === null ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmMode('sample')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore Sample Data
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmMode('empty')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:bg-slate-800 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear All Tasks
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-rose-700 dark:text-rose-300">
                  {confirmMode === 'sample'
                    ? 'Replace current tasks and logs with the default sample project?'
                    : 'Permanently delete all tasks and activity logs (keeping your 4 team members)?'}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (confirmMode === 'sample') {
                        onResetSample();
                        setStatusMsg({ type: 'success', text: 'Sample project restored.' });
                      } else {
                        onClearAll();
                        setStatusMsg({ type: 'success', text: 'All tasks cleared.' });
                      }
                      setConfirmMode(null);
                    }}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                  >
                    Yes, Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmMode(null)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
