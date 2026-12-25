import { AlertCircle, FolderOpen, Play, Plus, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { TranslationKey } from '../data/i18n';
import { FOLDER_PRESETS, URL_PRESETS } from '../data/mockDownloads';
import type { DownloadCategory, DownloadQueue } from '../types/download';
import {
  getCategorySubfolder,
  getQueueDisplayName,
  inferCategoryFromName,
  inferFileNameFromUrl,
  isValidDownloadUrl,
} from '../utils/formatters';

export interface NewUrlEntry {
  url: string;
  fileName: string;
  savePath: string;
  category: DownloadCategory;
}

interface AddUrlModalProps {
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  queues: DownloadQueue[];
  defaultFolder: string;
  defaultConnections: number;
  organizeByCategory: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    entries: NewUrlEntry[];
    connections: number;
    queueId: string;
    startNow: boolean;
  }) => void;
}

const CATEGORIES: Array<{ id: DownloadCategory; labelKey: TranslationKey }> = [
  { id: 'video', labelKey: 'video' },
  { id: 'audio', labelKey: 'audio' },
  { id: 'compressed', labelKey: 'compressed' },
  { id: 'programs', labelKey: 'programs' },
  { id: 'documents', labelKey: 'documents' },
  { id: 'other', labelKey: 'other' },
];

