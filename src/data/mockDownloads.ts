import type {
  AppOptions,
  DownloadItem,
  DownloadQueue,
  FetchedVideoInfo,
  GrabbedLink,
} from '../types/download';
import { createSegments } from '../utils/formatters';

const GB = 1024 * 1024 * 1024;
const MB = 1024 * 1024;

function buildSpeedHistory(avgBps: number, points = 36): number[] {
  const arr: number[] = [];
  for (let i = 0; i < points; i++) {
    const wave = Math.sin(i * 0.42) * 0.14 + Math.cos(i * 0.19) * 0.08;
    const ramp = i < 4 ? (i + 1) / 4 : 1;
    const jitter = ((i * 37) % 13 - 6) * 0.015;
    arr.push(Math.max(0, Math.round(avgBps * ramp * (1 + wave + jitter))));
  }
  return arr;
}

function makeItem(
  partial: Omit<DownloadItem, 'segments' | 'downloadedBytes' | 'speedHistory' | 'speedBps'> & {
    fractions: number[];
    activeSpeedBps?: number;
  },
): DownloadItem {
  const { fractions, activeSpeedBps, ...rest } = partial;
  const segments = createSegments(rest.totalBytes, rest.connections, rest.status, fractions);
  const downloadedBytes = segments.reduce((sum, s) => sum + s.downloadedBytes, 0);
  const isDownloading = rest.status === 'downloading';
  const totalSpeed = isDownloading ? (activeSpeedBps ?? rest.baseSpeedBps) : 0;

  if (isDownloading) {
    const activeSegs = segments.filter((s) => s.state !== 'done');
    if (activeSegs.length > 0) {
      const share = totalSpeed / activeSegs.length;
      activeSegs.forEach((seg, idx) => {
        const factor = 0.72 + ((idx * 19) % 11) * 0.055;
        seg.speedBps = Math.round(share * factor);
      });
    }
  }

  return {
    ...rest,
    downloadedBytes,
    segments,
    speedBps: totalSpeed,
    speedHistory: isDownloading ? buildSpeedHistory(totalSpeed) : new Array(36).fill(0),
  };
}

const now = Date.now();
const min = 60 * 1000;
const hr = 60 * min;
const day = 24 * hr;

export const DEFAULT_PAIRING_TOKEN = 'FLC-7K4M-9X2R-5Q8P';

export const INITIAL_QUEUES: DownloadQueue[] = [
  {
    id: 'main',
    isMain: true,
    nameKey: 'mainQueue',
    enabled: true,
    startTime: '00:00',
    stopTime: '00:00',
    days: [0, 1, 2, 3, 4, 5, 6],
    onComplete: 'none',
  },
  {
    id: 'night',
    nameKey: 'nightQueue',
    enabled: true,
    startTime: '23:00',
    stopTime: '06:00',
    days: [0, 1, 2, 3, 4, 5, 6],
    onComplete: 'shutdown',
  },
  {
    id: 'workday',
    nameKey: 'workdayQueue',
    enabled: true,
    startTime: '09:00',
    stopTime: '17:00',
    days: [0, 1, 2, 3, 4],
    onComplete: 'exit',
  },
];

export const INITIAL_OPTIONS: AppOptions = {
  defaultConnections: 8,
  maxConcurrentDownloads: 3,
  speedLimitEnabled: false,
  speedLimitKbps: 20480,
  defaultFolder: 'C:\\Users\\Amir\\Downloads',
  organizeByCategory: true,
  confirmBeforeDelete: true,
  browser: {
    enabled: true,
    port: 17321,
    token: DEFAULT_PAIRING_TOKEN,
    extensionToken: DEFAULT_PAIRING_TOKEN,
    extensionCaptureEnabled: true,
  },
  tools: {
    ytdlpInstalled: false,
    ytdlpVersion: '2026.11.14',
    ytdlpDownloading: false,
    ytdlpProgress: 0,
    ffmpegInstalled: true,
    ffmpegVersion: '7.1.0-essentials',
  },
};

