import { HardDrive } from 'lucide-react';
import type { TranslationKey } from '../data/i18n';
import { formatBytes, formatSpeed } from '../utils/formatters';

interface StatusBarProps {
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  totalSpeedBps: number;
  activeCount: number;
  queuedCount: number;
  shownCount: number;
  totalCount: number;
  freeBytesMock: number;
  totalDiskBytesMock: number;
}

export function StatusBar({
  t,
  totalSpeedBps,
  activeCount,
  queuedCount,
  shownCount,
  totalCount,
  freeBytesMock,
  totalDiskBytesMock,
}: StatusBarProps) {
  const usedPct = Math.min(
    99,
    Math.max(1, ((totalDiskBytesMock - freeBytesMock) / totalDiskBytesMock) * 100),
  );

  return (
    <footer className="shrink-0 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 min-h-[28px] py-1 border-t border-slate-200 dark:border-[#262b36] bg-[#f3f5f8] dark:bg-[#13161c] text-[11px] text-slate-600 dark:text-slate-400 select-none">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span>{t('statusTotalSpeed')}:</span>
          <strong className="font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-400 bidi-ltr">
            {totalSpeedBps > 0 ? formatSpeed(totalSpeedBps) : '0 KB/s'}
          </strong>
        </span>

        <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">|</span>

        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span>{t('statusActive')}:</span>
          <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-200 bidi-ltr">
            {activeCount}
          </strong>
        </span>

        <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">|</span>

        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span>{t('statusQueuedBar')}:</span>
          <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-200 bidi-ltr">
            {queuedCount}
          </strong>
        </span>

        <span className="hidden sm:inline text-slate-300 dark:text-slate-600" aria-hidden="true">|</span>

        <span className="hidden sm:inline font-mono tabular-nums text-slate-500 dark:text-slate-400 bidi-ltr">
          {t('showingCount', { shown: shownCount, total: totalCount })}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <span className="hidden xl:inline text-slate-500 dark:text-slate-400">
          {t('statusSimulatedNote')}
        </span>

        <div className="inline-flex items-center gap-2 whitespace-nowrap">
          <HardDrive className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
          <span className="hidden md:inline">{t('statusFreeSpace')}:</span>
          <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200 bidi-ltr">
            {formatBytes(freeBytesMock, 1)}
          </span>
          <span className="hidden sm:inline-block w-14 h-1.5 rounded-sm bg-slate-300/80 dark:bg-[#2a303d] overflow-hidden">
            <span
              className="block h-full bg-blue-600 dark:bg-blue-500"
              style={{ width: `${usedPct.toFixed(0)}%` }}
            />
          </span>
        </div>
      </div>
    </footer>
  );
}
