import type { AppOptions, DownloadItem, DownloadQueue } from '../types/download';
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

export const INITIAL_QUEUES: DownloadQueue[] = [
  {
    id: 'main',
    nameKey: 'mainQueue',
    scheduleEnabled: false,
    startTime: '09:00',
    stopTime: '18:00',
    days: [1, 2, 3, 4, 5],
    maxConcurrent: 4,
    running: true,
    onComplete: 'notify',
  },
  {
    id: 'night',
    nameKey: 'nightQueue',
    scheduleEnabled: true,
    startTime: '02:00',
    stopTime: '07:00',
    days: [0, 1, 2, 3, 4, 5, 6],
    maxConcurrent: 3,
    running: false,
    onComplete: 'sleep',
  },
  {
    id: 'sync',
    nameKey: 'syncQueue',
    scheduleEnabled: true,
    startTime: '22:00',
    stopTime: '23:30',
    days: [1, 3, 5],
    maxConcurrent: 2,
    running: false,
    onComplete: 'none',
  },
];

export const INITIAL_OPTIONS: AppOptions = {
  defaultConnections: 8,
  maxConcurrentDownloads: 4,
  connectionTimeoutSec: 30,
  retryCount: 10,
  speedLimitEnabled: false,
  speedLimitKbps: 10240,
  defaultFolder: 'C:\\Users\\Amir\\Downloads',
  tempFolder: 'C:\\Users\\Amir\\AppData\\Local\\SwiftGet\\Temp',
  organizeByCategory: true,
  askBeforeOverwrite: true,
  launchOnStartup: true,
  playSoundOnComplete: true,
  showNotificationOnComplete: true,
  confirmBeforeDeleteActive: true,
  browser: {
    chrome: true,
    edge: true,
    firefox: false,
    brave: true,
    opera: false,
    captureClipboard: true,
    fileTypes: 'ZIP RAR 7Z TAR GZ MP4 MKV MOV AVI MP3 FLAC WAV ISO EXE MSI DMG PDF EPUB',
  },
};