export const INITIAL_DOWNLOADS: DownloadItem[] = [
  makeItem({
    id: 'dl-1',
    fileName: 'ubuntu-24.04.2-desktop-amd64.iso',
    url: 'https://releases.ubuntu.com/24.04.2/ubuntu-24.04.2-desktop-amd64.iso',
    savePath: 'C:\\Users\\Amir\\Downloads\\Programs',
    category: 'programs',
    status: 'downloading',
    totalBytes: Math.round(5.82 * GB),
    baseSpeedBps: 14.8 * MB,
    connections: 16,
    fractions: [1, 1, 0.91, 0.82, 1, 0.69, 0.61, 0.56, 0.74, 0.42, 0.68, 0.49, 0.37, 0.62, 0.44, 0.28],
    resumeSupported: true,
    queueId: 'main',
    dateAdded: now - 11 * min,
  }),
  makeItem({
    id: 'dl-2',
    fileName: 'Engineering_Distributed_Systems_1080p.mp4',
    url: 'https://video.example.com/watch?v=dist-sys-2026',
    savePath: 'C:\\Users\\Amir\\Downloads\\Video',
    category: 'video',
    status: 'downloading',
    totalBytes: Math.round(1.18 * GB),
    baseSpeedBps: 8.6 * MB,
    connections: 8,
    fractions: [0.92, 0.58, 0.44, 0.63, 0.35, 0.49, 0.27, 0.39],
    resumeSupported: true,
    queueId: 'main',
    dateAdded: now - 22 * min,
    videoMeta: {
      quality: '1080p',
      channel: 'Systems Lab',
      durationSec: 2140,
      subtitleMode: 'manual',
      subtitleLang: 'ar',
      subtitleDelivery: 'embed',
      embedThumbnail: true,
    },
  }),
  makeItem({
    id: 'dl-3',
    fileName: 'Desert_Soundscape_24bit_FLAC.zip',
    url: 'https://audio.example.org/packs/Desert_Soundscape_24bit_FLAC.zip',
    savePath: 'C:\\Users\\Amir\\Downloads\\Compressed',
    category: 'compressed',
    status: 'downloading',
    totalBytes: Math.round(742 * MB),
    baseSpeedBps: 5.4 * MB,
    connections: 6,
    fractions: [0.85, 0.66, 0.48, 0.52, 0.34, 0.29],
    resumeSupported: true,
    queueId: 'main',
    dateAdded: now - 35 * min,
  }),
  makeItem({
    id: 'dl-4',
    fileName: 'blender-4.3.1-windows-x64.msi',
    url: 'https://download.blender.org/release/Blender4.3/blender-4.3.1-windows-x64.msi',
    savePath: 'C:\\Users\\Amir\\Downloads\\Programs',
    category: 'programs',
    status: 'paused',
    totalBytes: Math.round(344 * MB),
    baseSpeedBps: 7.2 * MB,
    connections: 8,
    fractions: [1, 0.88, 0.64, 0.42, 0.29, 0.18, 0.12, 0.05],
    resumeSupported: true,
    queueId: 'main',
    dateAdded: now - 2 * hr,
  }),
  makeItem({
    id: 'dl-5',
    fileName: 'PostgreSQL_17_Nightly_Archive.7z',
    url: 'https://db-backup.example.internal/dumps/PostgreSQL_17_Nightly_Archive.7z',
    savePath: 'C:\\Users\\Amir\\Downloads\\Compressed',
    category: 'compressed',
    status: 'queued',
    totalBytes: Math.round(3.84 * GB),
    baseSpeedBps: 11.2 * MB,
    connections: 12,
    fractions: new Array(12).fill(0),
    resumeSupported: true,
    queueId: 'night',
    dateAdded: now - 3 * hr,
  }),
  makeItem({
    id: 'dl-6',
    fileName: 'Midnight_Oud_Sessions_FLAC.flac',
    url: 'https://lossless.example.net/albums/Midnight_Oud_Sessions_FLAC.flac',
    savePath: 'C:\\Users\\Amir\\Downloads\\Audio',
    category: 'audio',
    status: 'completed',
    totalBytes: Math.round(418 * MB),
    baseSpeedBps: 8.1 * MB,
    connections: 8,
    fractions: new Array(8).fill(1),
    resumeSupported: true,
    queueId: 'main',
    dateAdded: now - 1 * day,
  }),
  makeItem({
    id: 'dl-7',
    fileName: 'Architecture_Handbook_2026.pdf',
    url: 'https://docs.example.com/books/Architecture_Handbook_2026.pdf',
    savePath: 'C:\\Users\\Amir\\Downloads\\Documents',
    category: 'documents',
    status: 'completed',
    totalBytes: Math.round(64.5 * MB),
    baseSpeedBps: 4.9 * MB,
    connections: 4,
    fractions: new Array(4).fill(1),
    resumeSupported: true,
    queueId: 'main',
    dateAdded: now - 2 * day,
  }),
  makeItem({
    id: 'dl-8',
    fileName: 'Quarterly_Telemetry_Export.csv',
    url: 'https://portal.example.org/exports/Quarterly_Telemetry_Export.csv',
    savePath: 'C:\\Users\\Amir\\Downloads\\Documents',
    category: 'documents',
    status: 'error',
    totalBytes: Math.round(18.6 * MB),
    baseSpeedBps: 3.1 * MB,
    connections: 4,
    fractions: [0.55, 0.22, 0, 0],
    resumeSupported: true,
    queueId: 'workday',
    dateAdded: now - 5 * hr,
    errorMessage: 'HTTP 503 Service Temporarily Unavailable',
  }),
  makeItem({
    id: 'dl-9',
    fileName: 'Cairo_Skyline_Aerial_2160p.mp4',
    url: 'https://video.example.com/watch?v=cairo-4k',
    savePath: 'C:\\Users\\Amir\\Downloads\\Video',
    category: 'video',
    status: 'completed',
    totalBytes: Math.round(2.42 * GB),
    baseSpeedBps: 12.6 * MB,
    connections: 12,
    fractions: new Array(12).fill(1),
    resumeSupported: true,
    queueId: 'main',
    dateAdded: now - 3 * day,
    videoMeta: {
      quality: '2160p',
      channel: 'Lens & Horizon',
      durationSec: 1025,
      subtitleMode: 'auto',
      subtitleLang: 'ar',
      subtitleDelivery: 'separate',
      embedThumbnail: true,
    },
  }),
  makeItem({
    id: 'dl-10',
    fileName: 'Vector_Tile_Regions_Pack.bin',
    url: 'https://maps-mirror.example.org/datasets/Vector_Tile_Regions_Pack.bin',
    savePath: 'C:\\Users\\Amir\\Downloads\\Other',
    category: 'other',
    status: 'queued',
    totalBytes: Math.round(1.95 * GB),
    baseSpeedBps: 9.4 * MB,
    connections: 8,
    fractions: new Array(8).fill(0),
    resumeSupported: true,
    queueId: 'main',
    dateAdded: now - 4 * hr,
  }),
  makeItem({
    id: 'dl-11',
    fileName: 'Docker_Desktop_Installer_4.37.exe',
    url: 'https://desktop.docker.example/win/Docker_Desktop_Installer_4.37.exe',
    savePath: 'C:\\Users\\Amir\\Downloads\\Programs',
    category: 'programs',
    status: 'queued',
    totalBytes: Math.round(528 * MB),
    baseSpeedBps: 9.0 * MB,
    connections: 8,
    fractions: new Array(8).fill(0),
    resumeSupported: true,
    queueId: 'workday',
    dateAdded: now - 6 * hr,
  }),
];

