import { AlertTriangle, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { TranslationKey } from '../data/i18n';
import type { DeleteMode } from '../types/download';

interface ConfirmDeleteModalProps {
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  count: number;
  singleName?: string;
  onCancel: () => void;
  onConfirm: (mode: DeleteMode) => void;
}

export function ConfirmDeleteModal({
  t,
  count,
  singleName,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  const [mode, setMode] = useState<DeleteMode>('listOnly');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 dark:bg-black/65"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t('confirmDeleteTitle')}
    >
      <div className="w-full max-w-md rounded-lg bg-white dark:bg-[#181b22] border border-slate-300 dark:border-[#2e3545] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 h-10 bg-[#f3f5f8] dark:bg-[#13161c] border-b border-slate-200 dark:border-[#262b36]">
          <h2 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
            {t('confirmDeleteTitle')}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t('cancel')}
            className="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-[#252a35] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-xs">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-slate-800 dark:text-slate-100 leading-relaxed font-medium">
              {count === 1 && singleName
                ? t('confirmDeleteMsgSingle', { name: singleName })
                : t('confirmDeleteMsgMulti', { count })}
            </p>
          </div>

          <div className="space-y-2 ps-6">
            <label className="flex items-start gap-2.5 p-2.5 rounded-md border border-slate-200 dark:border-[#2a303d] hover:bg-slate-50 dark:hover:bg-[#1e222b] cursor-pointer">
              <input
                type="radio"
                name="delete-mode"
                checked={mode === 'listOnly'}
                onChange={() => setMode('listOnly')}
                className="mt-0.5 accent-blue-600 cursor-pointer"
              />
              <div>
                <div className="font-semibold text-slate-800 dark:text-slate-100">
                  {t('deleteListOnly')}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {t('deleteListOnlyDesc')}
                </div>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-2.5 rounded-md border border-slate-200 dark:border-[#2a303d] hover:bg-slate-50 dark:hover:bg-[#1e222b] cursor-pointer">
              <input
                type="radio"
                name="delete-mode"
                checked={mode === 'withFile'}
                onChange={() => setMode('withFile')}
                className="mt-0.5 accent-red-600 cursor-pointer"
              />
              <div>
                <div className="font-semibold text-slate-800 dark:text-slate-100">
                  {t('deleteWithFile')}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {t('deleteWithFileDesc')}
                </div>
              </div>
            </label>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-4 py-2.5 bg-[#f3f5f8] dark:bg-[#13161c] border-t border-slate-200 dark:border-[#262b36]">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center px-3 h-8 rounded-md border border-slate-300 dark:border-[#323846] bg-white dark:bg-[#1e222b] hover:bg-slate-100 dark:hover:bg-[#252a35] text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer"
          >
            {t('cancel')}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(mode)}
            className="inline-flex items-center px-3.5 h-8 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-medium cursor-pointer"
          >
            {t('delete')}
          </button>
        </div>
      </div>
    </div>
  );
}