export const INITIAL_DOWNLOADS: DownloadItem[] = [
  makeItem({
    id: 'dl-1',
    fileName: 'ubuntu-24.04.1-desktop-amd64.iso',
    url: 'https://releases.ubuntu.com/24.04.1/ubuntu-24.04.1-desktop-amd64.iso',
    savePath: 'C:\\Users\\Amir\\Downloads\\Programs',
    category: 'programs',
    status: 'downloading',
    totalBytes: Math.round(5.8 * GB),
    baseSpeedBps: 14.2 * MB,
    connections: 16,
    fractions: [1, 1, 0.92, 0.84, 1, 0.71, 0.63, 0.58, 0.77, 0.44, 0.69, 0.52, 0.39, 0.66, 0.48, 0.31],
    resumeSupported: true,
    queueId: 'main',
    dateAdded: now - 14 * min,
  }),
  makeItem({
    id: 'dl-2',
    fileName: 'Alpine_Crossing_4K_HDR_Master.mkv',
    url: 'https://cdn.nordicframes.io/masters/Alpine_Crossing_4K_HDR_Master.mkv',
    savePath: 'C:\\Users\\Amir\\Downloads\\Video',
    category: 'video',
    status: 'downloading',
    totalBytes: Math.round(3.45 * GB),
    baseSpeedBps: 9.6 * MB,
    connections: 8,
    fractions: [0.88, 0.42, 0.55, 0.34, 0.61, 0.28, 0.49, 0.22],
    resumeSupported: true,
    queueId: 'main',
    dateAdded: now - 26 * min,
  }),
  makeItem({
    id: 'dl-3',
    fileName: 'debian-12.8.0-amd64-DVD-1.iso',
    url: 'magnet:?xt=urn:btih:3f9a71c4d8e2b5a0c1e9f8a7b6c5d4e3f2a1b0c9&dn=debian-12.8.0-amd64-DVD-1.iso',
    savePath: 'C:\\Users\\Amir\\Downloads\\Torrents',
    category: 'torrents',
    status: 'downloading',
    totalBytes: Math.round(3.72 * GB),
    baseSpeedBps: 6.4 * MB,
    connections: 12,
    fractions: [1, 0.78, 0.91, 0.46, 0.82, 0.67, 0.38, 0.73, 0.59, 0.29, 0.44, 0.51],
    resumeSupported: true,
    queueId: 'main',
    dateAdded: now - 41 * min,
    torrent: {
      seedsConnected: 142,
      seedsTotal: 384,
      peersConnected: 28,
      peersTotal: 94,
      uploadSpeedBps: 1.45 * MB,
      ratio: 0.64,
    },
  }),
  makeItem({
    id: 'dl-4',
    fileName: 'blender-4.3.0-windows-x64.msi',
    url: 'https://download.blender.org/release/Blender4.3/blender-4.3.0-windows-x64.msi',
    savePath: 'C:\\Users\\Amir\\Downloads\\Programs',
    category: 'programs',
    status: 'paused',
    totalBytes: Math.round(342 * MB),
    baseSpeedBps: 5.8 * MB,
    connections: 8,
    fractions: [1, 0.86, 0.62, 0.45, 0.31, 0.24, 0.19, 0.11],
    resumeSupported: true,
    queueId: 'main',
    dateAdded: now - 2 * hr,
  }),
  makeItem({
    id: 'dl-5',
    fileName: 'Studio_Orchestra_FLAC_Pack.tar.gz',
    url: 'https://archive.soundcraft.org/packs/Studio_Orchestra_FLAC_Pack.tar.gz',
    savePath: 'C:\\Users\\Amir\\Downloads\\Compressed',
    category: 'compressed',
    status: 'paused',
    totalBytes: Math.round(1.92 * GB),
    baseSpeedBps: 7.1 * MB,
    connections: 8,
    fractions: [0.64, 0.51, 0.42, 0.38, 0.29, 0.22, 0.14, 0.08],
    resumeSupported: true,
    queueId: 'night',
    dateAdded: now - 5 * hr,
  }),
  makeItem({
    id: 'dl-6',
    fileName: 'Midnight_Echoes_Album_FLAC.zip',
    url: 'https://lossless.audio-hub.net/releases/Midnight_Echoes_Album_FLAC.zip',
    savePath: 'C:\\Users\\Amir\\Downloads\\Music',
    category: 'audio',
    status: 'completed',
    totalBytes: Math.round(486 * MB),
    baseSpeedBps: 8.4 * MB,
    connections: 8,
    fractions: new Array(8).fill(1),
    resumeSupported: true,
    queueId: 'main',
    dateAdded: now - 1 * day,
  }),
  makeItem({
    id: 'dl-7',
    fileName: 'Architecture_Design_Systems_2026.pdf',
    url: 'https://docs.atelierpress.com/annual/Architecture_Design_Systems_2026.pdf',
    savePath: 'C:\\Users\\Amir\\Downloads\\Documents',
    category: 'documents',
    status: 'completed',
    totalBytes: Math.round(68.4 * MB),
    baseSpeedBps: 4.9 * MB,
    connections: 4,
    fractions: new Array(4).fill(1),
    resumeSupported: true,
    queueId: 'main',
    dateAdded: now - 2 * day,
  }),
  makeItem({
    id: 'dl-8',
    fileName: 'PostgreSQL_17_Complete_Backup.7z',
    url: 'https://backups.internal-storage.example/db/PostgreSQL_17_Complete_Backup.7z',
    savePath: 'C:\\Users\\Amir\\Downloads\\Compressed',
    category: 'compressed',
    status: 'queued',
    totalBytes: Math.round(4.12 * GB),
    baseSpeedBps: 11.5 * MB,
    connections: 12,
    fractions: new Array(12).fill(0),
    resumeSupported: true,
    queueId: 'night',
    dateAdded: now - 3 * hr,
  }),
  makeItem({
    id: 'dl-9',
    fileName: 'Cairo_Heritage_Documentary_1080p.mp4',
    url: 'https://media.heritage-archive.org/films/Cairo_Heritage_Documentary_1080p.mp4',
    savePath: 'C:\\Users\\Amir\\Downloads\\Video',
    category: 'video',
    status: 'completed',
    totalBytes: Math.round(1.38 * GB),
    baseSpeedBps: 10.2 * MB,
    connections: 8,
    fractions: new Array(8).fill(1),
    resumeSupported: true,
    queueId: 'main',
    dateAdded: now - 3 * day,
  }),
  makeItem({
    id: 'dl-10',
    fileName: 'OpenStreetMap_Europe_Vector_Pack.torrent',
    url: 'magnet:?xt=urn:btih:88c4b1e7a2d5f90134265789abcdef1234567890&dn=OpenStreetMap_Europe_Vector_Pack',
    savePath: 'C:\\Users\\Amir\\Downloads\\Torrents',
    category: 'torrents',
    status: 'queued',
    totalBytes: Math.round(6.25 * GB),
    baseSpeedBps: 7.8 * MB,
    connections: 16,
    fractions: new Array(16).fill(0),
    resumeSupported: true,
    queueId: 'night',
    dateAdded: now - 7 * hr,
    torrent: {
      seedsConnected: 0,
      seedsTotal: 215,
      peersConnected: 0,
      peersTotal: 63,
      uploadSpeedBps: 0,
      ratio: 0,
    },
  }),
  makeItem({
    id: 'dl-11',
    fileName: 'Desert_Rain_Ambient_24bit.flac',
    url: 'https://fieldnotes.soundbank.io/ambient/Desert_Rain_Ambient_24bit.flac',
    savePath: 'C:\\Users\\Amir\\Downloads\\Music',
    category: 'audio',
    status: 'downloading',
    totalBytes: Math.round(612 * MB),
    baseSpeedBps: 4.3 * MB,
    connections: 6,
    fractions: [0.95, 0.72, 0.61, 0.48, 0.54, 0.36],
    resumeSupported: true,
    queueId: 'main',
    dateAdded: now - 9 * min,
  }),
  makeItem({
    id: 'dl-12',
    fileName: 'VSCodeUserSetup-x64-1.96.2.exe',
    url: 'https://update.code.visualstudio.com/1.96.2/win32-x64-user/stable/VSCodeUserSetup-x64-1.96.2.exe',
    savePath: 'C:\\Users\\Amir\\Downloads\\Programs',
    category: 'programs',
    status: 'completed',
    totalBytes: Math.round(101 * MB),
    baseSpeedBps: 12.1 * MB,
    connections: 8,
    fractions: new Array(8).fill(1),
    resumeSupported: true,
    queueId: 'sync',
    dateAdded: now - 4 * day,
  }),
  makeItem({
    id: 'dl-13',
    fileName: 'Annual_Financial_Ledger_Q4.xlsx',
    url: 'https://files.company-portal.example/reports/Annual_Financial_Ledger_Q4.xlsx',
    savePath: 'C:\\Users\\Amir\\Downloads\\Documents',
    category: 'documents',
    status: 'error',
    totalBytes: Math.round(24.6 * MB),
    baseSpeedBps: 2.1 * MB,
    connections: 4,
    fractions: [0.42, 0.15, 0, 0],
    resumeSupported: true,
    queueId: 'sync',
    dateAdded: now - 9 * hr,
    errorMessage: 'HTTP 503 Service Temporarily Unavailable',
  }),
  makeItem({
    id: 'dl-14',
    fileName: 'Docker_Desktop_Installer_4.37.exe',
    url: 'https://desktop.docker.com/win/main/amd64/Docker_Desktop_Installer_4.37.exe',
    savePath: 'C:\\Users\\Amir\\Downloads\\Programs',
    category: 'programs',
    status: 'queued',
    totalBytes: Math.round(528 * MB),
    baseSpeedBps: 9.2 * MB,
    connections: 8,
    fractions: new Array(8).fill(0),
    resumeSupported: true,
    queueId: 'sync',
    dateAdded: now - 6 * hr,
  }),
];