export const URL_PRESETS = {
  single: 'https://download.fedoraproject.org/pub/fedora/linux/releases/41/Workstation/x86_64/iso/Fedora-Workstation-Live-x86_64-41.iso',
  batch: [
    'https://releases.example.org/tools/VSCodeSetup-x64-1.96.exe',
    'https://docs.example.net/guides/TypeScript_Handbook_2026.pdf',
    'https://audio.example.io/sfx/UI_Click_Library_FLAC.zip',
  ].join('\n'),
};

export const FOLDER_PRESETS = [
  'C:\\Users\\Amir\\Downloads',
  'C:\\Users\\Amir\\Downloads\\Video',
  'C:\\Users\\Amir\\Downloads\\Audio',
  'C:\\Users\\Amir\\Downloads\\Compressed',
  'C:\\Users\\Amir\\Downloads\\Programs',
  'C:\\Users\\Amir\\Downloads\\Documents',
  'C:\\Users\\Amir\\Downloads\\Other',
  'D:\\Media\\Archive',
];

export const VIDEO_PRESETS = [
  {
    id: 'single4k',
    url: 'https://video.example.com/watch?v=alps-4k-documentary',
  },
  {
    id: 'arabic',
    url: 'https://video.example.com/watch?v=arabic-rust-guide',
  },
  {
    id: 'playlist',
    url: 'https://video.example.com/playlist?list=PL-falcon-react-arch-2026',
  },
];

