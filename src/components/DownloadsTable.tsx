import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  PauseCircle,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { MouseEvent } from 'react';
import type { TranslationKey } from '../data/i18n';
import type {
  DownloadItem,
  DownloadQueue,
  DownloadStatus,
  Locale,
  SortDirection,
  SortField,
  StatusFilter,
} from '../types/download';
import {
  formatBytes,
  formatDate,
  formatEta,
  formatSpeed,
  getEtaSeconds,
  getProgressPercent,
  getQueueDisplayName,
} from '../utils/formatters';
import { FileTypeIcon } from './FileTypeIcon';

interface DownloadsTableProps {
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  locale: Locale;
  items: DownloadItem[];
  queues: DownloadQueue[];
  selectedIds: Set<string>;
  searchQuery: string;
  statusFilter: StatusFilter;
  sortField: SortField;
  sortDirection: SortDirection;
  hasCompleted: boolean;
  onSearchChange: (q: string) => void;
  onStatusFilterChange: (status: StatusFilter) => void;
  onSort: (field: SortField) => void;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onRowClick: (item: DownloadItem, e: MouseEvent<HTMLTableRowElement>) => void;
  onRowDoubleClick: (item: DownloadItem) => void;
  onRowContextMenu: (item: DownloadItem, e: MouseEvent<HTMLTableRowElement>) => void;
  onRetryItem: (id: string) => void;
  onClearCompleted: () => void;
  onAddUrl: () => void;
}

const STATUS_TABS: Array<{ id: StatusFilter; labelKey: TranslationKey }> = [
  { id: 'all', labelKey: 'statusAll' },
  { id: 'downloading', labelKey: 'statusDownloading' },
  { id: 'paused', labelKey: 'statusPaused' },
  { id: 'queued', labelKey: 'statusQueued' },
  { id: 'completed', labelKey: 'statusCompleted' },
  { id: 'error', labelKey: 'statusError' },
];

function StatusLabel({
  status,
  t,
}: {
  status: DownloadStatus;
  t: (key: TranslationKey) => string;
}) {
  switch (status) {
    case 'downloading':
      return (
        <span className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-400 font-medium whitespace-nowrap">
          <ArrowDown className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
          <span>{t('statusDownloading')}</span>
        </span>
      );
    case 'completed':
      return (
        <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          <span>{t('statusCompleted')}</span>
        </span>
      );
    case 'paused':
      return (
        <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-medium whitespace-nowrap">
          <PauseCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          <span>{t('statusPaused')}</span>
        </span>
      );
    case 'queued':
      return (
        <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 font-medium whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          <span>{t('statusQueued')}</span>
        </span>
      );
    case 'error':
      return (
        <span className="inline-flex items-center gap-1.5 text-red-700 dark:text-red-400 font-medium whitespace-nowrap">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          <span>{t('statusError')}</span>
        </span>
      );
  }
}

function getBarColor(status: DownloadStatus): string {
  switch (status) {
    case 'downloading':
      return 'bg-blue-600 dark:bg-blue-500';
    case 'completed':
      return 'bg-emerald-600 dark:bg-emerald-500';
    case 'paused':
      return 'bg-amber-500 dark:bg-amber-400';
    case 'error':
      return 'bg-red-600 dark:bg-red-500';
    default:
      return 'bg-slate-400 dark:bg-slate-500';
  }
}

