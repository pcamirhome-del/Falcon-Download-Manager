import {
  CheckSquare,
  Download,
  Link2,
  Search,
  Square,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { TranslationKey } from '../data/i18n';
import type { DownloadQueue, GrabbedLink } from '../types/download';
import { formatBytes, getQueueDisplayName } from '../utils/formatters';
import { FileTypeIcon } from './FileTypeIcon';

interface LinkGrabberModalProps {
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  links: GrabbedLink[];
  queues: DownloadQueue[];
  onClose: () => void;
  onSendSelected: (selected: GrabbedLink[], queueId: string) => void;
}

export function LinkGrabberModal({
  t,
  links,
  queues,
  onClose,
  onSendSelected,
}: LinkGrabberModalProps) {
  const [search, setSearch] = useState('');
  const [extFilter, setExtFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(links.slice(0, 3).map((l) => l.id)),
  );
  const [queueId, setQueueId] = useState(
    queues.find((q) => q.isMain)?.id || queues[0]?.id || 'main',
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const extensions = useMemo(() => {
    const set = new Set(links.map((l) => l.ext.toLowerCase()));
    return ['all', ...Array.from(set).sort()];
  }, [links]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return links.filter((link) => {
      if (extFilter !== 'all' && link.ext.toLowerCase() !== extFilter) return false;
      if (q) {
        const hay = `${link.fileName} ${link.url} ${link.sourcePage}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [links, search, extFilter]);

  const toggle = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectedLinks = filtered.filter((l) => selectedIds.has(l.id));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/45 dark:bg-black/65"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t('grabberTitle')}
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-lg bg-white dark:bg-[#181b22] border border-slate-300 dark:border-[#2e3545] shadow-2xl overflow-hidden">
        {/* Titlebar */}
        <div className="shrink-0 flex items-center justify-between px-4 h-10 bg-[#f3f5f8] dark:bg-[#13161c] border-b border-slate-200 dark:border-[#262b36]">
          <div className="flex items-center gap-2 min-w-0">
            <Link2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <h2 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
              {t('grabberTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('btnClose')}
            className="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-[#252a35] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Disclaimer + filters */}
        <div className="shrink-0 p-3.5 space-y-2.5 border-b border-slate-200 dark:border-[#262b36] bg-[#fafbfc] dark:bg-[#14171e] text-xs">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {t('browserSimDisclaimer')} — {t('grabberSubtitle')}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
              <div className="relative w-full sm:w-60">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('grabberSearch')}
                  className="w-full h-8 ps-8 pe-2.5 rounded-md bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>

              <select
                value={extFilter}
                onChange={(e) => setExtFilter(e.target.value)}
                className="h-8 px-2 rounded-md bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                {extensions.map((ext) => (
                  <option key={ext} value={ext}>
                    {ext === 'all' ? t('grabberAllExt') : `.${ext}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2.5 text-[11px]">
              <button
                type="button"
                onClick={() => setSelectedIds(new Set(filtered.map((l) => l.id)))}
                className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>{t('selectAll')}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:underline cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>{t('selectNone')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Links list */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-[#1f242e] text-xs">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-slate-500 dark:text-slate-400">
              {t('grabberEmpty')}
            </div>
          ) : (
            filtered.map((link) => {
              const checked = selectedIds.has(link.id);
              return (
                <label
                  key={link.id}
                  className={`flex items-center justify-between gap-3 px-4 py-2.5 cursor-pointer select-none transition-colors ${
                    checked
                      ? 'bg-blue-50/75 dark:bg-blue-500/10'
                      : 'hover:bg-slate-50 dark:hover:bg-[#1e222b]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(link.id)}
                      className="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer shrink-0"
                    />
                    <FileTypeIcon category={link.category} size="sm" />
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {link.fileName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono">
                        <span className="bidi-ltr">{link.sourcePage}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="bidi-ltr">.{link.ext}</span>
                      </div>
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300 shrink-0 bidi-ltr">
                    {formatBytes(link.sizeBytes)}
                  </span>
                </label>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#f3f5f8] dark:bg-[#13161c] border-t border-slate-200 dark:border-[#262b36]">
          <div className="flex items-center gap-2 text-xs">
            <label className="text-slate-600 dark:text-slate-400">{t('labelQueue')}:</label>
            <select
              value={queueId}
              onChange={(e) => setQueueId(e.target.value)}
              className="h-8 px-2 rounded-md bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
            >
              {queues.map((q) => (
                <option key={q.id} value={q.id}>
                  {getQueueDisplayName(q, t)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 h-8 rounded-md border border-slate-300 dark:border-[#323846] bg-white dark:bg-[#1e222b] text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              disabled={selectedLinks.length === 0}
              onClick={() => onSendSelected(selectedLinks, queueId)}
              className="inline-flex items-center gap-1.5 px-3.5 h-8 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-xs font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('grabberSendSelected', { count: selectedLinks.length })}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