export const URL_PRESETS = [
  {
    label: 'Linux ISO',
    url: 'https://download.fedoraproject.org/pub/fedora/linux/releases/41/Workstation/x86_64/iso/Fedora-Workstation-Live-x86_64-41.iso',
  },
  {
    label: '4K Video',
    url: 'https://cdn.example-media.org/clips/Coastal_Storm_4K_60fps.mp4',
  },
  {
    label: 'Audio FLAC',
    url: 'https://lossless.audio-hub.net/tracks/Acoustic_Sessions_24bit.flac',
  },
  {
    label: 'Archive ZIP',
    url: 'https://releases.assets-hub.io/bundles/UI_Icon_Source_Pack.zip',
  },
  {
    label: 'Torrent',
    url: 'magnet:?xt=urn:btih:aa11bb22cc33dd44ee55ff6677889900aabbccdd&dn=Blender_Open_Movie_4K.mkv',
  },
];

export const FOLDER_PRESETS = [
  'C:\\Users\\Amir\\Downloads',
  'C:\\Users\\Amir\\Downloads\\Video',
  'C:\\Users\\Amir\\Downloads\\Music',
  'C:\\Users\\Amir\\Downloads\\Compressed',
  'C:\\Users\\Amir\\Downloads\\Programs',
  'C:\\Users\\Amir\\Downloads\\Documents',
  'D:\\Media\\Torrents',
];
