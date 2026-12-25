import {
  Activity,
  Copy,
  FileCheck2,
  FolderOpen,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { TranslationKey } from '../data/i18n';
import type { DownloadItem, DownloadQueue } from '../types/download';
import { getQueueDisplayName } from '../utils/formatters';

interface ContextMenuProps {
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  item: DownloadItem;
  x: number;
  y: number;
  queues: DownloadQueue[];
  onClose: () => void;
  onOpenProgress: (item: DownloadItem) => void;
  onResume: (id: string) => void;
  onPause: (id: string) => void;
  onOpenFile: (item: DownloadItem) => void;
  onMoveToQueue: (id: string, queueId: string) => void;
  onCopyUrl: (url: string) => void;
  onOpenFolder: (path: string) => void;
  onDelete: (id: string) => void;
}

export function ContextMenu({
  t,
  item,
  x,
  y,
  queues,
  onClose,
  onOpenProgress,
  onResume,
  onPause,
  onOpenFile,
  onMoveToQueue,
  onCopyUrl,
  onOpenFolder,
  onDelete,
}: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [onClose]);

  const clampedX = Math.min(x, window.innerWidth - 230);
  const clampedY = Math.min(y, window.innerHeight - 330);

  return (
    <div
      ref={menuRef}
      style={{ top: Math.max(8, clampedY), left: Math.max(8, clampedX) }}
      className="fixed z-50 w-56 py-1 rounded-md bg-white dark:bg-[#1e222b] border border-slate-200 dark:border-[#2e3545] shadow-lg text-[13px] select-none"
      role="menu"
    >
      <button
        type="button"
        onClick={() => {
          onOpenProgress(item);
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-3 h-8 text-start text-slate-800 dark:text-slate-100 hover:bg-blue-50 dark:hover:bg-blue-500/15 cursor-pointer"
        role="menuitem"
      >
        <Activity className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
        <span className="truncate">{t('ctxOpenProgress')}</span>
      </button>

      {item.status === 'downloading' ? (
        <button
          type="button"
          onClick={() => {
            onPause(item.id);
            onClose();
          }}
          className="w-full flex items-center gap-2.5 px-3 h-8 text-start text-slate-800 dark:text-slate-100 hover:bg-blue-50 dark:hover:bg-blue-500/15 cursor-pointer"
          role="menuitem"
        >
          <Pause className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="truncate">{t('ctxPause')}</span>
        </button>
      ) : item.status === 'error' ? (
        <button
          type="button"
          onClick={() => {
            onResume(item.id);
            onClose();
          }}
          className="w-full flex items-center gap-2.5 px-3 h-8 text-start text-slate-800 dark:text-slate-100 hover:bg-blue-50 dark:hover:bg-blue-500/15 cursor-pointer"
          role="menuitem"
        >
          <RotateCcw className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="truncate">{t('ctxRetry')}</span>
        </button>
      ) : item.status !== 'completed' ? (
        <button
          type="button"
          onClick={() => {
            onResume(item.id);
            onClose();
          }}
          className="w-full flex items-center gap-2.5 px-3 h-8 text-start text-slate-800 dark:text-slate-100 hover:bg-blue-50 dark:hover:bg-blue-500/15 cursor-pointer"
          role="menuitem"
        >
          <Play className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 rtl:scale-x-[-1]" />
          <span className="truncate">{t('ctxResume')}</span>
        </button>
      ) : null}

      <div className="my-1 border-t border-slate-200 dark:border-[#2c3240]" />

      <div className="px-3 py-1 text-[11px] font-medium text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
        <Layers className="w-3 h-3 shrink-0" />
        <span>{t('ctxMoveToQueue')}</span>
      </div>
      {queues.map((q) => (
        <button
          key={q.id}
          type="button"
          onClick={() => {
            onMoveToQueue(item.id, q.id);
            onClose();
          }}
          className={`w-full flex items-center justify-between px-6 h-7 text-xs text-start hover:bg-blue-50 dark:hover:bg-blue-500/15 cursor-pointer ${
            item.queueId === q.id
              ? 'text-blue-700 dark:text-blue-400 font-semibold'
              : 'text-slate-700 dark:text-slate-300'
          }`}
          role="menuitem"
        >
          <span className="truncate">{getQueueDisplayName(q, t)}</span>
          {item.queueId === q.id && <span aria-hidden="true">•</span>}
        </button>
      ))}

      <div className="my-1 border-t border-slate-200 dark:border-[#2c3240]" />

      <button
        type="button"
        onClick={() => {
          onOpenFile(item);
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-3 h-8 text-start text-slate-800 dark:text-slate-100 hover:bg-blue-50 dark:hover:bg-blue-500/15 cursor-pointer"
        role="menuitem"
      >
        <FileCheck2 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
        <span className="truncate">{t('ctxOpenFile')}</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onOpenFolder(item.savePath);
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-3 h-8 text-start text-slate-800 dark:text-slate-100 hover:bg-blue-50 dark:hover:bg-blue-500/15 cursor-pointer"
        role="menuitem"
      >
        <FolderOpen className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
        <span className="truncate">{t('ctxOpenFolder')}</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onCopyUrl(item.url);
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-3 h-8 text-start text-slate-800 dark:text-slate-100 hover:bg-blue-50 dark:hover:bg-blue-500/15 cursor-pointer"
        role="menuitem"
      >
        <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
        <span className="truncate">{t('ctxCopyUrl')}</span>
      </button>

      <div className="my-1 border-t border-slate-200 dark:border-[#2c3240]" />

      <button
        type="button"
        onClick={() => {
          onDelete(item.id);
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-3 h-8 text-start text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15 cursor-pointer"
        role="menuitem"
      >
        <Trash2 className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">{t('ctxDelete')}</span>
      </button>
    </div>
  );
}
