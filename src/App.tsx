import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { AddUrlModal, type NewUrlEntry } from './components/AddUrlModal';
import { AddVideoModal, type VideoQueueEntry } from './components/AddVideoModal';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { ContextMenu } from './components/ContextMenu';
import { DownloadsTable } from './components/DownloadsTable';
import { ExtensionPopup } from './components/ExtensionPopup';
import { LinkGrabberModal } from './components/LinkGrabberModal';
import { OptionsModal } from './components/OptionsModal';
import { ProgressModal } from './components/ProgressModal';
import { SchedulerModal } from './components/SchedulerModal';
import { Sidebar } from './components/Sidebar';
import { StatusBar } from './components/StatusBar';
import { ToastContainer } from './components/ToastContainer';
import { Toolbar } from './components/Toolbar';
import { getTranslator } from './data/i18n';
import {
  INITIAL_DOWNLOADS,
  INITIAL_GRABBED_LINKS,
  INITIAL_OPTIONS,
  INITIAL_QUEUES,
} from './data/mockDownloads';
import type {
  AppOptions,
  BrowserIntegrationSettings,
  CategoryFilter,
  DeleteMode,
  DownloadItem,
  DownloadQueue,
  GrabbedLink,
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
  getCategorySubfolder,
  getEtaSeconds,
  getProgressPercent,
  getQueueDisplayName,
} from './utils/formatters';
import { getQueueLiveState } from './utils/scheduler';

const STATUS_SORT_ORDER: Record<DownloadItem['status'], number> = {
  downloading: 0,
  error: 1,
  paused: 2,
  queued: 3,
  completed: 4,
};

const STORAGE_KEYS = {
  theme: 'falcon-dm-theme-v1',
  locale: 'falcon-dm-locale-v1',
  options: 'falcon-dm-options-v1',
  downloads: 'falcon-dm-downloads-v1',
  queues: 'falcon-dm-queues-v1',
};

