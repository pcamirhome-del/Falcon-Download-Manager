import type {
  DownloadCategory,
  DownloadItem,
  DownloadQueue,
  DownloadSegment,
  DownloadStatus,
  Locale,
  VideoQuality,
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
  return `${(bps / (1024 * 1024)).toFixed(1)} MB/s`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatEta(seconds: number | null, locale: Locale): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return '—';
  const s = Math.max(0, Math.round(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return locale === 'ar' ? `${hrs}h ${pad(mins)}m` : `${hrs}h ${pad(mins)}m`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatDate(timestamp: number, locale: Locale): string {
  const d = new Date(timestamp);
  const datePart = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
  const timePart = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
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
  if (url.startsWith('magnet:?')) return 'magnet-link';
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function isValidDownloadUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('magnet:?')) return trimmed.includes('xt=');
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === 'http:' ||
        parsed.protocol === 'https:' ||
        parsed.protocol === 'ftp:') &&
      Boolean(parsed.hostname) &&
      parsed.hostname.includes('.')
    );
  } catch {
    return false;
  }
}

export function inferFileNameFromUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return 'download.bin';
  if (trimmed.startsWith('magnet:?')) {
    const match = trimmed.match(/dn=([^&]+)/i);
    if (match?.[1]) {
      try {
        return decodeURIComponent(match[1].replace(/\+/g, ' '));
      } catch {
        return match[1];
      }
    }
    return 'magnet-transfer.bin';
  }
  try {
    const parsed = new URL(trimmed);
    const parts = parsed.pathname.split('/').filter(Boolean);
    const last = parts[parts.length - 1];
    if (last && last.includes('.')) {
      return decodeURIComponent(last);
    }
    if (last) {
      return `${decodeURIComponent(last)}.bin`;
    }
    return `${parsed.hostname.replace(/\./g, '_')}_file.bin`;
  } catch {
    return 'download.bin';
  }
}

export function inferCategoryFromName(nameOrUrl: string): DownloadCategory {
  const lower = nameOrUrl.toLowerCase();
  if (/\.(mp4|mkv|avi|mov|webm|wmv|flv|m4v)(\?|$)/.test(lower)) return 'video';
  if (/\.(mp3|flac|wav|aac|ogg|m4a|opus)(\?|$)/.test(lower)) return 'audio';
  if (/\.(zip|rar|7z|tar|gz|bz2|xz|zst)(\?|$)/.test(lower)) return 'compressed';
  if (/\.(exe|msi|dmg|pkg|deb|rpm|appimage|iso|img|apk)(\?|$)/.test(lower)) return 'programs';
  if (/\.(pdf|doc|docx|xls|xlsx|ppt|pptx|epub|txt|csv)(\?|$)/.test(lower)) return 'documents';
  return 'other';
}

export function getCategorySubfolder(category: DownloadCategory): string {
  const map: Record<DownloadCategory, string> = {
    video: 'Video',
    audio: 'Audio',
    compressed: 'Compressed',
    programs: 'Programs',
    documents: 'Documents',
    other: 'Other',
  };
  return map[category];
}

export function estimateVideoSizeBytes(durationSec: number, quality: VideoQuality): number {
  // Approximate MB/min bitrates for realistic yt-dlp output sizing
  const mbPerMinMap: Record<VideoQuality, number> = {
    '2160p': 145,
    '1440p': 74,
    '1080p': 34,
    '720p': 18,
    '480p': 10,
    '360p': 5.8,
    audio: 1.65,
  };
  const mins = Math.max(0.5, durationSec / 60);
  return Math.round(mins * mbPerMinMap[quality] * 1024 * 1024);
}

export function sanitizeFileName(name: string): string {
  return name
    .replace(/[<>:"/\\|?*]+/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 72) || 'video';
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
            : status === 'error'
              ? 'error'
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

export function generatePairingToken(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const block = (len: number) =>
    Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `FLC-${block(4)}-${block(4)}-${block(4)}`;
}

export function getQueueDisplayName(
  queue: DownloadQueue,
  t: (key: 'mainQueue' | 'nightQueue' | 'workdayQueue') => string,
): string {
  if (queue.nameKey) return t(queue.nameKey);
  return queue.customName || queue.id;
}