export function AddUrlModal({
  t,
  queues,
  defaultFolder,
  defaultConnections,
  organizeByCategory,
  onClose,
  onSubmit,
}: AddUrlModalProps) {
  const [rawUrls, setRawUrls] = useState('');
  const [categoryMode, setCategoryMode] = useState<'auto' | DownloadCategory>('auto');
  const [savePath, setSavePath] = useState(defaultFolder);
  const [connections, setConnections] = useState(defaultConnections);
  const [queueId, setQueueId] = useState(queues.find((q) => q.isMain)?.id || queues[0]?.id || 'main');
  const [showFolderPicker, setShowFolderPicker] = useState(false);
  const [submittedError, setSubmittedError] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const parsed = useMemo(() => {
    const lines = rawUrls.split(/\r?\n/);
    const valid: string[] = [];
    const invalidLines: number[] = [];

    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      if (isValidDownloadUrl(trimmed)) {
        valid.push(trimmed);
      } else {
        invalidLines.push(idx + 1);
      }
    });

    return { valid, invalidLines };
  }, [rawUrls]);

  const handleAction = (startNow: boolean) => {
    if (parsed.valid.length === 0) {
      setSubmittedError(t('urlsRequired'));
      return;
    }

    const baseFolder = savePath.trim() || defaultFolder;
    const entries: NewUrlEntry[] = parsed.valid.map((url) => {
      const fileName = inferFileNameFromUrl(url);
      const category =
        categoryMode === 'auto'
          ? inferCategoryFromName(fileName || url)
          : categoryMode;
      const itemFolder =
        organizeByCategory && baseFolder === defaultFolder
          ? `${baseFolder}\\${getCategorySubfolder(category)}`
          : baseFolder;

      return {
        url,
        fileName,
        savePath: itemFolder,
        category,
      };
    });

    onSubmit({
      entries,
      connections,
      queueId,
      startNow,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/45 dark:bg-black/65"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t('addUrlTitle')}
    >
      <div className="w-full max-w-xl rounded-lg bg-white dark:bg-[#181b22] border border-slate-300 dark:border-[#2e3545] shadow-2xl overflow-hidden">
        {/* Title bar */}
        <div className="flex items-center justify-between px-4 h-10 bg-[#f3f5f8] dark:bg-[#13161c] border-b border-slate-200 dark:border-[#262b36]">
          <h2 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
            {t('addUrlTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('cancel')}
            className="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-[#252a35] hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5 text-xs">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="add-urls-textarea"
                className="font-semibold text-slate-700 dark:text-slate-200"
              >
                {t('labelUrls')}
              </label>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  {t('samples')}:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setRawUrls(URL_PRESETS.single);
                    setSubmittedError('');
                  }}
                  className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
                >
                  {t('sampleSingle')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRawUrls(URL_PRESETS.batch);
                    setSubmittedError('');
                  }}
                  className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
                >
                  {t('sampleBatch')}
                </button>
              </div>
            </div>
            <textarea
              id="add-urls-textarea"
              rows={4}
              autoFocus
              value={rawUrls}
              onChange={(e) => {
                setRawUrls(e.target.value);
                setSubmittedError('');
              }}
              placeholder={t('urlsPlaceholder')}
              dir="ltr"
              className="w-full p-2.5 rounded-md font-mono text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 text-start resize-y"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="text-slate-500 dark:text-slate-400">{t('addUrlHint')}</span>
              {parsed.valid.length > 0 && (
                <span className="font-medium text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                  {t('validUrlsCount', { valid: parsed.valid.length })}
                </span>
              )}
            </div>

            {parsed.invalidLines.length > 0 && (
              <div className="flex items-start gap-1.5 text-[11px] text-amber-700 dark:text-amber-400">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  {t('invalidLineWarning', {
                    count: parsed.invalidLines.length,
                    lines: parsed.invalidLines.join(', '),
                  })}
                </span>
              </div>
            )}

            {submittedError && (
              <div className="flex items-start gap-1.5 text-[11px] text-red-600 dark:text-red-400">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{submittedError}</span>
              </div>
            )}
          </div>

          {/* Save Folder */}
          <div className="space-y-1">
            <label
              htmlFor="add-save-input"
              className="block font-semibold text-slate-700 dark:text-slate-200"
            >
              {t('labelSaveTo')}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="add-save-input"
                type="text"
                value={savePath}
                onChange={(e) => setSavePath(e.target.value)}
                dir="ltr"
                className="flex-1 h-8 px-2.5 rounded-md font-mono text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 text-start"
              />
              <button
                type="button"
                onClick={() => setShowFolderPicker((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md border border-slate-300 dark:border-[#323846] bg-[#f8fafc] dark:bg-[#1e222b] hover:bg-slate-100 dark:hover:bg-[#252a35] text-slate-700 dark:text-slate-200 font-medium cursor-pointer whitespace-nowrap shrink-0"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>{t('browse')}</span>
              </button>
            </div>
            {showFolderPicker && (
              <div className="mt-1 p-1 rounded-md border border-slate-200 dark:border-[#2e3545] bg-white dark:bg-[#1e222b] shadow-lg max-h-36 overflow-y-auto">
                {FOLDER_PRESETS.map((folder) => (
                  <button
                    key={folder}
                    type="button"
                    onClick={() => {
                      setSavePath(folder);
                      setShowFolderPicker(false);
                    }}
                    dir="ltr"
                    className="w-full text-start px-2 py-1.5 rounded font-mono text-[11px] text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-500/15 cursor-pointer"
                  >
                    {folder}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Category + Queue */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="add-category-select"
                className="block font-semibold text-slate-700 dark:text-slate-200"
              >
                {t('labelCategory')}
              </label>
              <select
                id="add-category-select"
                value={categoryMode}
                onChange={(e) =>
                  setCategoryMode(e.target.value as 'auto' | DownloadCategory)
                }
                className="w-full h-8 px-2 rounded-md text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="auto">{t('categoryAuto')}</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {t(c.labelKey)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="add-queue-select"
                className="block font-semibold text-slate-700 dark:text-slate-200"
              >
                {t('labelQueue')}
              </label>
              <select
                id="add-queue-select"
                value={queueId}
                onChange={(e) => setQueueId(e.target.value)}
                className="w-full h-8 px-2 rounded-md text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                {queues.map((q) => (
                  <option key={q.id} value={q.id}>
                    {getQueueDisplayName(q, t)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Connections Slider */}
          <div className="pt-1 space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="add-conn-slider"
                className="font-semibold text-slate-700 dark:text-slate-200"
              >
                {t('labelConnections')}
              </label>
              <span className="font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                {t('connectionsValue', { count: connections })}
              </span>
            </div>
            <input
              id="add-conn-slider"
              type="range"
              min={1}
              max={32}
              step={1}
              value={connections}
              onChange={(e) => setConnections(Number(e.target.value))}
              className="win-slider w-full bg-slate-200 dark:bg-[#2a303d]"
            />
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>{t('connectionsHint')}</span>
              <span className="font-mono tabular-nums shrink-0 ms-2 bidi-ltr">1–32</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-4 py-2.5 bg-[#f3f5f8] dark:bg-[#13161c] border-t border-slate-200 dark:border-[#262b36]">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center px-3 h-8 rounded-md border border-slate-300 dark:border-[#323846] bg-white dark:bg-[#1e222b] hover:bg-slate-100 dark:hover:bg-[#252a35] text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer"
          >
            {t('cancel')}
          </button>
          <button
            type="button"
            onClick={() => handleAction(false)}
            className="inline-flex items-center gap-1.5 px-3 h-8 rounded-md border border-blue-200 dark:border-blue-500/40 bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-100 dark:hover:bg-blue-500/25 text-blue-700 dark:text-blue-300 text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('addToQueue')}</span>
          </button>
          <button
            type="button"
            onClick={() => handleAction(true)}
            className="inline-flex items-center gap-1.5 px-3.5 h-8 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 rtl:scale-x-[-1]" />
            <span>{t('startNow')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