const TICK_MS = 650;
const TICK_SECONDS = TICK_MS / 1000;
const TOTAL_DISK_BYTES_MOCK = 512 * 1024 * 1024 * 1024;
const BASE_FREE_BYTES_MOCK = 148.6 * 1024 * 1024 * 1024;

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStored<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(() =>
    readStored<Theme>(STORAGE_KEYS.theme, 'light'),
  );
  // Default language is Arabic RTL per requirement
  const [locale, setLocale] = useState<Locale>(() =>
    readStored<Locale>(STORAGE_KEYS.locale, 'ar'),
  );
  const [options, setOptions] = useState<AppOptions>(() =>
    readStored<AppOptions>(STORAGE_KEYS.options, INITIAL_OPTIONS),
  );
  const [downloads, setDownloads] = useState<DownloadItem[]>(() =>
    readStored<DownloadItem[]>(STORAGE_KEYS.downloads, INITIAL_DOWNLOADS),
  );
  const [queues, setQueues] = useState<DownloadQueue[]>(() =>
    readStored<DownloadQueue[]>(STORAGE_KEYS.queues, INITIAL_QUEUES),
  );
  const [grabbedLinks, setGrabbedLinks] = useState<GrabbedLink[]>(INITIAL_GRABBED_LINKS);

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
  const [addVideoOpen, setAddVideoOpen] = useState(false);
  const [schedulerOpen, setSchedulerOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [extensionPopupOpen, setExtensionPopupOpen] = useState(false);
  const [linkGrabberOpen, setLinkGrabberOpen] = useState(false);
  const [deleteTargetIds, setDeleteTargetIds] = useState<string[] | null>(null);

  const [contextMenu, setContextMenu] = useState<{
    itemId: string;
    x: number;
    y: number;
  } | null>(null);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const optionsRef = useRef(options);
  optionsRef.current = options;
  const queuesRef = useRef(queues);
  queuesRef.current = queues;

  const t = useMemo(() => getTranslator(locale), [locale]);
  const tRef = useRef(t);
  tRef.current = t;

  const pushToast = useCallback((text: string, kind: ToastMessage['kind'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Theme sync & persist
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    writeStored(STORAGE_KEYS.theme, theme);
  }, [theme]);

  // Language & RTL sync & persist
  useEffect(() => {
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = locale;
    document.title =
      locale === 'ar'
        ? 'مدير تنزيلات فالكون — Falcon Download Manager'
        : 'Falcon Download Manager';
    writeStored(STORAGE_KEYS.locale, locale);
  }, [locale]);

  // Persist options, downloads, queues
  useEffect(() => {
    writeStored(STORAGE_KEYS.options, options);
  }, [options]);

  useEffect(() => {
    writeStored(STORAGE_KEYS.downloads, downloads);
  }, [downloads]);

  useEffect(() => {
    writeStored(STORAGE_KEYS.queues, queues);
  }, [queues]);

  // Periodic clock tick for live scheduler state & next-run times
  useEffect(() => {
    const clock = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(clock);
  }, []);

  // Simulated download engine loop
  useEffect(() => {
    const timer = window.setInterval(() => {
      const finishedNames: string[] = [];
      const erroredNames: string[] = [];

      setDownloads((prev) => {
        const opts = optionsRef.current;
        const currentQueues = queuesRef.current;
        const now = new Date();
        const limitBps = opts.speedLimitEnabled ? opts.speedLimitKbps * 1024 : Infinity;

        const rawTotalBase = prev
          .filter((d) => d.status === 'downloading')
          .reduce((sum, d) => sum + d.baseSpeedBps, 0);
        const globalScale =
          rawTotalBase > 0 && rawTotalBase > limitBps ? limitBps / rawTotalBase : 1;

        let activeCount = 0;

        // Step 1: advance currently downloading transfers
        const updated = prev.map((item) => {
          if (item.status !== 'downloading') return item;

          const wave = 0.86 + Math.random() * 0.28;
          const targetBps = Math.max(
            32 * 1024,
            Math.round(item.baseSpeedBps * globalScale * wave),
          );

          const activeSegs = item.segments.filter((s) => s.downloadedBytes < s.endByte);
          if (activeSegs.length === 0) {
            finishedNames.push(item.fileName);
            return {
              ...item,
              status: 'completed' as const,
              downloadedBytes: item.totalBytes,
              speedBps: 0,
              speedHistory: [...item.speedHistory.slice(1), 0],
              segments: item.segments.map((s) => ({
                ...s,
                downloadedBytes: s.endByte,
                speedBps: 0,
                state: 'done' as const,
              })),
            };
          }

          // Rare simulated transient error (~0.002 per tick while mid-transfer)
          const pct = item.totalBytes > 0 ? item.downloadedBytes / item.totalBytes : 0;
          if (pct > 0.12 && pct < 0.88 && Math.random() < 0.0018) {
            erroredNames.push(item.fileName);
            return {
              ...item,
              status: 'error' as const,
              speedBps: 0,
              errorMessage: tRef.current('errSimulatedNetwork'),
              speedHistory: [...item.speedHistory.slice(1), 0],
              segments: item.segments.map((s) =>
                s.downloadedBytes >= s.endByte
                  ? { ...s, speedBps: 0, state: 'done' as const }
                  : { ...s, speedBps: 0, state: 'error' as const },
              ),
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

          if (completed) {
            finishedNames.push(item.fileName);
            return {
              ...item,
              status: 'completed' as const,
              downloadedBytes: item.totalBytes,
              speedBps: 0,
              segments: nextSegments.map((s) => ({
                ...s,
                downloadedBytes: s.endByte,
                speedBps: 0,
                state: 'done' as const,
              })),
              speedHistory: [...item.speedHistory.slice(1), 0],
            };
          }

          activeCount += 1;
          return {
            ...item,
            downloadedBytes: totalDownloaded,
            speedBps: actualSpeed,
            segments: nextSegments,
            speedHistory: [...item.speedHistory.slice(1), actualSpeed],
          };
        });

        // Step 2: auto-start queued items when a slot is free and their queue is active
        const maxSlots = Math.max(1, opts.maxConcurrentDownloads);
        if (activeCount < maxSlots) {
          const queueStateMap = new Map(
            currentQueues.map((q) => [q.id, getQueueLiveState(q, now)]),
          );

          for (let i = 0; i < updated.length && activeCount < maxSlots; i++) {
            const candidate = updated[i];
            if (candidate.status !== 'queued') continue;
            const qState = queueStateMap.get(candidate.queueId) ?? 'active';
            if (qState !== 'active') continue;

            activeCount += 1;
            updated[i] = {
              ...candidate,
              status: 'downloading',
              errorMessage: undefined,
              speedBps: Math.round(candidate.baseSpeedBps * 0.55),
              segments: candidate.segments.map((s) =>
                s.downloadedBytes >= s.endByte
                  ? { ...s, state: 'done', speedBps: 0 }
                  : { ...s, state: 'receiving' },
              ),
            };
          }
        }

        return updated;
      });

      finishedNames.forEach((name) => {
        pushToast(tRef.current('toastCompleted', { name }), 'success');
      });
      erroredNames.forEach((name) => {
        pushToast(tRef.current('toastError', { name }), 'error');
      });
    }, TICK_MS);

    return () => window.clearInterval(timer);
  }, [pushToast]);

  // Derived sidebar counts
  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: downloads.length,
      video: 0,
      audio: 0,
      compressed: 0,
      programs: 0,
      documents: 0,
      other: 0,
    };
    downloads.forEach((d) => {
      counts[d.category] = (counts[d.category] ?? 0) + 1;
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
    let downloadedBytesTotal = 0;

    downloads.forEach((d) => {
      downloadedBytesTotal += d.downloadedBytes;
      if (d.status === 'downloading') {
        activeCount += 1;
        totalSpeedBps += d.speedBps;
      } else if (d.status === 'queued') {
        queuedCount += 1;
      } else if (d.status === 'completed') {
        completedCount += 1;
      }
    });

    const freeBytesMock = Math.max(
      12 * 1024 * 1024 * 1024,
      BASE_FREE_BYTES_MOCK - downloadedBytesTotal * 0.25,
    );

    return { totalSpeedBps, activeCount, queuedCount, completedCount, freeBytesMock };
  }, [downloads]);

  // Filtered and sorted rows
  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = downloads.filter((item) => {
      if (selectedQueueId !== 'all' && item.queueId !== selectedQueueId) return false;
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (query) {
        const hay = `${item.fileName} ${item.url} ${item.category} ${item.savePath} ${item.videoMeta?.channel ?? ''}`.toLowerCase();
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
        case 'queueId':
          return a.queueId.localeCompare(b.queueId) * dir;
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

  // Transfer controls
  const resumeByIds = useCallback(
    (ids: string[]) => {
      const targetSet = new Set(ids);
      let count = 0;
      setDownloads((prev) =>
        prev.map((item) => {
          if (!targetSet.has(item.id)) return item;
          if (item.status === 'completed' || item.status === 'downloading') return item;
          count += 1;
          return {
            ...item,
            status: 'downloading',
            errorMessage: undefined,
            speedBps: Math.round(item.baseSpeedBps * 0.65),
            segments: item.segments.map((s) =>
              s.downloadedBytes >= s.endByte
                ? { ...s, state: 'done', speedBps: 0 }
                : { ...s, state: 'receiving' },
            ),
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
                ? { ...s, state: 'done', speedBps: 0 }
                : { ...s, state: 'paused', speedBps: 0 },
            ),
          };
        }),
      );
      if (count > 0) pushToast(t('toastPaused', { count }), 'info');
    },
    [pushToast, t],
  );

  const performDelete = useCallback(
    (ids: string[], mode: DeleteMode) => {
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
      pushToast(
        mode === 'withFile'
          ? t('toastDeletedWithFile', { count: ids.length })
          : t('toastDeletedList', { count: ids.length }),
        'info',
      );
    },
    [progressItemId, pushToast, t],
  );

  const requestDelete = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      if (!options.confirmBeforeDelete) {
        performDelete(ids, 'listOnly');
        return;
      }
      setDeleteTargetIds(ids);
    },
    [options.confirmBeforeDelete, performDelete],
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
            errorMessage: undefined,
            speedHistory: new Array(36).fill(0),
            segments: createSegments(item.totalBytes, item.connections, 'paused'),
          };
        }),
      );
      pushToast(t('toastCancelled', { name: target.fileName }), 'warning');
    },
    [downloads, pushToast, t],
  );

  // Add URL(s)
  const handleAddUrls = useCallback(
    (payload: {
      entries: NewUrlEntry[];
      connections: number;
      queueId: string;
      startNow: boolean;
    }) => {
      const MB = 1024 * 1024;
      const nowStamp = Date.now();
      const sizeMap = {
        video: 920 * MB,
        audio: 140 * MB,
        compressed: 480 * MB,
        programs: 640 * MB,
        documents: 36 * MB,
        other: 260 * MB,
      };

      const newItems: DownloadItem[] = payload.entries.map((entry, idx) => {
        const totalBytes = Math.round(
          sizeMap[entry.category] * (0.7 + Math.random() * 0.7),
        );
        const baseSpeedBps = Math.round((4.5 + payload.connections * 0.45) * MB);
        const status = payload.startNow ? 'downloading' : 'queued';
        return {
          id: `dl-${nowStamp}-${idx}`,
          fileName: entry.fileName,
          url: entry.url,
          savePath: entry.savePath,
          category: entry.category,
          status,
          totalBytes,
          downloadedBytes: 0,
          speedBps: payload.startNow ? Math.round(baseSpeedBps * 0.55) : 0,
          baseSpeedBps,
          connections: payload.connections,
          segments: createSegments(totalBytes, payload.connections, status),
          speedHistory: new Array(36).fill(0),
          resumeSupported: true,
          queueId: payload.queueId,
          dateAdded: nowStamp + idx,
        };
      });

      setDownloads((prev) => [...newItems, ...prev]);
      setSelectedIds(new Set(newItems.map((i) => i.id)));
      setAddUrlOpen(false);
      setSelectedCategory('all');
      setSelectedQueueId('all');
      setStatusFilter('all');

      if (payload.startNow && newItems.length === 1) {
        setProgressItemId(newItems[0].id);
      }
      pushToast(t('toastAddedMany', { count: newItems.length }), 'success');
    },
    [pushToast, t],
  );

  // Add Video / Playlist entries
  const handleAddVideos = useCallback(
    (payload: {
      entries: VideoQueueEntry[];
      queueId: string;
      startNow: boolean;
    }) => {
      const MB = 1024 * 1024;
      const nowStamp = Date.now();
      const connections = options.defaultConnections;

      const newItems: DownloadItem[] = payload.entries.map((entry, idx) => {
        const baseSpeedBps = Math.round((6.2 + connections * 0.35) * MB);
        const shouldStart = payload.startNow && idx < options.maxConcurrentDownloads;
        const status = shouldStart ? 'downloading' : 'queued';
        return {
          id: `vid-${nowStamp}-${idx}`,
          fileName: entry.fileName,
          url: entry.url,
          savePath: entry.savePath,
          category: entry.category,
          status,
          totalBytes: entry.totalBytes,
          downloadedBytes: 0,
          speedBps: shouldStart ? Math.round(baseSpeedBps * 0.55) : 0,
          baseSpeedBps,
          connections,
          segments: createSegments(entry.totalBytes, connections, status),
          speedHistory: new Array(36).fill(0),
          resumeSupported: true,
          queueId: payload.queueId,
          dateAdded: nowStamp + idx,
          videoMeta: entry.videoMeta,
        };
      });

      setDownloads((prev) => [...newItems, ...prev]);
      setSelectedIds(new Set([newItems[0].id]));
      setAddVideoOpen(false);
      setSelectedCategory('all');
      setSelectedQueueId('all');
      setStatusFilter('all');
      pushToast(t('toastAddedVideo', { count: newItems.length }), 'success');
    },
    [options.defaultConnections, options.maxConcurrentDownloads, pushToast, t],
  );

  // Send selected links from Link Grabber
  const handleSendGrabbedLinks = useCallback(
    (selected: GrabbedLink[], queueId: string) => {
      const MB = 1024 * 1024;
      const nowStamp = Date.now();
      const connections = options.defaultConnections;

      const newItems: DownloadItem[] = selected.map((link, idx) => {
        const baseSpeedBps = Math.round((5.0 + connections * 0.4) * MB);
        const savePath = options.organizeByCategory
          ? `${options.defaultFolder}\\${getCategorySubfolder(link.category)}`
          : options.defaultFolder;
        return {
          id: `grab-${nowStamp}-${idx}`,
          fileName: link.fileName,
          url: link.url,
          savePath,
          category: link.category,
          status: 'queued',
          totalBytes: link.sizeBytes,
          downloadedBytes: 0,
          speedBps: 0,
          baseSpeedBps,
          connections,
          segments: createSegments(link.sizeBytes, connections, 'queued'),
          speedHistory: new Array(36).fill(0),
          resumeSupported: true,
          queueId,
          dateAdded: nowStamp + idx,
        };
      });

      setDownloads((prev) => [...newItems, ...prev]);
      setLinkGrabberOpen(false);
      pushToast(t('grabberSentToast', { count: newItems.length }), 'success');
    },
    [options.defaultConnections, options.defaultFolder, options.organizeByCategory, pushToast, t],
  );

  // Refresh mock captured page links
  const handleGrabPageLinks = useCallback(() => {
    const MB = 1024 * 1024;
    const extra: GrabbedLink = {
      id: `grab-live-${Date.now()}`,
      fileName: `Captured_Bundle_${String(new Date().getMinutes()).padStart(2, '0')}.zip`,
      url: `https://assets.example.org/captured/bundle-${Date.now().toString().slice(-4)}.zip`,
      ext: 'zip',
      sizeBytes: Math.round((65 + Math.random() * 140) * MB),
      category: 'compressed',
      sourcePage: 'docs.example.org/releases',
    };
    setGrabbedLinks((prev) => [extra, ...prev.slice(0, 11)]);
    pushToast(t('toastCapturedPage'), 'info');
  }, [pushToast, t]);

  // Queue management
  const handleSaveQueue = useCallback(
    (queue: DownloadQueue, isNew: boolean) => {
      setQueues((prev) =>
        isNew ? [...prev, queue] : prev.map((q) => (q.id === queue.id ? queue : q)),
      );
      setNowMs(Date.now());
      pushToast(t('toastQueueSaved'), 'success');
    },
    [pushToast, t],
  );

  const handleDeleteQueue = useCallback(
    (queueId: string) => {
      setQueues((prev) => prev.filter((q) => q.id !== queueId));
      // Move all downloads from deleted queue to Main queue
      setDownloads((prev) =>
        prev.map((d) => (d.queueId === queueId ? { ...d, queueId: 'main' } : d)),
      );
      setSelectedQueueId((prev) => (prev === queueId ? 'all' : prev));
      pushToast(t('queueDeletedToast'), 'info');
    },
    [pushToast, t],
  );

  const handleToggleQueueEnabled = useCallback((queueId: string, enabled: boolean) => {
    setQueues((prev) =>
      prev.map((q) => (q.id === queueId ? { ...q, enabled } : q)),
    );
    setNowMs(Date.now());
  }, []);

  const handleStartQueue = useCallback(
    (queueId: string) => {
      const idsToStart = downloads
        .filter(
          (d) =>
            d.queueId === queueId &&
            (d.status === 'queued' || d.status === 'paused' || d.status === 'error'),
        )
        .slice(0, options.maxConcurrentDownloads)
        .map((d) => d.id);
      if (idsToStart.length > 0) {
        resumeByIds(idsToStart);
      }
    },
    [downloads, options.maxConcurrentDownloads, resumeByIds],
  );

  const handleStopQueue = useCallback(
    (queueId: string) => {
      const idsToPause = downloads
        .filter((d) => d.queueId === queueId && d.status === 'downloading')
        .map((d) => d.id);
      if (idsToPause.length > 0) {
        pauseByIds(idsToPause);
      }
    },
    [downloads, pauseByIds],
  );

  const handleMoveToQueue = useCallback(
    (itemId: string, queueId: string) => {
      const q = queues.find((x) => x.id === queueId);
      setDownloads((prev) =>
        prev.map((d) => (d.id === itemId ? { ...d, queueId } : d)),
      );
      if (q) pushToast(t('toastMovedQueue', { queue: getQueueDisplayName(q, t) }), 'info');
    },
    [pushToast, queues, t],
  );

  // Browser integration update from Extension popup
  const handleUpdateBrowser = useCallback((patch: Partial<BrowserIntegrationSettings>) => {
    setOptions((prev) => ({
      ...prev,
      browser: { ...prev.browser, ...patch },
    }));
  }, []);

  // Simulated yt-dlp download progress
  const handleStartYtdlpDownload = useCallback(() => {
    setOptions((prev) => ({
      ...prev,
      tools: { ...prev.tools, ytdlpDownloading: true, ytdlpProgress: 4 },
    }));
    const timer = window.setInterval(() => {
      let done = false;
      setOptions((prev) => {
        const nextPct = Math.min(100, (prev.tools.ytdlpProgress ?? 0) + 18 + Math.random() * 14);
        if (nextPct >= 100) {
          done = true;
          return {
            ...prev,
            tools: {
              ...prev.tools,
              ytdlpInstalled: true,
              ytdlpDownloading: false,
              ytdlpProgress: 100,
              ytdlpVersion: '2026.12.20',
            },
          };
        }
        return {
          ...prev,
          tools: { ...prev.tools, ytdlpDownloading: true, ytdlpProgress: nextPct },
        };
      });
      if (done) {
        window.clearInterval(timer);
        pushToast(tRef.current('toolInstalledToast', { tool: 'yt-dlp' }), 'success');
      }
    }, 280);
  }, [pushToast]);

  const handleSimulateYtdlpMissing = useCallback(() => {
    setOptions((prev) => ({
      ...prev,
      tools: {
        ...prev.tools,
        ytdlpInstalled: false,
        ytdlpDownloading: false,
        ytdlpProgress: 0,
      },
    }));
  }, []);

  const handleResetDemoData = useCallback(() => {
    setDownloads(INITIAL_DOWNLOADS);
    setQueues(INITIAL_QUEUES);
    setOptions(INITIAL_OPTIONS);
    setGrabbedLinks(INITIAL_GRABBED_LINKS);
    setSelectedIds(new Set(['dl-1']));
    setOptionsOpen(false);
    pushToast(t('resetDemoDone'), 'success');
  }, [pushToast, t]);

  // Keyboard delete shortcut when no dialog is open
  useEffect(() => {
    const anyOpen =
      Boolean(progressItemId) ||
      addUrlOpen ||
      addVideoOpen ||
      schedulerOpen ||
      optionsOpen ||
      linkGrabberOpen ||
      Boolean(deleteTargetIds);
    if (anyOpen) return;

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
    addVideoOpen,
    schedulerOpen,
    optionsOpen,
    linkGrabberOpen,
    deleteTargetIds,
    selectedIds,
    requestDelete,
  ]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(
        field === 'fileName' || field === 'status' || field === 'queueId' ? 'asc' : 'desc',
      );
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
        ? t('toastLimitOn', { limit: formatSpeed(options.speedLimitKbps * 1024) })
        : t('toastLimitOff'),
      'info',
    );
  };

  const handleCopyText = (value: string, toastKey: 'toastCopied' | 'toastTokenCopied') => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    pushToast(t(toastKey), 'success');
  };

  const handleOpenFile = (item: DownloadItem) => {
    pushToast(t('toastOpenFileSim', { name: item.fileName }), 'info');
  };

  const handleOpenFolder = (path: string) => {
    pushToast(t('toastOpenFolderSim', { path }), 'info');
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

  const extensionConnected =
    options.browser.enabled &&
    options.browser.extensionToken.trim() === options.browser.token.trim();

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
        extensionConnected={extensionConnected}
        grabberCount={grabbedLinks.length}
        onAddUrl={() => setAddUrlOpen(true)}
        onAddVideo={() => setAddVideoOpen(true)}
        onResume={() => resumeByIds(Array.from(selectedIds))}
        onPause={() => pauseByIds(Array.from(selectedIds))}
        onDelete={() => requestDelete(Array.from(selectedIds))}
        onOpenScheduler={() => {
          setNowMs(Date.now());
          setSchedulerOpen(true);
        }}
        onOpenOptions={() => setOptionsOpen(true)}
        onOpenLinkGrabber={() => setLinkGrabberOpen(true)}
        onToggleExtensionPopup={() => setExtensionPopupOpen((v) => !v)}
        onToggleSpeedLimit={handleToggleSpeedLimit}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onToggleLocale={() => setLocale((prev) => (prev === 'ar' ? 'en' : 'ar'))}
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
          grabberCount={grabbedLinks.length}
          nowMs={nowMs}
          mobileOpen={mobileSidebarOpen}
          onSelectCategory={setSelectedCategory}
          onSelectQueue={setSelectedQueueId}
          onOpenScheduler={() => {
            setNowMs(Date.now());
            setSchedulerOpen(true);
          }}
          onOpenLinkGrabber={() => setLinkGrabberOpen(true)}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <DownloadsTable
          t={t}
          locale={locale}
          items={filteredItems}
          queues={queues}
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
          onRowDoubleClick={(item) => {
            setSelectedIds(new Set([item.id]));
            setProgressItemId(item.id);
          }}
          onRowContextMenu={(item, e) => {
            e.preventDefault();
            setSelectedIds(new Set([item.id]));
            setContextMenu({ itemId: item.id, x: e.clientX, y: e.clientY });
          }}
          onRetryItem={(id) => resumeByIds([id])}
          onClearCompleted={handleClearCompleted}
          onAddUrl={() => setAddUrlOpen(true)}
        />
      </div>

      <StatusBar
        t={t}
        totalSpeedBps={summary.totalSpeedBps}
        activeCount={summary.activeCount}
        queuedCount={summary.queuedCount}
        shownCount={filteredItems.length}
        totalCount={downloads.length}
        freeBytesMock={summary.freeBytesMock}
        totalDiskBytesMock={TOTAL_DISK_BYTES_MOCK}
      />

      {/* Popups & Dialogs */}
      {extensionPopupOpen && (
        <ExtensionPopup
          t={t}
          browser={options.browser}
          onUpdateBrowser={handleUpdateBrowser}
          onGrabPageLinks={handleGrabPageLinks}
          onOpenLinkGrabber={() => setLinkGrabberOpen(true)}
          onClose={() => setExtensionPopupOpen(false)}
        />
      )}

      {progressItem && (
        <ProgressModal
          t={t}
          locale={locale}
          item={progressItem}
          queues={queues}
          speedLimitEnabled={options.speedLimitEnabled}
          speedLimitBps={options.speedLimitKbps * 1024}
          onClose={() => setProgressItemId(null)}
          onPause={(id) => pauseByIds([id])}
          onResume={(id) => resumeByIds([id])}
          onCancel={cancelTransfer}
          onOpenFile={handleOpenFile}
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
          onSubmit={handleAddUrls}
        />
      )}

      {addVideoOpen && (
        <AddVideoModal
          t={t}
          locale={locale}
          queues={queues}
          defaultFolder={options.defaultFolder}
          organizeByCategory={options.organizeByCategory}
          onClose={() => setAddVideoOpen(false)}
          onSubmit={handleAddVideos}
        />
      )}

      {schedulerOpen && (
        <SchedulerModal
          t={t}
          locale={locale}
          queues={queues}
          downloads={downloads}
          nowMs={nowMs}
          onClose={() => setSchedulerOpen(false)}
          onSaveQueue={handleSaveQueue}
          onDeleteQueue={handleDeleteQueue}
          onStartQueue={handleStartQueue}
          onStopQueue={handleStopQueue}
          onToggleQueueEnabled={handleToggleQueueEnabled}
          onMoveItemToMain={(id) => handleMoveToQueue(id, 'main')}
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
          onCopyToken={(token) => handleCopyText(token, 'toastTokenCopied')}
          onOpenExtensionPopup={() => setExtensionPopupOpen(true)}
          onOpenLinkGrabber={() => setLinkGrabberOpen(true)}
          onStartYtdlpDownload={handleStartYtdlpDownload}
          onSimulateYtdlpMissing={handleSimulateYtdlpMissing}
          onCheckFfmpeg={() => pushToast(t('ffmpegCheckedToast'), 'success')}
          onResetDemoData={handleResetDemoData}
        />
      )}

      {linkGrabberOpen && (
        <LinkGrabberModal
          t={t}
          links={grabbedLinks}
          queues={queues}
          onClose={() => setLinkGrabberOpen(false)}
          onSendSelected={handleSendGrabbedLinks}
        />
      )}

      {deleteTargetIds && (
        <ConfirmDeleteModal
          t={t}
          count={deleteTargetIds.length}
          singleName={deleteSingleName}
          onCancel={() => setDeleteTargetIds(null)}
          onConfirm={(mode) => {
            performDelete(deleteTargetIds, mode);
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
          onOpenFile={handleOpenFile}
          onMoveToQueue={handleMoveToQueue}
          onCopyUrl={(url) => handleCopyText(url, 'toastCopied')}
          onOpenFolder={handleOpenFolder}
          onDelete={(id) => requestDelete([id])}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