export function DownloadsTable({
  t,
  locale,
  items,
  queues,
  selectedIds,
  searchQuery,
  statusFilter,
  sortField,
  sortDirection,
  hasCompleted,
  onSearchChange,
  onStatusFilterChange,
  onSort,
  onToggleSelect,
  onToggleSelectAll,
  onRowClick,
  onRowDoubleClick,
  onRowContextMenu,
  onRetryItem,
  onClearCompleted,
  onAddUrl,
}: DownloadsTableProps) {
  const allVisibleSelected =
    items.length > 0 && items.every((item) => selectedIds.has(item.id));
  const someVisibleSelected =
    items.some((item) => selectedIds.has(item.id)) && !allVisibleSelected;

  const queueMap = new Map(queues.map((q) => [q.id, getQueueDisplayName(q, t)]));

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
    ) : (
      <ArrowDown className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
    );
  };

  return (
    <main className="flex-1 flex flex-col min-w-0 min-h-0 bg-white dark:bg-[#111318]">
      {/* Filter / Search Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 px-3 py-2 border-b border-slate-200 dark:border-[#262b36] bg-[#fafbfc] dark:bg-[#14171e]">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div
            className="flex items-center gap-0.5 p-0.5 rounded-md bg-slate-200/70 dark:bg-[#1e222b] overflow-x-auto max-w-full"
            role="tablist"
            aria-label={t('colStatus')}
          >
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onStatusFilterChange(tab.id)}
                  className={`px-2.5 h-7 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    active
                      ? 'bg-white dark:bg-[#2a303d] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {t(tab.labelKey)}
                </button>
              );
            })}
          </div>

          {selectedIds.size > 0 && (
            <span className="text-xs font-medium text-blue-700 dark:text-blue-400 whitespace-nowrap tabular-nums">
              {t('selectedCount', { count: selectedIds.size })}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search
              className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full h-8 ps-8 pe-7 text-xs rounded-md bg-white dark:bg-[#1a1e26] border border-slate-200 dark:border-[#2c3240] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label={t('clearSearch')}
                className="absolute end-1.5 top-1/2 -translate-y-1/2 w-5 h-5 inline-flex items-center justify-center rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {hasCompleted && (
            <button
              type="button"
              onClick={onClearCompleted}
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md border border-slate-200 dark:border-[#2c3240] bg-white dark:bg-[#1a1e26] text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#232833] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>{t('clearCompleted')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Dense Data Grid */}
      <div className="flex-1 overflow-auto min-h-0">
        {items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center px-6 py-16 text-center">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {t('emptyTitle')}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm">
              {t('emptySubtitle')}
            </p>
            <button
              type="button"
              onClick={onAddUrl}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 h-8 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('addUrl')}</span>
            </button>
          </div>
        ) : (
          <table className="w-full border-collapse text-start text-[13px] min-w-[940px]">
            <thead className="sticky top-0 z-10 bg-[#f3f5f8] dark:bg-[#181b22] border-b border-slate-200 dark:border-[#262b36] select-none">
              <tr className="h-8 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <th className="w-9 px-3 text-center">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = someVisibleSelected;
                    }}
                    onChange={onToggleSelectAll}
                    aria-label={t('allDownloads')}
                    className="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer align-middle"
                  />
                </th>
                <th className="px-2 text-start">
                  <button
                    type="button"
                    onClick={() => onSort('fileName')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    <span>{t('colFileName')}</span>
                    {renderSortIcon('fileName')}
                  </button>
                </th>
                <th className="w-24 px-2 text-end">
                  <button
                    type="button"
                    onClick={() => onSort('totalBytes')}
                    className="inline-flex items-center justify-end gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    <span>{t('colSize')}</span>
                    {renderSortIcon('totalBytes')}
                  </button>
                </th>
                <th className="w-44 px-3 text-start">
                  <button
                    type="button"
                    onClick={() => onSort('progress')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    <span>{t('colProgress')}</span>
                    {renderSortIcon('progress')}
                  </button>
                </th>
                <th className="w-28 px-2 text-end">
                  <button
                    type="button"
                    onClick={() => onSort('speedBps')}
                    className="inline-flex items-center justify-end gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    <span>{t('colSpeed')}</span>
                    {renderSortIcon('speedBps')}
                  </button>
                </th>
                <th className="w-20 px-2 text-end">
                  <button
                    type="button"
                    onClick={() => onSort('etaSeconds')}
                    className="inline-flex items-center justify-end gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    <span>{t('colTimeLeft')}</span>
                    {renderSortIcon('etaSeconds')}
                  </button>
                </th>
                <th className="w-32 px-2 text-start">
                  <button
                    type="button"
                    onClick={() => onSort('status')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    <span>{t('colStatus')}</span>
                    {renderSortIcon('status')}
                  </button>
                </th>
                <th className="w-28 px-2 text-start">
                  <button
                    type="button"
                    onClick={() => onSort('queueId')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    <span>{t('colQueue')}</span>
                    {renderSortIcon('queueId')}
                  </button>
                </th>
                <th className="w-36 px-3 text-end">
                  <button
                    type="button"
                    onClick={() => onSort('dateAdded')}
                    className="inline-flex items-center justify-end gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    <span>{t('colDateAdded')}</span>
                    {renderSortIcon('dateAdded')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1e222b]">
              {items.map((item) => {
                const selected = selectedIds.has(item.id);
                const pct = getProgressPercent(item);
                const eta = getEtaSeconds(item);
                const isDownloading = item.status === 'downloading';
                const qName = queueMap.get(item.queueId) || item.queueId;

                return (
                  <tr
                    key={item.id}
                    onClick={(e) => onRowClick(item, e)}
                    onDoubleClick={() => onRowDoubleClick(item)}
                    onContextMenu={(e) => onRowContextMenu(item, e)}
                    className={`h-[44px] transition-colors cursor-pointer ${
                      selected
                        ? 'bg-blue-50/90 dark:bg-blue-500/12'
                        : 'hover:bg-slate-50 dark:hover:bg-[#171a22]'
                    }`}
                  >
                    <td
                      className="px-3 text-center"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSelect(item.id);
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => {}}
                        aria-label={item.fileName}
                        className="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer align-middle"
                      />
                    </td>

                    <td className="px-2 max-w-[320px]">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileTypeIcon category={item.category} size="sm" />
                        <div className="min-w-0 leading-tight">
                          <div
                            className={`truncate text-[13px] font-medium ${
                              isDownloading
                                ? 'text-slate-950 dark:text-white'
                                : 'text-slate-800 dark:text-slate-200'
                            }`}
                            title={item.fileName}
                          >
                            {item.fileName}
                          </div>
                          {item.status === 'error' ? (
                            <div className="flex items-center gap-2 text-[11px] text-red-600 dark:text-red-400 truncate mt-0.5">
                              <span className="truncate">
                                {item.errorMessage || t('errSimulatedNetwork')}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onRetryItem(item.id);
                                }}
                                className="inline-flex items-center gap-1 font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0 cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>{t('btnRetry')}</span>
                              </button>
                            </div>
                          ) : item.videoMeta ? (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              <span className="font-mono bidi-ltr">
                                {item.videoMeta.quality === 'audio'
                                  ? t('audioOnlyLabel')
                                  : item.videoMeta.quality}
                              </span>
                              <span className="mx-1" aria-hidden="true">·</span>
                              <span>{item.videoMeta.channel}</span>
                              {item.videoMeta.subtitleMode !== 'none' && (
                                <>
                                  <span className="mx-1" aria-hidden="true">·</span>
                                  <span>
                                    {item.videoMeta.subtitleDelivery === 'separate'
                                      ? t('videoTagSep')
                                      : t('videoTagEmbed')}
                                  </span>
                                </>
                              )}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </td>

                    <td className="px-2 text-end font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      <span className="bidi-ltr">{formatBytes(item.totalBytes)}</span>
                    </td>

                    <td className="px-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 rounded-sm bg-slate-200 dark:bg-[#252a35] overflow-hidden">
                          <div
                            className={`h-full rounded-sm transition-[width] duration-300 ease-linear ${getBarColor(item.status)}`}
                            style={{ width: `${pct.toFixed(1)}%` }}
                          />
                        </div>
                        <span className="w-11 text-end font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 shrink-0 bidi-ltr">
                          {pct >= 100 ? '100%' : `${pct.toFixed(1)}%`}
                        </span>
                      </div>
                    </td>

                    <td className="px-2 text-end font-mono text-xs tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {isDownloading ? (
                        <span className="bidi-ltr">{formatSpeed(item.speedBps)}</span>
                      ) : (
                        t('na')
                      )}
                    </td>

                    <td className="px-2 text-end font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {isDownloading ? (
                        <span className="bidi-ltr">{formatEta(eta, locale)}</span>
                      ) : (
                        t('na')
                      )}
                    </td>

                    <td className="px-2 text-xs">
                      <StatusLabel status={item.status} t={t} />
                    </td>

                    <td className="px-2 text-xs text-slate-600 dark:text-slate-400 truncate max-w-[120px]">
                      {qName}
                    </td>

                    <td className="px-3 text-end font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      <span className="bidi-ltr">{formatDate(item.dateAdded, locale)}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
