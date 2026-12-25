import {
  ArrowDown,
  ArrowUp,
  Clock,
  Layers,
  Play,
  Plus,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { TRANSLATIONS, type TranslationKey } from '../data/i18n';
import type {
  CompletionAction,
  DownloadItem,
  DownloadQueue,
  Locale,
} from '../types/download';
import {
  formatBytes,
  getProgressPercent,
  getQueueDisplayName,
} from '../utils/formatters';
import { FileTypeIcon } from './FileTypeIcon';
import { ToggleSwitch } from './ToggleSwitch';

interface SchedulerModalProps {
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  locale: Locale;
  queues: DownloadQueue[];
  downloads: DownloadItem[];
  initialQueueId?: string;
  onClose: () => void;
  onUpdateQueue: (queueId: string, patch: Partial<DownloadQueue>) => void;
  onCreateQueue: () => string;
  onDeleteQueue: (queueId: string) => void;
  onStartQueue: (queueId: string) => void;
  onStopQueue: (queueId: string) => void;
  onReorderQueueItem: (queueId: string, itemId: string, dir: 'up' | 'down') => void;
  onRemoveFromQueue: (itemId: string) => void;
}

export function SchedulerModal({
  t,
  locale,
  queues,
  downloads,
  initialQueueId,
  onClose,
  onUpdateQueue,
  onCreateQueue,
  onDeleteQueue,
  onStartQueue,
  onStopQueue,
  onReorderQueueItem,
  onRemoveFromQueue,
}: SchedulerModalProps) {
  const [selectedQueueId, setSelectedQueueId] = useState(
    initialQueueId && queues.some((q) => q.id === initialQueueId)
      ? initialQueueId
      : queues[0]?.id || 'main',
  );
  const [activeTab, setActiveTab] = useState<'schedule' | 'files'>('schedule');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const currentQueue = queues.find((q) => q.id === selectedQueueId) || queues[0];
  const queueItems = downloads.filter((d) => d.queueId === currentQueue?.id);
  const daysShort = TRANSLATIONS[locale].daysShort;

  const toggleDay = (dayIndex: number) => {
    if (!currentQueue) return;
    const exists = currentQueue.days.includes(dayIndex);
    const next = exists
      ? currentQueue.days.filter((d) => d !== dayIndex)
      : [...currentQueue.days, dayIndex].sort((a, b) => a - b);
    onUpdateQueue(currentQueue.id, { days: next });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/45 dark:bg-black/65"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t('schedulerTitle')}
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-lg bg-white dark:bg-[#181b22] border border-slate-300 dark:border-[#2e3545] shadow-2xl overflow-hidden">
        {/* Title bar */}
        <div className="shrink-0 flex items-center justify-between px-4 h-10 bg-[#f3f5f8] dark:bg-[#13161c] border-b border-slate-200 dark:border-[#262b36]">
          <h2 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
            {t('schedulerTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('btnClose')}
            className="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-[#252a35] hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Two-pane body */}
        <div className="flex-1 flex flex-col sm:flex-row min-h-0 overflow-hidden">
          {/* Queues list */}
          <div className="sm:w-56 shrink-0 flex flex-col bg-[#f6f7f9] dark:bg-[#14171e] border-b sm:border-b-0 sm:border-e border-slate-200 dark:border-[#262b36]">
            <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 dark:border-[#262b36]">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {t('queues')}
              </span>
              <button
                type="button"
                onClick={() => {
                  const newId = onCreateQueue();
                  setSelectedQueueId(newId);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>{t('newQueue')}</span>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5 max-h-40 sm:max-h-none">
              {queues.map((q) => {
                const active = currentQueue?.id === q.id;
                const count = downloads.filter((d) => d.queueId === q.id).length;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setSelectedQueueId(q.id)}
                    className={`w-full flex flex-col items-start px-2.5 py-2 rounded-md text-start transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-600/12 dark:bg-blue-500/18 text-blue-800 dark:text-blue-200'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/65 dark:hover:bg-[#1f242e]'
                    }`}
                  >
                    <div className="w-full flex items-center justify-between gap-2 text-xs font-semibold">
                      <span className="flex items-center gap-1.5 min-w-0">
                        {q.running ? (
                          <Play className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0 rtl:scale-x-[-1]" />
                        ) : q.scheduleEnabled ? (
                          <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                        ) : (
                          <Layers className="w-3 h-3 text-slate-400 shrink-0" />
                        )}
                        <span className="truncate">{getQueueDisplayName(q, t)}</span>
                      </span>
                      <span className="font-mono text-[11px] tabular-nums opacity-75">
                        {count}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 ps-[18px]">
                      {q.running
                        ? t('queueRunning')
                        : q.scheduleEnabled
                          ? t('queueScheduled', { start: q.startTime, stop: q.stopTime })
                          : t('queueStopped')}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right configuration pane */}
          {currentQueue && (
            <div className="flex-1 flex flex-col min-w-0 min-h-0">
              {/* Sub-header with queue title and tabs */}
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 pt-3 pb-2 border-b border-slate-200 dark:border-[#262b36]">
                <div className="flex items-center gap-1 p-0.5 rounded-md bg-slate-200/70 dark:bg-[#1e222b]">
                  <button
                    type="button"
                    onClick={() => setActiveTab('schedule')}
                    className={`px-3 h-7 rounded text-xs font-medium cursor-pointer transition-colors ${
                      activeTab === 'schedule'
                        ? 'bg-white dark:bg-[#2a303d] text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {t('tabSchedule')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('files')}
                    className={`px-3 h-7 rounded text-xs font-medium cursor-pointer transition-colors ${
                      activeTab === 'files'
                        ? 'bg-white dark:bg-[#2a303d] text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {t('tabFiles')} ({queueItems.length})
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {currentQueue.running ? (
                    <button
                      type="button"
                      onClick={() => onStopQueue(currentQueue.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium cursor-pointer"
                    >
                      <Square className="w-3 h-3" />
                      <span>{t('stopQueueNow')}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onStartQueue(currentQueue.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                    >
                      <Play className="w-3 h-3 rtl:scale-x-[-1]" />
                      <span>{t('startQueueNow')}</span>
                    </button>
                  )}

                  {queues.length > 1 && currentQueue.id !== 'main' && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteQueue(currentQueue.id);
                        setSelectedQueueId('main');
                      }}
                      title={t('deleteQueue')}
                      aria-label={t('deleteQueue')}
                      className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-slate-200 dark:border-[#323846] text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/12 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Tab Content */}
              <div className="flex-1 overflow-y-auto p-4 text-xs">
                {activeTab === 'schedule' ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-[#262b36]">
                      <div>
                        <div className="font-semibold text-slate-800 dark:text-slate-100">
                          {t('enableSchedule')}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {t('schedulerSubtitle')}
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={currentQueue.scheduleEnabled}
                        onChange={(v) =>
                          onUpdateQueue(currentQueue.id, { scheduleEnabled: v })
                        }
                        label={t('enableSchedule')}
                      />
                    </div>

                    <div
                      className={`space-y-4 transition-opacity ${
                        currentQueue.scheduleEnabled ? 'opacity-100' : 'opacity-50'
                      }`}
                    >
                      {/* Start / Stop times */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="block font-semibold text-slate-700 dark:text-slate-300">
                            {t('startAt')}
                          </label>
                          <input
                            type="time"
                            value={currentQueue.startTime}
                            disabled={!currentQueue.scheduleEnabled}
                            onChange={(e) =>
                              onUpdateQueue(currentQueue.id, { startTime: e.target.value })
                            }
                            className="w-full h-8 px-2.5 rounded-md font-mono text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 disabled:pointer-events-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block font-semibold text-slate-700 dark:text-slate-300">
                            {t('stopAt')}
                          </label>
                          <input
                            type="time"
                            value={currentQueue.stopTime}
                            disabled={!currentQueue.scheduleEnabled}
                            onChange={(e) =>
                              onUpdateQueue(currentQueue.id, { stopTime: e.target.value })
                            }
                            className="w-full h-8 px-2.5 rounded-md font-mono text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 disabled:pointer-events-none"
                          />
                        </div>
                      </div>

                      {/* Days selector */}
                      <div className="space-y-1.5">
                        <span className="block font-semibold text-slate-700 dark:text-slate-300">
                          {t('daysLabel')}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {daysShort.map((label, idx) => {
                            const active = currentQueue.days.includes(idx);
                            return (
                              <button
                                key={idx}
                                type="button"
                                disabled={!currentQueue.scheduleEnabled}
                                onClick={() => toggleDay(idx)}
                                className={`w-9 h-8 rounded-md text-xs font-medium border transition-colors cursor-pointer disabled:pointer-events-none ${
                                  active
                                    ? 'bg-blue-600 text-white border-blue-600 dark:bg-blue-500 dark:border-blue-500'
                                    : 'bg-white dark:bg-[#12151b] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-[#323846] hover:bg-slate-100 dark:hover:bg-[#232833]'
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Concurrency & on-completion action */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200 dark:border-[#262b36]">
                      <div className="space-y-1">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300">
                          {t('maxConcurrentQueue')}
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={8}
                          value={currentQueue.maxConcurrent}
                          onChange={(e) =>
                            onUpdateQueue(currentQueue.id, {
                              maxConcurrent: Math.max(1, Math.min(8, Number(e.target.value) || 1)),
                            })
                          }
                          className="w-28 h-8 px-2.5 rounded-md font-mono text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block font-semibold text-slate-700 dark:text-slate-300">
                          {t('onCompletion')}
                        </label>
                        <select
                          value={currentQueue.onComplete}
                          onChange={(e) =>
                            onUpdateQueue(currentQueue.id, {
                              onComplete: e.target.value as CompletionAction,
                            })
                          }
                          className="w-full h-8 px-2 rounded-md text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                        >
                          <option value="none">{t('actionNone')}</option>
                          <option value="notify">{t('actionNotify')}</option>
                          <option value="exit">{t('actionExit')}</option>
                          <option value="sleep">{t('actionSleep')}</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ) : queueItems.length === 0 ? (
                  <div className="py-12 text-center text-slate-500 dark:text-slate-400">
                    {t('queueNoFiles')}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-[#262b36] rounded-md border border-slate-200 dark:border-[#262b36]">
                    {queueItems.map((item, idx) => {
                      const pct = getProgressPercent(item);
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 px-3 py-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="font-mono text-[11px] tabular-nums text-slate-400 w-4 shrink-0">
                              {idx + 1}
                            </span>
                            <FileTypeIcon category={item.category} size="sm" />
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                                {item.fileName}
                              </div>
                              <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                {formatBytes(item.totalBytes)} · {pct.toFixed(0)}%
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => onReorderQueueItem(currentQueue.id, item.id, 'up')}
                              aria-label={t('moveUp')}
                              className="inline-flex items-center justify-center w-6 h-6 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-[#252a35] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === queueItems.length - 1}
                              onClick={() => onReorderQueueItem(currentQueue.id, item.id, 'down')}
                              aria-label={t('moveDown')}
                              className="inline-flex items-center justify-center w-6 h-6 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-[#252a35] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            {currentQueue.id !== 'main' && (
                              <button
                                type="button"
                                onClick={() => onRemoveFromQueue(item.id)}
                                aria-label={t('removeFromQueue')}
                                className="inline-flex items-center justify-center w-6 h-6 rounded text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/12 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-end gap-2 px-4 py-2.5 bg-[#f3f5f8] dark:bg-[#13161c] border-t border-slate-200 dark:border-[#262b36]">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center px-4 h-8 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
          >
            {t('saveAndClose')}
          </button>
        </div>
      </div>
    </div>
  );
}
