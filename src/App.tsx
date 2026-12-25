import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { AddUrlModal } from './components/AddUrlModal';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { ContextMenu } from './components/ContextMenu';
import { DownloadsTable } from './components/DownloadsTable';
import { OptionsModal } from './components/OptionsModal';
import { ProgressModal } from './components/ProgressModal';
import { SchedulerModal } from './components/SchedulerModal';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { Toolbar } from './components/Toolbar';
import { getTranslator } from './data/i18n';
import {
  INITIAL_DOWNLOADS,
  INITIAL_OPTIONS,
  INITIAL_QUEUES,
} from './data/mockDownloads';
import type {
  AppOptions,
  CategoryFilter,
  DownloadCategory,
  DownloadItem,
  DownloadQueue,
  Locale,
  SortDirection,
  SortField,
  StatusFilter,
  Theme,
  ToastMessage,
} from './types/download';
import {
  createSegments,
  formatSpeed,
  getEtaSeconds,
  getProgressPercent,
  getQueueDisplayName,
} from './utils/formatters';

const STATUS_SORT_ORDER: Record<DownloadItem['status'], number> = {
  downloading: 0,
  error: 1,
  paused: 2,
  queued: 3,
  completed: 4,
};

const TICK_MS = 650;
const TICK_SECONDS = TICK_MS / 1000;

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => readStored<Theme>('sg-theme', 'light'));
  const [locale, setLocale] = useState<Locale>(() => readStored<Locale>('sg-locale', 'en'));
  const [options, setOptions] = useState<AppOptions>(() =>
    readStored<AppOptions>('sg-options', INITIAL_OPTIONS),
  );

  const [downloads, setDownloads] = useState<DownloadItem[]>(INITIAL_DOWNLOADS);
  const [queues, setQueues] = useState<DownloadQueue[]>(INITIAL_QUEUES);

  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [selectedQueueId, setSelectedQueueId] = useState<string | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('dateAdded');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set(['dl-1']));
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Dialog states
  const [progressItemId, setProgressItemId] = useState<string | null>(null);
  const [addUrlOpen, setAddUrlOpen] = useState(false);
  const [schedulerState, setSchedulerState] = useState<{ open: boolean; queueId?: string }>({
    open: false,
  });
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [deleteTargetIds, setDeleteTargetIds] = useState<string[] | null>(null);

  const [contextMenu, setContextMenu] = useState<{
    itemId: string;
    x: number;
    y: number;
  } | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const t = useMemo(() => getTranslator(locale), [locale]);
  const tRef = useRef(t);
  tRef.current = t;

  const pushToast = useCallback((text: string, kind: ToastMessage['kind'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Apply dark mode class and persist
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('sg-theme', JSON.stringify(theme));
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Apply RTL/LTR direction and language and persist
  useEffect(() => {
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = locale;
    document.title =
      locale === 'ar' ? 'سويفت جيت — مدير التنزيلات' : 'SwiftGet Download Manager';
    try {
      localStorage.setItem('sg-locale', JSON.stringify(locale));
    } catch {
      // ignore storage errors
    }
  }, [locale]);

  useEffect(() => {
    try {
      localStorage.setItem('sg-options', JSON.stringify(options));
    } catch {
      // ignore storage errors
    }
  }, [options]);

  // Live download simulation loop
  useEffect(() => {
    const timer = window.setInterval(() => {
      const finishedNames: string[] = [];

      setDownloads((prev) => {
        const activeCount = prev.filter((d) => d.status === 'downloading').length;
        if (activeCount === 0) return prev;

        const opts = optionsRef.current;
        const limitBps = opts.speedLimitEnabled ? opts.speedLimitKbps * 1024 : Infinity;
        const rawTotalBase = prev
          .filter((d) => d.status === 'downloading')
          .reduce((sum, d) => sum + d.baseSpeedBps, 0);
        const globalScale =
          rawTotalBase > 0 && rawTotalBase > limitBps ? limitBps / rawTotalBase : 1;

        return prev.map((item) => {
          if (item.status !== 'downloading') return item;

          // Subtle natural throughput variation
          const wave = 0.86 + Math.random() * 0.28;
          const targetBps = Math.max(
            32 * 1024,
            Math.round(item.baseSpeedBps * globalScale * wave),
          );

          const activeSegs = item.segments.filter(
            (s) => s.downloadedBytes < s.endByte,
          );
          if (activeSegs.length === 0) {
            finishedNames.push(item.fileName);
            return {
              ...item,
              status: 'completed',
              downloadedBytes: item.totalBytes,
              speedBps: 0,
              speedHistory: [...item.speedHistory.slice(1), 0],
              segments: item.segments.map((s) => ({
                ...s,
                downloadedBytes: s.endByte,
                speedBps: 0,
                state: 'done',
              })),
            };
          }

          const basePerSeg = targetBps / activeSegs.length;
          let actualStepBytes = 0;

          const nextSegments = item.segments.map((seg) => {
            const remaining = seg.endByte - seg.downloadedBytes;
            if (remaining <= 0) {
              return { ...seg, speedBps: 0, state: 'done' as const };
            }
            const segJitter = 0.65 + Math.random() * 0.72;
            const segBps = Math.round(basePerSeg * segJitter);
            const delta = Math.min(remaining, Math.round(segBps * TICK_SECONDS));
            actualStepBytes += delta;
            const nextDownloaded = seg.downloadedBytes + delta;
            const done = nextDownloaded >= seg.endByte;
            return {
              ...seg,
              downloadedBytes: nextDownloaded,
              speedBps: done ? 0 : segBps,
              state: done ? ('done' as const) : ('receiving' as const),
            };
          });

          const totalDownloaded = nextSegments.reduce(
            (sum, s) => sum + s.downloadedBytes,
            0,
          );
          const actualSpeed = Math.round(actualStepBytes / TICK_SECONDS);
          const completed = totalDownloaded >= item.totalBytes;

          let nextTorrent = item.torrent;
          if (item.torrent) {
            const scDelta = Math.random() > 0.6 ? (Math.random() > 0.5 ? 1 : -1) : 0;
            const pcDelta = Math.random() > 0.55 ? (Math.random() > 0.5 ? 1 : -1) : 0;
            nextTorrent = {
              ...item.torrent,
              seedsConnected: Math.max(
                4,
                Math.min(item.torrent.seedsTotal, item.torrent.seedsConnected + scDelta),
              ),
              peersConnected: Math.max(
                1,
                Math.min(item.torrent.peersTotal, item.torrent.peersConnected + pcDelta),
              ),
              uploadSpeedBps: completed
                ? Math.round(item.torrent.uploadSpeedBps * 0.5)
                : Math.round(item.torrent.uploadSpeedBps * (0.9 + Math.random() * 0.2)),
              ratio: Number((item.torrent.ratio + (completed ? 0.0005 : 0.001)).toFixed(3)),
            };
          }

          if (completed) {
            finishedNames.push(item.fileName);
            return {
              ...item,
              status: 'completed',
              downloadedBytes: item.totalBytes,
              speedBps: 0,
              segments: nextSegments.map((s) => ({
                ...s,
                downloadedBytes: s.endByte,
                speedBps: 0,
                state: 'done' as const,
              })),
              speedHistory: [...item.speedHistory.slice(1), 0],
              torrent: nextTorrent,
            };
          }

          return {
            ...item,
            downloadedBytes: totalDownloaded,
            speedBps: actualSpeed,
            segments: nextSegments,
            speedHistory: [...item.speedHistory.slice(1), actualSpeed],
            torrent: nextTorrent,
          };
        });
      });

      if (finishedNames.length > 0 && optionsRef.current.showNotificationOnComplete) {
        finishedNames.forEach((name) => {
          pushToast(tRef.current('toastCompleted', { name }), 'success');
        });
      }
    }, TICK_MS);

    return () => window.clearInterval(timer);
  }, [pushToast]);

  // Derived counts for sidebar
  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: downloads.length,
      video: 0,
      audio: 0,
      compressed: 0,
      programs: 0,
      documents: 0,
      torrents: 0,
    };
    downloads.forEach((d) => {
      counts[d.category] += 1;
    });
    return counts;
  }, [downloads]);

  const queueCounts = useMemo(() => {
    const map: Record<string, number> = {};
    queues.forEach((q) => {
      map[q.id] = 0;
    });
    downloads.forEach((d) => {
      map[d.queueId] = (map[d.queueId] ?? 0) + 1;
    });
    return map;
  }, [downloads, queues]);

  const summary = useMemo(() => {
    let totalSpeedBps = 0;
    let activeCount = 0;
    let queuedCount = 0;
    let completedCount = 0;
    downloads.forEach((d) => {
      if (d.status === 'downloading') {
        activeCount += 1;
        totalSpeedBps += d.speedBps;
      } else if (d.status === 'queued') {
        queuedCount += 1;
      } else if (d.status === 'completed') {
        completedCount += 1;
      }
    });
    return { totalSpeedBps, activeCount, queuedCount, completedCount };
  }, [downloads]);

  // Filtered and sorted table rows
  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = downloads.filter((item) => {
      if (selectedQueueId !== 'all' && item.queueId !== selectedQueueId) return false;
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (query) {
        const hay = `${item.fileName} ${item.url} ${item.category} ${item.savePath}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    const dir = sortDirection === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      switch (sortField) {
        case 'fileName':
          return a.fileName.localeCompare(b.fileName) * dir;
        case 'totalBytes':
          return (a.totalBytes - b.totalBytes) * dir;
        case 'progress':
          return (getProgressPercent(a) - getProgressPercent(b)) * dir;
        case 'speedBps':
          return (a.speedBps - b.speedBps) * dir;
        case 'etaSeconds': {
          const ea = getEtaSeconds(a) ?? Number.POSITIVE_INFINITY;
          const eb = getEtaSeconds(b) ?? Number.POSITIVE_INFINITY;
          return (ea - eb) * dir;
        }
        case 'status':
          return (STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status]) * dir;
        case 'dateAdded':
        default:
          return (a.dateAdded - b.dateAdded) * dir;
      }
    });
  }, [
    downloads,
    selectedCategory,
    selectedQueueId,
    statusFilter,
    searchQuery,
    sortField,
    sortDirection,
  ]);

  const selectedItems = useMemo(
    () => downloads.filter((d) => selectedIds.has(d.id)),
    [downloads, selectedIds],
  );

  const canResume = selectedItems.some(
    (d) => d.status === 'paused' || d.status === 'queued' || d.status === 'error',
  );
  const canPause = selectedItems.some((d) => d.status === 'downloading');
  const canDelete = selectedItems.length > 0;

  // Transfer actions
  const resumeByIds = useCallback(
    (ids: string[]) => {
      const targetSet = new Set(ids);
      let count = 0;
      setDownloads((prev) =>
        prev.map((item) => {
          if (!targetSet.has(item.id)) return item;
          if (item.status === 'completed' || item.status === 'downloading') return item;
          count += 1;
          const nextSegments = item.segments.map((s) =>
            s.downloadedBytes >= s.endByte
              ? { ...s, state: 'done' as const, speedBps: 0 }
              : { ...s, state: 'receiving' as const },
          );
          return {
            ...item,
            status: 'downloading',
            errorMessage: undefined,
            segments: nextSegments,
            speedBps: Math.round(item.baseSpeedBps * 0.65),
            torrent:
              item.torrent && item.torrent.seedsConnected === 0
                ? {
                    ...item.torrent,
                    seedsConnected: Math.min(item.torrent.seedsTotal, 48),
                    peersConnected: Math.min(item.torrent.peersTotal, 14),
                    uploadSpeedBps: 420 * 1024,
                  }
                : item.torrent,
          };
        }),
      );
      if (count > 0) pushToast(t('toastResumed', { count }), 'info');
    },
    [pushToast, t],
  );

  const pauseByIds = useCallback(
    (ids: string[]) => {
      const targetSet = new Set(ids);
      let count = 0;
      setDownloads((prev) =>
        prev.map((item) => {
          if (!targetSet.has(item.id) || item.status !== 'downloading') return item;
          count += 1;
          return {
            ...item,
            status: 'paused',
            speedBps: 0,
            speedHistory: [...item.speedHistory.slice(1), 0],
            segments: item.segments.map((s) =>
              s.downloadedBytes >= s.endByte
                ? { ...s, state: 'done' as const, speedBps: 0 }
                : { ...s, state: 'paused' as const, speedBps: 0 },
            ),
          };
        }),
      );
      if (count > 0) pushToast(t('toastPaused', { count }), 'info');
    },
    [pushToast, t],
  );

  const performDelete = useCallback(
    (ids: string[]) => {
      const targetSet = new Set(ids);
      setDownloads((prev) => prev.filter((item) => !targetSet.has(item.id)));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        ids.forEach((id) => next.delete(id));
        return next;
      });
      if (progressItemId && targetSet.has(progressItemId)) {
        setProgressItemId(null);
      }
      pushToast(t('toastDeleted', { count: ids.length }), 'info');
    },
    [progressItemId, pushToast, t],
  );

  const requestDelete = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const hasActive = downloads.some(
        (d) => ids.includes(d.id) && d.status === 'downloading',
      );
      if (hasActive && !options.confirmBeforeDeleteActive) {
        performDelete(ids);
        return;
      }
      setDeleteTargetIds(ids);
    },
    [downloads, options.confirmBeforeDeleteActive, performDelete],
  );

  const cancelTransfer = useCallback(
    (id: string) => {
      const target = downloads.find((d) => d.id === id);
      if (!target) return;
      setDownloads((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          return {
            ...item,
            status: 'paused',
            speedBps: 0,
            downloadedBytes: 0,
            speedHistory: new Array(36).fill(0),
            segments: createSegments(item.totalBytes, item.connections, 'paused'),
          };
        }),
      );
      pushToast(t('toastCancelled', { name: target.fileName }), 'warning');
    },
    [downloads, pushToast, t],
  );

  const handleAddDownload = useCallback(
    (payload: {
      url: string;
      fileName: string;
      savePath: string;
      category: DownloadCategory;
      connections: number;
      queueId: string;
      startNow: boolean;
    }) => {
      const MB = 1024 * 1024;
      const sizeMap: Record<DownloadCategory, number> = {
        video: 1420 * MB,
        audio: 285 * MB,
        compressed: 640 * MB,
        programs: 980 * MB,
        documents: 42 * MB,
        torrents: 2150 * MB,
      };
      const totalBytes = Math.round(
        sizeMap[payload.category] * (0.75 + Math.random() * 0.7),
      );
      const baseSpeedBps = Math.round((4.5 + payload.connections * 0.42) * MB);
      const status = payload.startNow ? 'downloading' : 'queued';
      const id = `dl-${Date.now()}`;

      const newItem: DownloadItem = {
        id,
        fileName: payload.fileName,
        url: payload.url,
        savePath: payload.savePath,
        category: payload.category,
        status,
        totalBytes,
        downloadedBytes: 0,
        speedBps: payload.startNow ? Math.round(baseSpeedBps * 0.5) : 0,
        baseSpeedBps,
        connections: payload.connections,
        segments: createSegments(totalBytes, payload.connections, status),
        speedHistory: new Array(36).fill(0),
        resumeSupported: true,
        queueId: payload.queueId,
        dateAdded: Date.now(),
        torrent:
          payload.category === 'torrents'
            ? {
                seedsConnected: payload.startNow ? 64 : 0,
                seedsTotal: 290,
                peersConnected: payload.startNow ? 18 : 0,
                peersTotal: 76,
                uploadSpeedBps: payload.startNow ? 680 * 1024 : 0,
                ratio: 0,
              }
            : undefined,
      };

      setDownloads((prev) => [newItem, ...prev]);
      setSelectedIds(new Set([id]));
      setAddUrlOpen(false);
      setSelectedCategory('all');
      setSelectedQueueId('all');
      setStatusFilter('all');

      if (payload.startNow) {
        setProgressItemId(id);
        pushToast(t('toastAddedStart', { name: payload.fileName }), 'success');
      } else {
        pushToast(t('toastAddedQueue', { name: payload.fileName }), 'info');
      }
    },
    [pushToast, t],
  );

  // Keyboard delete shortcut when no modal open
  useEffect(() => {
    const anyModalOpen =
      Boolean(progressItemId) ||
      addUrlOpen ||
      schedulerState.open ||
      optionsOpen ||
      Boolean(deleteTargetIds);
    if (anyModalOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Delete' && selectedIds.size > 0) {
        requestDelete(Array.from(selectedIds));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    progressItemId,
    addUrlOpen,
    schedulerState.open,
    optionsOpen,
    deleteTargetIds,
    selectedIds,
    requestDelete,
  ]);

  // Queue handlers
  const handleUpdateQueue = useCallback((queueId: string, patch: Partial<DownloadQueue>) => {
    setQueues((prev) => prev.map((q) => (q.id === queueId ? { ...q, ...patch } : q)));
  }, []);

  const handleCreateQueue = useCallback(() => {
    const n = queues.length + 1;
    const id = `q-${Date.now()}`;
    const created: DownloadQueue = {
      id,
      customName: t('newQueueDefault', { n }),
      scheduleEnabled: false,
      startTime: '01:00',
      stopTime: '06:00',
      days: [0, 1, 2, 3, 4, 5, 6],
      maxConcurrent: 2,
      running: false,
      onComplete: 'notify',
    };
    setQueues((prev) => [...prev, created]);
    return id;
  }, [queues.length, t]);

  const handleDeleteQueue = useCallback((queueId: string) => {
    setQueues((prev) => prev.filter((q) => q.id !== queueId));
    setDownloads((prev) =>
      prev.map((d) => (d.queueId === queueId ? { ...d, queueId: 'main' } : d)),
    );
    setSelectedQueueId((prev) => (prev === queueId ? 'all' : prev));
  }, []);

  const handleStartQueue = useCallback(
    (queueId: string) => {
      const q = queues.find((x) => x.id === queueId);
      setQueues((prev) =>
        prev.map((item) => (item.id === queueId ? { ...item, running: true } : item)),
      );
      const idsToStart = downloads
        .filter(
          (d) =>
            d.queueId === queueId &&
            (d.status === 'queued' || d.status === 'paused'),
        )
        .slice(0, q?.maxConcurrent ?? 2)
        .map((d) => d.id);
      if (idsToStart.length > 0) {
        resumeByIds(idsToStart);
      }
      if (q) pushToast(t('toastQueueStarted', { name: getQueueDisplayName(q, t) }), 'success');
    },
    [downloads, pushToast, queues, resumeByIds, t],
  );

  const handleStopQueue = useCallback(
    (queueId: string) => {
      const q = queues.find((x) => x.id === queueId);
      setQueues((prev) =>
        prev.map((item) => (item.id === queueId ? { ...item, running: false } : item)),
      );
      const idsToPause = downloads
        .filter((d) => d.queueId === queueId && d.status === 'downloading')
        .map((d) => d.id);
      if (idsToPause.length > 0) {
        pauseByIds(idsToPause);
      }
      if (q) pushToast(t('toastQueueStopped', { name: getQueueDisplayName(q, t) }), 'info');
    },
    [downloads, pauseByIds, pushToast, queues, t],
  );

  const handleReorderQueueItem = useCallback(
    (queueId: string, itemId: string, dir: 'up' | 'down') => {
      setDownloads((prev) => {
        const list = [...prev];
        const indices = list
          .map((item, idx) => (item.queueId === queueId ? idx : -1))
          .filter((idx) => idx !== -1);
        const pos = indices.findIndex((idx) => list[idx].id === itemId);
        if (pos === -1) return prev;
        const swapPos = dir === 'up' ? pos - 1 : pos + 1;
        if (swapPos < 0 || swapPos >= indices.length) return prev;
        const a = indices[pos];
        const b = indices[swapPos];
        [list[a], list[b]] = [list[b], list[a]];
        return list;
      });
    },
    [],
  );

  const handleMoveToQueue = useCallback(
    (itemId: string, queueId: string) => {
      const q = queues.find((x) => x.id === queueId);
      setDownloads((prev) =>
        prev.map((d) => (d.id === itemId ? { ...d, queueId } : d)),
      );
      if (q) pushToast(t('toastMovedToQueue', { queue: getQueueDisplayName(q, t) }), 'info');
    },
    [pushToast, queues, t],
  );

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'fileName' || field === 'status' ? 'asc' : 'desc');
    }
  };

  const handleRowClick = (item: DownloadItem, e: MouseEvent<HTMLTableRowElement>) => {
    if (e.ctrlKey || e.metaKey) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(item.id)) next.delete(item.id);
        else next.add(item.id);
        return next;
      });
      return;
    }
    setSelectedIds(new Set([item.id]));
    if (item.status === 'downloading') {
      setProgressItemId(item.id);
    }
  };

  const handleRowDoubleClick = (item: DownloadItem) => {
    setSelectedIds(new Set([item.id]));
    setProgressItemId(item.id);
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    const allSelected =
      filteredItems.length > 0 && filteredItems.every((i) => selectedIds.has(i.id));
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredItems.map((i) => i.id)));
    }
  };

  const handleClearCompleted = () => {
    const count = downloads.filter((d) => d.status === 'completed').length;
    if (count === 0) return;
    setDownloads((prev) => prev.filter((d) => d.status !== 'completed'));
    setSelectedIds(new Set());
    pushToast(t('toastClearedCompleted', { count }), 'info');
  };

  const handleToggleSpeedLimit = () => {
    const nextEnabled = !options.speedLimitEnabled;
    setOptions((prev) => ({ ...prev, speedLimitEnabled: nextEnabled }));
    pushToast(
      nextEnabled
        ? t('toastLimitToggledOn', { limit: formatSpeed(options.speedLimitKbps * 1024) })
        : t('toastLimitToggledOff'),
      'info',
    );
  };

  const handleCopyUrl = (url: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    pushToast(t('toastCopied'), 'success');
  };

  const handleOpenFolder = (path: string) => {
    pushToast(t('toastFolderSimulated', { path }), 'info');
  };

  const progressItem = progressItemId
    ? downloads.find((d) => d.id === progressItemId) || null
    : null;
  const contextItem = contextMenu
    ? downloads.find((d) => d.id === contextMenu.itemId) || null
    : null;
  const deleteSingleName =
    deleteTargetIds && deleteTargetIds.length === 1
      ? downloads.find((d) => d.id === deleteTargetIds[0])?.fileName
      : undefined;

  const speedLimitLabel = options.speedLimitEnabled
    ? formatSpeed(options.speedLimitKbps * 1024)
    : t('unlimited');

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#f3f4f6] dark:bg-[#0e1015] text-slate-900 dark:text-slate-100">
      <Toolbar
        t={t}
        locale={locale}
        theme={theme}
        canResume={canResume}
        canPause={canPause}
        canDelete={canDelete}
        speedLimitEnabled={options.speedLimitEnabled}
        speedLimitLabel={speedLimitLabel}
        onAddUrl={() => setAddUrlOpen(true)}
        onResume={() => resumeByIds(Array.from(selectedIds))}
        onPause={() => pauseByIds(Array.from(selectedIds))}
        onDelete={() => requestDelete(Array.from(selectedIds))}
        onOpenScheduler={() => setSchedulerState({ open: true })}
        onOpenOptions={() => setOptionsOpen(true)}
        onToggleSpeedLimit={handleToggleSpeedLimit}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onToggleLocale={() => setLocale((prev) => (prev === 'en' ? 'ar' : 'en'))}
        onToggleSidebar={() => setMobileSidebarOpen((v) => !v)}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <Sidebar
          t={t}
          selectedCategory={selectedCategory}
          selectedQueueId={selectedQueueId}
          categoryCounts={categoryCounts}
          queueCounts={queueCounts}
          queues={queues}
          totalSpeedBps={summary.totalSpeedBps}
          activeCount={summary.activeCount}
          queuedCount={summary.queuedCount}
          completedCount={summary.completedCount}
          mobileOpen={mobileSidebarOpen}
          onSelectCategory={setSelectedCategory}
          onSelectQueue={setSelectedQueueId}
          onOpenScheduler={(queueId) => setSchedulerState({ open: true, queueId })}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <DownloadsTable
          t={t}
          locale={locale}
          items={filteredItems}
          totalCount={downloads.length}
          selectedIds={selectedIds}
          searchQuery={searchQuery}
          statusFilter={statusFilter}
          sortField={sortField}
          sortDirection={sortDirection}
          hasCompleted={summary.completedCount > 0}
          onSearchChange={setSearchQuery}
          onStatusFilterChange={setStatusFilter}
          onSort={handleSort}
          onToggleSelect={handleToggleSelect}
          onToggleSelectAll={handleToggleSelectAll}
          onRowClick={handleRowClick}
          onRowDoubleClick={handleRowDoubleClick}
          onRowContextMenu={(item, e) => {
            e.preventDefault();
            setSelectedIds(new Set([item.id]));
            setContextMenu({ itemId: item.id, x: e.clientX, y: e.clientY });
          }}
          onClearCompleted={handleClearCompleted}
          onAddUrl={() => setAddUrlOpen(true)}
        />
      </div>

      {/* Modals & Floating Dialogs */}
      {progressItem && (
        <ProgressModal
          t={t}
          locale={locale}
          item={progressItem}
          speedLimitEnabled={options.speedLimitEnabled}
          speedLimitBps={options.speedLimitKbps * 1024}
          onClose={() => setProgressItemId(null)}
          onPause={(id) => pauseByIds([id])}
          onResume={(id) => resumeByIds([id])}
          onCancel={cancelTransfer}
          onOpenFolder={handleOpenFolder}
        />
      )}

      {addUrlOpen && (
        <AddUrlModal
          t={t}
          queues={queues}
          defaultFolder={options.defaultFolder}
          defaultConnections={options.defaultConnections}
          organizeByCategory={options.organizeByCategory}
          onClose={() => setAddUrlOpen(false)}
          onSubmit={handleAddDownload}
        />
      )}

      {schedulerState.open && (
        <SchedulerModal
          t={t}
          locale={locale}
          queues={queues}
          downloads={downloads}
          initialQueueId={schedulerState.queueId}
          onClose={() => setSchedulerState({ open: false })}
          onUpdateQueue={handleUpdateQueue}
          onCreateQueue={handleCreateQueue}
          onDeleteQueue={handleDeleteQueue}
          onStartQueue={handleStartQueue}
          onStopQueue={handleStopQueue}
          onReorderQueueItem={handleReorderQueueItem}
          onRemoveFromQueue={(itemId) => handleMoveToQueue(itemId, 'main')}
        />
      )}

      {optionsOpen && (
        <OptionsModal
          t={t}
          options={options}
          onClose={() => setOptionsOpen(false)}
          onSave={(next) => {
            setOptions(next);
            pushToast(t('toastOptionsSaved'), 'success');
          }}
        />
      )}

      {deleteTargetIds && (
        <ConfirmDeleteModal
          t={t}
          count={deleteTargetIds.length}
          singleName={deleteSingleName}
          onCancel={() => setDeleteTargetIds(null)}
          onConfirm={() => {
            performDelete(deleteTargetIds);
            setDeleteTargetIds(null);
          }}
        />
      )}

      {contextMenu && contextItem && (
        <ContextMenu
          t={t}
          item={contextItem}
          x={contextMenu.x}
          y={contextMenu.y}
          queues={queues}
          onClose={() => setContextMenu(null)}
          onOpenProgress={(item) => setProgressItemId(item.id)}
          onResume={(id) => resumeByIds([id])}
          onPause={(id) => pauseByIds([id])}
          onMoveToQueue={handleMoveToQueue}
          onCopyUrl={handleCopyUrl}
          onOpenFolder={handleOpenFolder}
          onDelete={(id) => requestDelete([id])}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
