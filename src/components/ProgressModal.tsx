import {
  FileCheck2,
  FolderOpen,
  Pause,
  Play,
  RotateCcw,
  Square,
  X,
} from 'lucide-react';
import { useEffect } from 'react';
import type { TranslationKey } from '../data/i18n';
import type { DownloadItem, DownloadQueue, Locale } from '../types/download';
import {
  extractHost,
  formatBytes,
  formatEta,
  formatSpeed,
  getEtaSeconds,
  getProgressPercent,
  getQueueDisplayName,
} from '../utils/formatters';
import { FileTypeIcon } from './FileTypeIcon';

interface ProgressModalProps {
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  locale: Locale;
  item: DownloadItem;
  queues: DownloadQueue[];
  speedLimitEnabled: boolean;
  speedLimitBps: number;
  onClose: () => void;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onCancel: (id: string) => void;
  onOpenFile: (item: DownloadItem) => void;
  onOpenFolder: (path: string) => void;
}

const SEGMENT_COLORS = [
  'bg-blue-600 dark:bg-blue-500',
  'bg-sky-600 dark:bg-sky-500',
  'bg-indigo-600 dark:bg-indigo-500',
  'bg-cyan-600 dark:bg-cyan-500',
];

function SpeedChart({
  history,
  peakLabel,
  limitEnabled,
  limitBps,
  limitLabel,
}: {
  history: number[];
  peakLabel: string;
  limitEnabled: boolean;
  limitBps: number;
  limitLabel: string;
}) {
  const width = 560;
  const height = 104;
  const padTop = 8;
  const padBottom = 6;
  const plotH = height - padTop - padBottom;

  const maxHistory = Math.max(...history, 0);
  const maxVal = Math.max(
    maxHistory * 1.18,
    limitEnabled ? limitBps * 1.15 : 0,
    1024 * 512,
  );

  const count = history.length;
  const coords = history.map((val, idx) => {
    const x = count <= 1 ? 0 : (idx / (count - 1)) * width;
    const y = padTop + plotH - Math.min(1, val / maxVal) * plotH;
    return { x, y };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${width} ${padTop + plotH} L 0 ${padTop + plotH} Z`;

  const limitY =
    limitEnabled && limitBps > 0
      ? padTop + plotH - Math.min(1, limitBps / maxVal) * plotH
      : null;

  const lastPt = coords[coords.length - 1];

  return (
    <div className="relative rounded-md border border-slate-200 dark:border-[#2a303d] bg-[#f8fafc] dark:bg-[#12151b] overflow-hidden">
      <div className="flex items-center justify-between px-2.5 pt-1.5 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
        <span>
          {peakLabel}: <span className="bidi-ltr">{formatSpeed(maxHistory)}</span>
        </span>
        {limitEnabled && (
          <span className="text-amber-700 dark:text-amber-400">
            {limitLabel}: <span className="bidi-ltr">{formatSpeed(limitBps)}</span>
          </span>
        )}
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-24 block rtl:scale-x-[-1]"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="falcon-speed-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75].map((ratio) => {
          const y = padTop + plotH * ratio;
          return (
            <line
              key={ratio}
              x1="0"
              y1={y}
              x2={width}
              y2={y}
              stroke="currentColor"
              className="text-slate-200 dark:text-[#232834]"
              strokeWidth="1"
            />
          );
        })}

        {limitY !== null && (
          <line
            x1="0"
            y1={limitY}
            x2={width}
            y2={limitY}
            stroke="#d97706"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
        )}

        <path d={areaPath} fill="url(#falcon-speed-fill)" />
        <path
          d={linePath}
          fill="none"
          stroke="#2563eb"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {lastPt && (
          <circle cx={lastPt.x} cy={lastPt.y} r="3" fill="#2563eb" />
        )}
      </svg>
    </div>
  );
}

export function ProgressModal({
  t,
  locale,
  item,
  queues,
  speedLimitEnabled,
  speedLimitBps,
  onClose,
  onPause,
  onResume,
  onCancel,
  onOpenFile,
  onOpenFolder,
}: ProgressModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const pct = getProgressPercent(item);
  const eta = getEtaSeconds(item);
  const isDownloading = item.status === 'downloading';
  const isCompleted = item.status === 'completed';
  const activeSegments = item.segments.filter((s) => s.state === 'receiving').length;
  const queueObj = queues.find((q) => q.id === item.queueId);
  const queueName = queueObj ? getQueueDisplayName(queueObj, t) : item.queueId;

  const statusText =
    item.status === 'downloading'
      ? t('statusReceiving')
      : item.status === 'paused'
        ? t('statusPausedDetail')
        : item.status === 'completed'
          ? t('statusCompletedDetail')
          : item.status === 'error'
            ? t('statusErrorDetail')
            : t('statusQueuedDetail');

  const statusColor =
    item.status === 'downloading'
      ? 'text-blue-700 dark:text-blue-400'
      : item.status === 'completed'
        ? 'text-emerald-700 dark:text-emerald-400'
        : item.status === 'paused'
          ? 'text-amber-700 dark:text-amber-400'
          : item.status === 'error'
            ? 'text-red-700 dark:text-red-400'
            : 'text-slate-600 dark:text-slate-400';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/45 dark:bg-black/65"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`${t('progressTitle')} — ${item.fileName}`}
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-lg bg-white dark:bg-[#181b22] border border-slate-300 dark:border-[#2e3545] shadow-2xl overflow-hidden">
        {/* Titlebar */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-3.5 h-10 bg-[#f3f5f8] dark:bg-[#13161c] border-b border-slate-200 dark:border-[#262b36] select-none">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-xs font-semibold tabular-nums text-blue-700 dark:text-blue-400 shrink-0 bidi-ltr">
              {pct >= 100 ? '100%' : `${pct.toFixed(1)}%`}
            </span>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">—</span>
            <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
              {item.fileName}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('btnClose')}
            className="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-[#252a35] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="flex items-start gap-3">
            <FileTypeIcon category={item.category} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {item.fileName}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate font-mono">
                <span className="bidi-ltr">{extractHost(item.url)}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="bidi-ltr">{item.savePath}</span>
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs border-y border-slate-200 dark:border-[#262b36] py-3">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">{t('labelStatus')}</dt>
              <dd className={`font-medium ${statusColor}`}>{statusText}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">{t('labelFileSize')}</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100 bidi-ltr">
                {formatBytes(item.totalBytes, 2)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">{t('labelDownloaded')}</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100 bidi-ltr">
                {formatBytes(item.downloadedBytes, 2)} ({pct.toFixed(1)}%)
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">{t('labelTransferRate')}</dt>
              <dd className="font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-400 bidi-ltr">
                {isDownloading ? formatSpeed(item.speedBps) : t('na')}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">{t('labelTimeLeft')}</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100 bidi-ltr">
                {isDownloading ? formatEta(eta, locale) : isCompleted ? t('done') : t('na')}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">{t('labelQueueName')}</dt>
              <dd className="text-slate-900 dark:text-slate-100 font-medium">{queueName}</dd>
            </div>
          </dl>

          {/* Main progress bar */}
          <div className="h-3.5 w-full rounded bg-slate-200 dark:bg-[#252a35] overflow-hidden border border-slate-300/70 dark:border-[#323846]">
            <div
              className={`h-full transition-[width] duration-300 ease-linear ${
                item.status === 'completed'
                  ? 'bg-emerald-600 dark:bg-emerald-500'
                  : item.status === 'paused'
                    ? 'bg-amber-500 dark:bg-amber-400'
                    : item.status === 'error'
                      ? 'bg-red-600 dark:bg-red-500'
                      : 'bg-blue-600 dark:bg-blue-500'
              }`}
              style={{ width: `${pct.toFixed(2)}%` }}
            />
          </div>

          {/* Live Speed Graph */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {t('speedHistoryTitle')}
              </span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 bidi-ltr">
                {isDownloading ? formatSpeed(item.speedBps) : '0 KB/s'}
              </span>
            </div>
            <SpeedChart
              history={item.speedHistory}
              peakLabel={t('peakLabel')}
              limitEnabled={speedLimitEnabled}
              limitBps={speedLimitBps}
              limitLabel={t('limitLabel')}
            />
          </div>

          {/* Combined Segment Bar + Per-connection table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {t('segmentsTitle')}
              </span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {t('activeCount', { active: activeSegments, total: item.segments.length })}
              </span>
            </div>

            <div className="flex w-full h-5 rounded-sm overflow-hidden border border-slate-300 dark:border-[#323846] bg-slate-100 dark:bg-[#12151b]">
              {item.segments.map((seg, idx) => {
                const len = Math.max(1, seg.endByte - seg.startByte);
                const segPct = Math.min(100, (seg.downloadedBytes / len) * 100);
                const barColor =
                  seg.state === 'done'
                    ? 'bg-emerald-600 dark:bg-emerald-500'
                    : seg.state === 'paused'
                      ? 'bg-amber-500 dark:bg-amber-400'
                      : seg.state === 'error'
                        ? 'bg-red-600 dark:bg-red-500'
                        : SEGMENT_COLORS[idx % SEGMENT_COLORS.length];

                return (
                  <div
                    key={seg.id}
                    className="relative flex-1 h-full border-e border-white/60 dark:border-[#181b22] last:border-e-0 overflow-hidden"
                    title={`#${seg.id}: ${segPct.toFixed(1)}%`}
                  >
                    <div
                      className={`h-full transition-[width] duration-300 ease-linear ${barColor}`}
                      style={{ width: `${segPct.toFixed(1)}%` }}
                    />
                  </div>
                );
              })}
            </div>

            <div className="max-h-48 overflow-y-auto rounded-md border border-slate-200 dark:border-[#262b36]">
              <table className="w-full text-xs border-collapse">
                <thead className="sticky top-0 bg-[#f3f5f8] dark:bg-[#13161c] border-b border-slate-200 dark:border-[#262b36] text-slate-600 dark:text-slate-400">
                  <tr className="h-7">
                    <th className="w-10 px-2 text-start font-semibold">{t('colConnId')}</th>
                    <th className="px-2 text-start font-semibold">{t('colProgress')}</th>
                    <th className="w-24 px-2 text-end font-semibold">{t('colConnDownloaded')}</th>
                    <th className="w-24 px-2 text-end font-semibold">{t('colConnSpeed')}</th>
                    <th className="w-28 px-2 text-start font-semibold">{t('colConnStatus')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1f242e]">
                  {item.segments.map((seg, idx) => {
                    const len = Math.max(1, seg.endByte - seg.startByte);
                    const segPct = Math.min(100, (seg.downloadedBytes / len) * 100);
                    const segStateText =
                      seg.state === 'done'
                        ? t('connDone')
                        : seg.state === 'receiving'
                          ? t('connReceiving')
                          : seg.state === 'paused'
                            ? t('connPaused')
                            : seg.state === 'error'
                              ? t('connError')
                              : seg.state === 'connecting'
                                ? t('connConnecting')
                                : t('connIdle');

                    const segBarColor =
                      seg.state === 'done'
                        ? 'bg-emerald-600 dark:bg-emerald-500'
                        : seg.state === 'paused'
                          ? 'bg-amber-500 dark:bg-amber-400'
                          : seg.state === 'error'
                            ? 'bg-red-600 dark:bg-red-500'
                            : SEGMENT_COLORS[idx % SEGMENT_COLORS.length];

                    return (
                      <tr key={seg.id} className="h-7">
                        <td className="px-2 font-mono tabular-nums text-slate-500 dark:text-slate-400 bidi-ltr">
                          {seg.id}
                        </td>
                        <td className="px-2">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 rounded-sm bg-slate-200 dark:bg-[#252a35] overflow-hidden">
                              <div
                                className={`h-full transition-[width] duration-300 ease-linear ${segBarColor}`}
                                style={{ width: `${segPct.toFixed(1)}%` }}
                              />
                            </div>
                            <span className="w-9 text-end font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400 bidi-ltr">
                              {segPct >= 100 ? '100%' : `${Math.floor(segPct)}%`}
                            </span>
                          </div>
                        </td>
                        <td className="px-2 text-end font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          <span className="bidi-ltr">{formatBytes(seg.downloadedBytes, 1)}</span>
                        </td>
                        <td className="px-2 text-end font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {seg.state === 'receiving' && seg.speedBps > 0 ? (
                            <span className="bidi-ltr">{formatSpeed(seg.speedBps)}</span>
                          ) : (
                            t('na')
                          )}
                        </td>
                        <td className="px-2 text-slate-600 dark:text-slate-400 truncate">
                          {segStateText}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#f3f5f8] dark:bg-[#13161c] border-t border-slate-200 dark:border-[#262b36]">
          <div className="flex flex-wrap items-center gap-2">
            {isCompleted ? (
              <>
                <button
                  type="button"
                  onClick={() => onOpenFile(item)}
                  className="inline-flex items-center gap-1.5 px-3 h-8 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  <span>{t('btnOpenFile')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenFolder(item.savePath)}
                  className="inline-flex items-center gap-1.5 px-3 h-8 rounded-md border border-slate-300 dark:border-[#323846] bg-white dark:bg-[#1e222b] hover:bg-slate-100 dark:hover:bg-[#252a35] text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>{t('btnOpenFolder')}</span>
                </button>
              </>
            ) : isDownloading ? (
              <button
                type="button"
                onClick={() => onPause(item.id)}
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5" />
                <span>{t('pause')}</span>
              </button>
            ) : item.status === 'error' ? (
              <button
                type="button"
                onClick={() => onResume(item.id)}
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('btnRetry')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onResume(item.id)}
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 rtl:scale-x-[-1]" />
                <span>{t('resume')}</span>
              </button>
            )}

            {!isCompleted && (
              <button
                type="button"
                onClick={() => onCancel(item.id)}
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-md border border-slate-300 dark:border-[#323846] bg-white dark:bg-[#1e222b] hover:bg-red-50 hover:text-red-700 hover:border-red-200 dark:hover:bg-red-500/12 dark:hover:text-red-300 dark:hover:border-red-500/30 text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer"
              >
                <Square className="w-3 h-3" />
                <span>{t('btnCancelTransfer')}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center px-3.5 h-8 rounded-md border border-slate-300 dark:border-[#323846] bg-white dark:bg-[#1e222b] hover:bg-slate-100 dark:hover:bg-[#252a35] text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer"
          >
            {t('btnClose')}
          </button>
        </div>
      </div>
    </div>
  );
}