export function simulateFetchVideoInfo(url: string, isArabic: boolean): FetchedVideoInfo {
  const lower = url.toLowerCase();
  const isPlaylist =
    lower.includes('playlist') ||
    lower.includes('list=') ||
    lower.includes('/course') ||
    lower.includes('/series');

  if (isPlaylist) {
    return {
      url,
      isPlaylist: true,
      title: isArabic
        ? 'دورة هندسة تطبيقات الويب الحديثة'
        : 'Modern Web Architecture Course',
      channel: isArabic ? 'أكاديمية الكود' : 'Code Foundry',
      durationSec: 6 * 920,
      thumbnailAccent: 'blue',
      thumbnailTag: 'PLAYLIST · 6',
      episodes: [
        {
          id: 'ep-1',
          title: isArabic ? '01. مبادئ التصميم المعماري' : '01. Architectural Principles',
          durationSec: 845,
          url: `${url}&index=1`,
        },
        {
          id: 'ep-2',
          title: isArabic ? '02. إدارة الحالة والأداء' : '02. State & Rendering Performance',
          durationSec: 1120,
          url: `${url}&index=2`,
        },
        {
          id: 'ep-3',
          title: isArabic ? '03. تصميم واجهات عالية الكثافة' : '03. High-Density Desktop UIs',
          durationSec: 960,
          url: `${url}&index=3`,
        },
        {
          id: 'ep-4',
          title: isArabic ? '04. دعم العربية واتجاه RTL' : '04. Arabic Localization & RTL Layout',
          durationSec: 790,
          url: `${url}&index=4`,
        },
        {
          id: 'ep-5',
          title: isArabic ? '05. جدولة المهام وقوائم الانتظار' : '05. Scheduling & Queue Workers',
          durationSec: 1035,
          url: `${url}&index=5`,
        },
        {
          id: 'ep-6',
          title: isArabic ? '06. الاختبار والتحسين النهائي' : '06. Testing & Final Optimization',
          durationSec: 910,
          url: `${url}&index=6`,
        },
      ],
    };
  }

  if (lower.includes('arabic') || lower.includes('rust')) {
    return {
      url,
      isPlaylist: false,
      title: isArabic
        ? 'شرح عملي: بناء أدوات سطح مكتب سريعة بلغة Rust'
        : 'Practical Guide: Building Fast Desktop Tools in Rust',
      channel: isArabic ? 'مختبر النظم' : 'Systems Lab AR',
      durationSec: 1685,
      thumbnailAccent: 'emerald',
      thumbnailTag: '4K · 60 FPS',
      episodes: [],
    };
  }

  return {
    url,
    isPlaylist: false,
    title: isArabic
      ? 'فيلم وثائقي: قمم الألب عند الفجر (4K HDR)'
      : 'Alpine Ridges at Dawn — Documentary (4K HDR)',
    channel: 'Horizon Cinema',
    durationSec: 1245,
    thumbnailAccent: 'slate',
    thumbnailTag: 'HDR · 2160p',
    episodes: [],
  };
}

export const INITIAL_GRABBED_LINKS: GrabbedLink[] = [
  {
    id: 'grab-1',
    fileName: 'Falcon_Press_Kit_2026.zip',
    url: 'https://assets.example.org/press/Falcon_Press_Kit_2026.zip',
    ext: 'zip',
    sizeBytes: Math.round(186 * MB),
    category: 'compressed',
    sourcePage: 'docs.example.org/downloads',
  },
  {
    id: 'grab-2',
    fileName: 'Product_Keynote_1080p.mp4',
    url: 'https://cdn.example.net/video/Product_Keynote_1080p.mp4',
    ext: 'mp4',
    sizeBytes: Math.round(842 * MB),
    category: 'video',
    sourcePage: 'events.example.net/keynote',
  },
  {
    id: 'grab-3',
    fileName: 'Developer_Reference_Guide.pdf',
    url: 'https://docs.example.org/pdf/Developer_Reference_Guide.pdf',
    ext: 'pdf',
    sizeBytes: Math.round(28.4 * MB),
    category: 'documents',
    sourcePage: 'docs.example.org/downloads',
  },
  {
    id: 'grab-4',
    fileName: 'Studio_Ambient_Loop.mp3',
    url: 'https://audio.example.io/tracks/Studio_Ambient_Loop.mp3',
    ext: 'mp3',
    sizeBytes: Math.round(14.8 * MB),
    category: 'audio',
    sourcePage: 'audio.example.io/library',
  },
  {
    id: 'grab-5',
    fileName: 'CLI_Utilities_v3.2_x64.exe',
    url: 'https://releases.example.org/win/CLI_Utilities_v3.2_x64.exe',
    ext: 'exe',
    sizeBytes: Math.round(92.5 * MB),
    category: 'programs',
    sourcePage: 'releases.example.org/win',
  },
  {
    id: 'grab-6',
    fileName: 'System_Recovery_Image.iso',
    url: 'https://mirror.example.net/iso/System_Recovery_Image.iso',
    ext: 'iso',
    sizeBytes: Math.round(1.65 * GB),
    category: 'programs',
    sourcePage: 'mirror.example.net/iso',
  },
  {
    id: 'grab-7',
    fileName: 'Workshop_Recording_Day2.mkv',
    url: 'https://cdn.example.net/video/Workshop_Recording_Day2.mkv',
    ext: 'mkv',
    sizeBytes: Math.round(1.28 * GB),
    category: 'video',
    sourcePage: 'events.example.net/keynote',
  },
];
