export type DownloadStatus =
  | 'downloading'
  | 'paused'
  | 'completed'
  | 'queued'
  | 'error';

export type DownloadCategory =
  | 'video'
  | 'audio'
  | 'compressed'
  | 'programs'
  | 'documents'
  | 'torrents';

export type CategoryFilter = 'all' | DownloadCategory;
export type StatusFilter = 'all' | DownloadStatus;

export type Locale = 'en' | 'ar';
export type Theme = 'light' | 'dark';

export type SortField =
  | 'fileName'
  | 'totalBytes'
  | 'progress'
  | 'speedBps'
  | 'etaSeconds'
  | 'status'
  | 'dateAdded';

export type SortDirection = 'asc' | 'desc';

export type ConnectionState = 'receiving' | 'connecting' | 'idle' | 'done' | 'paused';

export interface DownloadSegment {
  id: number;
  startByte: number;
  endByte: number;
  downloadedBytes: number;
  speedBps: number;
  state: ConnectionState;
}

export interface TorrentInfo {
  seedsConnected: number;
  seedsTotal: number;
  peersConnected: number;
  peersTotal: number;
  uploadSpeedBps: number;
  ratio: number;
}

export interface DownloadItem {
  id: string;
  fileName: string;
  url: string;
  savePath: string;
  category: DownloadCategory;
  status: DownloadStatus;
  totalBytes: number;
  downloadedBytes: number;
  speedBps: number;
  /** Target average speed used by the simulation loop (bytes per second). */
  baseSpeedBps: number;
  connections: number;
  segments: DownloadSegment[];
  speedHistory: number[];
  resumeSupported: boolean;
  queueId: string;
  dateAdded: number;
  errorMessage?: string;
  torrent?: TorrentInfo;
}

export type CompletionAction = 'none' | 'notify' | 'exit' | 'sleep';

export interface DownloadQueue {
  id: string;
  nameKey?: 'mainQueue' | 'nightQueue' | 'syncQueue';
  customName?: string;
  scheduleEnabled: boolean;
  startTime: string; // HH:MM
  stopTime: string;  // HH:MM
  days: number[];    // 0 = Sun, 1 = Mon ... 6 = Sat
  maxConcurrent: number;
  running: boolean;
  onComplete: CompletionAction;
}

export interface BrowserIntegrationSettings {
  chrome: boolean;
  edge: boolean;
  firefox: boolean;
  brave: boolean;
  opera: boolean;
  captureClipboard: boolean;
  fileTypes: string;
}

export interface AppOptions {
  defaultConnections: number;
  maxConcurrentDownloads: number;
  connectionTimeoutSec: number;
  retryCount: number;
  speedLimitEnabled: boolean;
  speedLimitKbps: number;
  defaultFolder: string;
  tempFolder: string;
  organizeByCategory: boolean;
  askBeforeOverwrite: boolean;
  launchOnStartup: boolean;
  playSoundOnComplete: boolean;
  showNotificationOnComplete: boolean;
  confirmBeforeDeleteActive: boolean;
  browser: BrowserIntegrationSettings;
}

export interface ToastMessage {
  id: string;
  text: string;
  kind: 'info' | 'success' | 'warning';
}
