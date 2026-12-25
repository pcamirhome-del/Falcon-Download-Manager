import {
  Clock,
  FileArchive,
  FileAudio,
  FileBox,
  FileText,
  Film,
  FolderDown,
  Layers,
  Magnet,
  Play,
  X,
} from 'lucide-react';
import type { TranslationKey } from '../data/i18n';
import type { CategoryFilter, DownloadQueue } from '../types/download';
import { formatSpeed, getQueueDisplayName } from '../utils/formatters';

interface SidebarProps {
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  selectedCategory: CategoryFilter;
  selectedQueueId: string | 'all';
  categoryCounts: Record<CategoryFilter, number>;
  queueCounts: Record<string, number>;
  queues: DownloadQueue[];
  totalSpeedBps: number;
  activeCount: number;
  queuedCount: number;
  completedCount: number;
  mobileOpen: boolean;
  onSelectCategory: (cat: CategoryFilter) => void;
  onSelectQueue: (queueId: string | 'all') => void;
  onOpenScheduler: (queueId?: string) => void;
  onCloseMobile: () => void;
}

const CATEGORIES: Array<{
  id: CategoryFilter;
  labelKey: TranslationKey;
  icon: typeof FolderDown;
  accent: string;
}> = [
  { id: 'all', labelKey: 'allDownloads', icon: FolderDown, accent: 'text-blue-600 dark:text-blue-400' },
  { id: 'video', labelKey: 'video', icon: Film, accent: 'text-rose-600 dark:text-rose-400' },
  { id: 'audio', labelKey: 'audio', icon: FileAudio, accent: 'text-violet-600 dark:text-violet-400' },
  { id: 'compressed', labelKey: 'compressed', icon: FileArchive, accent: 'text-amber-600 dark:text-amber-400' },
  { id: 'programs', labelKey: 'programs', icon: FileBox, accent: 'text-blue-600 dark:text-blue-400' },
  { id: 'documents', labelKey: 'documents', icon: FileText, accent: 'text-sky-600 dark:text-sky-400' },
  { id: 'torrents', labelKey: 'torrents', icon: Magnet, accent: 'text-emerald-600 dark:text-emerald-400' },
];

export function Sidebar({
  t,
  selectedCategory,
  selectedQueueId,
  categoryCounts,
  queueCounts,
  queues,
  totalSpeedBps,
  activeCount,
  queuedCount,
  completedCount,
  mobileOpen,
  onSelectCategory,
  onSelectQueue,
  onOpenScheduler,
  onCloseMobile,
}: SidebarProps) {
  const sidebarContent = (
    <div className="flex flex-col h-full w-60 bg-[#f6f7f9] dark:bg-[#161920] border-e border-slate-200 dark:border-[#262b36] select-none">
      {/* Mobile drawer close header */}
      <div className="flex lg:hidden items-center justify-between px-3 h-12 border-b border-slate-200 dark:border-[#262b36]">
        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {t('categories')}
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          className="inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-500 hover:bg-slate-200/70 dark:hover:bg-[#232833]"
          aria-label={t('btnClose')}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-5">
        {/* Categories */}
        <div>
          <div className="px-2.5 pb-1.5 text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
            {t('categories')}
          </div>
          <nav className="space-y-0.5" aria-label={t('categories')}>
            {CATEGORIES.map(({ id, labelKey, icon: Icon, accent }) => {
              const isActive = selectedCategory === id && selectedQueueId === 'all';
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onSelectCategory(id);
                    onSelectQueue('all');
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 h-8 rounded-md text-[13px] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    isActive
                      ? 'bg-blue-600/10 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/65 dark:hover:bg-[#222731] font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600 dark:text-blue-400' : accent}`}
                      strokeWidth={1.9}
                    />
                    <span className="truncate">{t(labelKey)}</span>
                  </span>
                  <span
                    className={`font-mono text-xs tabular-nums shrink-0 ${
                      isActive ? 'text-blue-700 dark:text-blue-300' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {categoryCounts[id] ?? 0}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Queues */}
        <div className="pt-3 border-t border-slate-200 dark:border-[#262b36]">
          <div className="flex items-center justify-between px-2.5 pb-1.5">
            <span className="text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
              {t('queues')}
            </span>
            <button
              type="button"
              onClick={() => onOpenScheduler()}
              className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
            >
              {t('scheduler')}
            </button>
          </div>
          <nav className="space-y-0.5" aria-label={t('queues')}>
            {queues.map((queue) => {
              const isActive = selectedQueueId === queue.id;
              const name = getQueueDisplayName(queue, t);
              return (
                <button
                  key={queue.id}
                  type="button"
                  onClick={() => {
                    onSelectCategory('all');
                    onSelectQueue(isActive ? 'all' : queue.id);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 h-8 rounded-md text-[13px] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    isActive
                      ? 'bg-blue-600/10 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/65 dark:hover:bg-[#222731] font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {queue.running ? (
                      <Play className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400 rtl:scale-x-[-1]" />
                    ) : queue.scheduleEnabled ? (
                      <Clock className="w-3.5 h-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
                    ) : (
                      <Layers className="w-3.5 h-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
                    )}
                    <span className="truncate">{name}</span>
                  </span>
                  <span
                    className={`font-mono text-xs tabular-nums shrink-0 ${
                      isActive ? 'text-blue-700 dark:text-blue-300' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {queueCounts[queue.id] ?? 0}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Bottom Transfer Summary */}
      <div className="shrink-0 p-3 border-t border-slate-200 dark:border-[#262b36] bg-[#eef0f4]/70 dark:bg-[#12151b]">
        <div className="text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400 mb-2">
          {t('transferSummary')}
        </div>
        <dl className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-600 dark:text-slate-400">{t('totalSpeed')}</dt>
            <dd className="font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-400">
              {totalSpeedBps > 0 ? formatSpeed(totalSpeedBps) : '0 KB/s'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-600 dark:text-slate-400">{t('activeTransfers')}</dt>
            <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
              {activeCount}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-600 dark:text-slate-400">{t('queuedItems')}</dt>
            <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
              {queuedCount}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-600 dark:text-slate-400">{t('completedCount')}</dt>
            <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
              {completedCount}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block shrink-0 h-full">{sidebarContent}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-slate-900/40 dark:bg-black/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full shadow-xl">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
