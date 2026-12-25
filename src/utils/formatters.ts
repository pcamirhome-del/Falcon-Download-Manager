import type {
  DownloadCategory,
  DownloadItem,
  DownloadQueue,
  DownloadSegment,
  DownloadStatus,
  Locale,
} from '../types/download';

export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const k = 1024;
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), units.length - 1);
  const value = bytes / Math.pow(k, i);
  const precision = i === 0 ? 0 : value >= 100 ? 0 : decimals;
  return `${value.toFixed(precision)} ${units[i]}`;
}

export function formatSpeed(bps: number): string {
  if (!Number.isFinite(bps) || bps <= 0) return '0 KB/s';
  if (bps < 1024) return `${Math.round(bps)} B/s`;
  if (bps < 1024 * 1024) return `${(bps / 1024).toFixed(0)} KB/s`;
  return `${(bps / (1024 * 1024)).toFixed(2)} MB/s`;
}

export function formatEta(seconds: number | null, locale: Locale): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return '—';
  const s = Math.max(0, Math.round(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');

  if (hrs > 0) {
    return locale === 'ar'
      ? `${hrs} س ${pad(mins)} د`
      : `${hrs}h ${pad(mins)}m`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatDate(timestamp: number, locale: Locale): string {
  const d = new Date(timestamp);
  const datePart = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
  const timePart = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
  return `${datePart} ${timePart}`;
}

export function getProgressPercent(item: DownloadItem): number {
  if (item.totalBytes <= 0) return 0;
  return Math.min(100, (item.downloadedBytes / item.totalBytes) * 100);
}

export function getEtaSeconds(item: DownloadItem): number | null {
  if (item.status !== 'downloading' || item.speedBps <= 0) return null;
  const remaining = Math.max(0, item.totalBytes - item.downloadedBytes);
  return remaining / item.speedBps;
}

export function extractHost(url: string): string {
  if (url.startsWith('magnet:?')) return 'BitTorrent DHT';
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function inferFileNameFromUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('magnet:?')) {
    const match = trimmed.match(/dn=([^&]+)/i);
    if (match?.[1]) {
      try {
        return decodeURIComponent(match[1].replace(/\+/g, ' '));
      } catch {
        return match[1];
      }
    }
    return 'magnet-download.torrent';
  }
  try {
    const parsed = new URL(trimmed);
    const parts = parsed.pathname.split('/').filter(Boolean);
    const last = parts[parts.length - 1];
    return last ? decodeURIComponent(last) : 'download.bin';
  } catch {
    const parts = trimmed.split('/').filter(Boolean);
    return parts[parts.length - 1] || 'download.bin';
  }
}

export function inferCategoryFromName(nameOrUrl: string): DownloadCategory {
  const lower = nameOrUrl.toLowerCase();
  if (lower.startsWith('magnet:?') || /\.torrent(\?|$)/.test(lower)) return 'torrents';
  if (/\.(mp4|mkv|avi|mov|webm|wmv|flv|m4v)(\?|$)/.test(lower)) return 'video';
  if (/\.(mp3|flac|wav|aac|ogg|m4a|opus)(\?|$)/.test(lower)) return 'audio';
  if (/\.(zip|rar|7z|tar|gz|bz2|xz|zst)(\?|$)/.test(lower)) return 'compressed';
  if (/\.(exe|msi|dmg|pkg|deb|rpm|appimage|iso|img|apk)(\?|$)/.test(lower)) return 'programs';
  if (/\.(pdf|doc|docx|xls|xlsx|ppt|pptx|epub|txt|csv)(\?|$)/.test(lower)) return 'documents';
  return 'compressed';
}

export function getCategorySubfolder(category: DownloadCategory): string {
  const map: Record<DownloadCategory, string> = {
    video: 'Video',
    audio: 'Music',
    compressed: 'Compressed',
    programs: 'Programs',
    documents: 'Documents',
    torrents: 'Torrents',
  };
  return map[category];
}

export function createSegments(
  totalBytes: number,
  connections: number,
  status: DownloadStatus,
  progressFractions?: number[],
): DownloadSegment[] {
  const count = Math.max(1, Math.min(32, Math.round(connections)));
  const chunkSize = Math.ceil(totalBytes / count);
  const segments: DownloadSegment[] = [];

  for (let i = 0; i < count; i++) {
    const startByte = i * chunkSize;
    const endByte = Math.min(totalBytes, (i + 1) * chunkSize);
    const length = Math.max(0, endByte - startByte);

    let frac = 0;
    if (status === 'completed') {
      frac = 1;
    } else if (progressFractions && progressFractions[i] !== undefined) {
      frac = Math.max(0, Math.min(1, progressFractions[i]));
    }

    const downloadedBytes = Math.round(length * frac);
    const isDone = downloadedBytes >= length && length > 0;
    const state =
      isDone
        ? 'done'
        : status === 'downloading'
          ? 'receiving'
          : status === 'paused'
            ? 'paused'
            : 'idle';

    segments.push({
      id: i + 1,
      startByte,
      endByte,
      downloadedBytes,
      speedBps: 0,
      state,
    });
  }

  return segments;
}

export function getQueueDisplayName(
  queue: DownloadQueue,
  t: (key: 'mainQueue' | 'nightQueue' | 'syncQueue') => string,
): string {
  if (queue.nameKey) return t(queue.nameKey);
  return queue.customName || queue.id;
}
