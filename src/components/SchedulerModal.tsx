import {
  CheckCircle2,
  Clock,
  Layers,
  Moon,
  Pause,
  Pencil,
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
import {
  formatNextRun,
  getNextRunDate,
  getQueueLiveState,
  isOvernightWindow,
} from '../utils/scheduler';
import { FileTypeIcon } from './FileTypeIcon';
import { ToggleSwitch } from './ToggleSwitch';

interface SchedulerModalProps {
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  locale: Locale;
  queues: DownloadQueue[];
  downloads: DownloadItem[];
  nowMs: number;
  onClose: () => void;
  onSaveQueue: (queue: DownloadQueue, isNew: boolean) => void;
  onDeleteQueue: (queueId: string) => void;
  onStartQueue: (queueId: string) => void;
  onStopQueue: (queueId: string) => void;
  onToggleQueueEnabled: (queueId: string, enabled: boolean) => void;
  onMoveItemToMain: (itemId: string) => void;
}

export function SchedulerModal({
  t,
  locale,
  queues,
  downloads,
  nowMs,
  onClose,
  onSaveQueue,
  onDeleteQueue,
  onStartQueue,
  onStopQueue,
  onToggleQueueEnabled,
  onMoveItemToMain,
}: SchedulerModalProps) {
  const [editing, setEditing] = useState<{ queue: DownloadQueue; isNew: boolean } | null>(
    null,
  );
  const [viewingFilesQueueId, setViewingFilesQueueId] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editing) setEditing(null);
        else if (viewingFilesQueueId) setViewingFilesQueueId(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editing, viewingFilesQueueId, onClose]);

  const now = new Date(nowMs);
  const daysShort = TRANSLATIONS[locale].daysShort;

  const openNewQueue = () => {
    const newQueue: DownloadQueue = {
      id: `q-${Date.now()}`,
      customName: locale === 'ar' ? `قائمة جديدة ${queues.length + 1}` : `Queue ${queues.length + 1}`,
      enabled: true,
      startTime: '23:00',
      stopTime: '06:00',
      days: [0, 1, 2, 3, 4, 5, 6],
      onComplete: 'none',
    };
    setEditing({ queue: newQueue, isNew: true });
    setViewingFilesQueueId(null);
  };

  const toggleEditDay = (dayIdx: number) => {
    if (!editing) return;
    const exists = editing.queue.days.includes(dayIdx);
    const nextDays = exists
      ? editing.queue.days.filter((d) => d !== dayIdx)
      : [...editing.queue.days, dayIdx].sort((a, b) => a - b);
    setEditing({ ...editing, queue: { ...editing.queue, days: nextDays } });
  };

  const finishLabel = (action: CompletionAction): string => {
    if (action === 'exit') return t('actionExit');
    if (action === 'shutdown') return t('actionShutdown');
    return t('actionNone');
  };

  const viewingQueue = viewingFilesQueueId
    ? queues.find((q) => q.id === viewingFilesQueueId) || null
    : null;
  const viewingItems = viewingQueue
    ? downloads.filter((d) => d.queueId === viewingQueue.id)
    : [];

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
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-lg bg-white dark:bg-[#181b22] border border-slate-300 dark:border-[#2e3545] shadow-2xl overflow-hidden">
        {/* Title bar */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 h-10 bg-[#f3f5f8] dark:bg-[#13161c] border-b border-slate-200 dark:border-[#262b36]">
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

        {/* Sub-header */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-[#262b36] bg-[#fafbfc] dark:bg-[#14171e] text-xs">
          <p className="text-slate-600 dark:text-slate-400">{t('schedulerSubtitle')}</p>
          <button
            type="button"
            onClick={openNewQueue}
            className="inline-flex items-center gap-1.5 px-3 h-8 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('newQueue')}</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {/* Edit / New Queue Form */}
          {editing && (
            <div className="rounded-md border border-blue-200 dark:border-blue-500/35 bg-blue-50/40 dark:bg-blue-500/8 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {editing.isNew ? t('newQueue') : t('editQueue')}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                  aria-label={t('cancel')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-200">
                    {t('queueNameLabel')}
                  </label>
                  <input
                    type="text"
                    value={
                      editing.queue.customName ??
                      getQueueDisplayName(editing.queue, t)
                    }
                    disabled={editing.queue.isMain}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        queue: {
                          ...editing.queue,
                          nameKey: undefined,
                          customName: e.target.value,
                        },
                      })
                    }
                    placeholder={t('queueNamePlaceholder')}
                    className="w-full h-8 px-2.5 rounded-md bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 disabled:opacity-55 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-200">
                    {t('onCompletion')}
                  </label>
                  <select
                    value={editing.queue.onComplete}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        queue: {
                          ...editing.queue,
                          onComplete: e.target.value as CompletionAction,
                        },
                      })
                    }
                    className="w-full h-8 px-2 rounded-md bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  >
                    <option value="none">{t('actionNone')}</option>
                    <option value="exit">{t('actionExit')}</option>
                    <option value="shutdown">{t('actionShutdown')}</option>
                  </select>
                </div>
              </div>

              {!editing.queue.isMain && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700 dark:text-slate-200">
                        {t('startAt')}
                      </label>
                      <input
                        type="time"
                        dir="ltr"
                        value={editing.queue.startTime}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            queue: { ...editing.queue, startTime: e.target.value },
                          })
                        }
                        className="w-full h-8 px-2 rounded-md font-mono bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700 dark:text-slate-200">
                        {t('stopAt')}
                      </label>
                      <input
                        type="time"
                        dir="ltr"
                        value={editing.queue.stopTime}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            queue: { ...editing.queue, stopTime: e.target.value },
                          })
                        }
                        className="w-full h-8 px-2 rounded-md font-mono bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="col-span-2 flex items-center gap-2 h-8 text-[11px] text-slate-600 dark:text-slate-300">
                      {isOvernightWindow(
                        editing.queue.startTime,
                        editing.queue.stopTime,
                      ) && (
                        <>
                          <Moon className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                          <span>{t('overnightTag')}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="block font-semibold text-slate-700 dark:text-slate-200">
                      {t('daysLabel')}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {daysShort.map((label, idx) => {
                        const active = editing.queue.days.includes(idx);
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => toggleEditDay(idx)}
                            className={`w-9 h-7 rounded-md text-xs font-medium border cursor-pointer transition-colors ${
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
                </>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-blue-200/70 dark:border-blue-500/20">
                <div className="flex items-center gap-2">
                  <ToggleSwitch
                    checked={editing.queue.enabled}
                    onChange={(v) =>
                      setEditing({
                        ...editing,
                        queue: { ...editing.queue, enabled: v },
                      })
                    }
                    label={t('queueEnabled')}
                  />
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {editing.queue.enabled ? t('queueEnabled') : t('queueDisabled')}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="px-3 h-7 rounded-md border border-slate-300 dark:border-[#323846] bg-white dark:bg-[#1e222b] text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const qName = (editing.queue.customName ?? '').trim();
                      onSaveQueue(
                        {
                          ...editing.queue,
                          customName: editing.queue.nameKey
                            ? undefined
                            : qName || t('newQueue'),
                        },
                        editing.isNew,
                      );
                      setEditing(null);
                    }}
                    className="px-3.5 h-7 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-medium cursor-pointer"
                  >
                    {t('saveQueue')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Queue Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {queues.map((q) => {
              const liveState = getQueueLiveState(q, now);
              const nextRun = getNextRunDate(q, now);
              const nextRunText = q.isMain
                ? t('alwaysActive')
                : formatNextRun(nextRun, now, locale, {
                    today: t('todayLabel'),
                    tomorrow: t('tomorrowLabel'),
                  });
              const qItems = downloads.filter((d) => d.queueId === q.id);
              const qActive = qItems.filter((d) => d.status === 'downloading').length;
              const overnight = !q.isMain && isOvernightWindow(q.startTime, q.stopTime);

              return (
                <div
                  key={q.id}
                  className="flex flex-col rounded-md border border-slate-200 dark:border-[#2a303d] bg-[#fafbfc] dark:bg-[#14171e] p-3.5 space-y-3"
                >
                  {/* Card header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {q.isMain ? (
                          <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                        ) : overnight ? (
                          <Moon className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        ) : (
                          <Clock className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                        )}
                        <h3 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {getQueueDisplayName(q, t)}
                        </h3>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                        {liveState === 'active' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{t('queueStateActive')}</span>
                          </span>
                        ) : liveState === 'waiting' ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                            <Clock className="w-3 h-3" />
                            <span>{t('queueStateWaiting')}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 font-medium">
                            <Pause className="w-3 h-3" />
                            <span>{t('queueStateDisabled')}</span>
                          </span>
                        )}
                        <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {qItems.length} {t('filesInQueue')}
                        </span>
                      </div>
                    </div>

                    <ToggleSwitch
                      checked={q.enabled}
                      onChange={(v) => onToggleQueueEnabled(q.id, v)}
                      label={getQueueDisplayName(q, t)}
                    />
                  </div>

                  {/* Schedule details */}
                  <dl className="space-y-1 text-[11px] border-t border-slate-200 dark:border-[#242934] pt-2.5">
                    {!q.isMain && (
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">
                          {t('startAt')} / {t('stopAt')}
                        </dt>
                        <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <span className="bidi-ltr">
                            {q.startTime}–{q.stopTime}
                          </span>
                          {overnight && (
                            <span className="text-[10px] text-indigo-600 dark:text-indigo-400">
                              (+1d)
                            </span>
                          )}
                        </dd>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">
                        {t('nextRunLabel')}
                      </dt>
                      <dd className="font-medium text-slate-800 dark:text-slate-200 font-mono tabular-nums">
                        {nextRunText}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">
                        {t('onCompletion')}
                      </dt>
                      <dd className="text-slate-700 dark:text-slate-300">
                        {finishLabel(q.onComplete)}
                      </dd>
                    </div>
                  </dl>

                  {/* Weekday indicator */}
                  {!q.isMain && (
                    <div className="flex items-center gap-1">
                      {daysShort.map((label, idx) => {
                        const on = q.days.includes(idx);
                        return (
                          <span
                            key={idx}
                            className={`flex-1 text-center py-0.5 rounded text-[10px] font-medium ${
                              on
                                ? 'bg-blue-600/12 dark:bg-blue-500/18 text-blue-700 dark:text-blue-300'
                                : 'text-slate-400 dark:text-slate-600'
                            }`}
                          >
                            {label}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Card Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-slate-200 dark:border-[#242934]">
                    <div className="flex items-center gap-1.5">
                      {qActive > 0 ? (
                        <button
                          type="button"
                          onClick={() => onStopQueue(q.id)}
                          className="inline-flex items-center gap-1 px-2 h-7 rounded bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-medium cursor-pointer"
                        >
                          <Square className="w-2.5 h-2.5" />
                          <span>{t('stopQueueNow')}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onStartQueue(q.id)}
                          className="inline-flex items-center gap-1 px-2 h-7 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-medium cursor-pointer"
                        >
                          <Play className="w-2.5 h-2.5 rtl:scale-x-[-1]" />
                          <span>{t('startQueueNow')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setViewingFilesQueueId(
                            viewingFilesQueueId === q.id ? null : q.id,
                          )
                        }
                        className="px-2 h-7 rounded border border-slate-300 dark:border-[#323846] bg-white dark:bg-[#1e222b] text-slate-700 dark:text-slate-200 text-[11px] font-medium hover:bg-slate-100 dark:hover:bg-[#252a35] cursor-pointer"
                      >
                        {t('viewQueueFiles')}
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditing({ queue: { ...q, days: [...q.days] }, isNew: false })}
                        aria-label={t('editQueue')}
                        title={t('editQueue')}
                        className="inline-flex items-center justify-center w-7 h-7 rounded border border-slate-200 dark:border-[#323846] bg-white dark:bg-[#1e222b] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#252a35] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {!q.isMain && (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteQueue(q.id);
                            if (viewingFilesQueueId === q.id) setViewingFilesQueueId(null);
                          }}
                          aria-label={t('deleteQueue')}
                          title={t('deleteQueue')}
                          className="inline-flex items-center justify-center w-7 h-7 rounded border border-slate-200 dark:border-[#323846] bg-white dark:bg-[#1e222b] text-slate-600 dark:text-slate-300 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/12 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Expandable queue files viewer */}
          {viewingQueue && (
            <div className="rounded-md border border-slate-200 dark:border-[#2a303d] overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 bg-[#f3f5f8] dark:bg-[#13161c] border-b border-slate-200 dark:border-[#262b36]">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  {getQueueDisplayName(viewingQueue, t)} — {t('filesInQueue')} ({viewingItems.length})
                </span>
                <button
                  type="button"
                  onClick={() => setViewingFilesQueueId(null)}
                  className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {viewingItems.length === 0 ? (
                <div className="px-3 py-6 text-center text-slate-500 dark:text-slate-400">
                  {t('queueNoFiles')}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-[#1f242e] max-h-44 overflow-y-auto">
                  {viewingItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-3 py-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileTypeIcon category={item.category} size="sm" />
                        <span className="truncate text-slate-800 dark:text-slate-200">
                          {item.fileName}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400 bidi-ltr">
                          {formatBytes(item.totalBytes)} · {getProgressPercent(item).toFixed(0)}%
                        </span>
                        {!viewingQueue.isMain && (
                          <button
                            type="button"
                            onClick={() => onMoveItemToMain(item.id)}
                            className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            {t('moveToMain')}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {t('mainQueueNote')}
          </p>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-end px-4 py-2.5 bg-[#f3f5f8] dark:bg-[#13161c] border-t border-slate-200 dark:border-[#262b36]">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center px-4 h-8 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
          >
            {t('btnClose')}
          </button>
        </div>
      </div>
    </div>
  );
}
