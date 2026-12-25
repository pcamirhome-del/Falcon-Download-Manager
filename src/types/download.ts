export type DownloadStatus =
  | 'downloading'
  | 'paused'
  | 'queued'
  | 'completed'
  | 'error';

export type DownloadCategory =
  | 'video'
  | 'audio'
  | 'compressed'
  | 'programs'
  | 'documents'
  | 'other';

export type CategoryFilter = 'all' | DownloadCategory;
export type StatusFilter = 'all' | DownloadStatus;

export type Locale = 'ar' | 'en';
export type Theme = 'light' | 'dark';

export type SortField =
  | 'fileName'
  | 'totalBytes'
  | 'progress'
  | 'speedBps'
  | 'etaSeconds'
  | 'status'
  | 'queueId'
  | 'dateAdded';

export type SortDirection = 'asc' | 'desc';

export type ConnectionState = 'receiving' | 'connecting' | 'idle' | 'done' | 'paused' | 'error';

export interface DownloadSegment {
  id: number;
  startByte: number;
  endByte: number;
  downloadedBytes: number;
  speedBps: number;
  state: ConnectionState;
}

export interface VideoMeta {
  quality: VideoQuality;
  channel: string;
  durationSec: number;
  subtitleMode: SubtitleMode;
  subtitleLang?: string;
  subtitleDelivery?: SubtitleDelivery;
  embedThumbnail: boolean;
}

export type VideoQuality =
  | '2160p'
  | '1440p'
  | '1080p'
  | '720p'
  | '480p'
  | '360p'
  | 'audio';

export type SubtitleMode = 'none' | 'manual' | 'auto';
export type SubtitleDelivery = 'embed' | 'separate';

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
  videoMeta?: VideoMeta;
}

export type CompletionAction = 'none' | 'exit' | 'shutdown';

export interface DownloadQueue {
  id: string;
  isMain?: boolean;
  nameKey?: 'mainQueue' | 'nightQueue' | 'workdayQueue';
  customName?: string;
  enabled: boolean;
  startTime: string; // HH:MM (24h)
  stopTime: string;  // HH:MM (24h)
  days: number[];    // 0 = Sun, 1 = Mon ... 6 = Sat
  onComplete: CompletionAction;
}

export interface BrowserIntegrationSettings {
  enabled: boolean;
  port: number;
  token: string;
  extensionToken: string;
  extensionCaptureEnabled: boolean;
}

export interface ToolsStatus {
  ytdlpInstalled: boolean;
  ytdlpVersion: string;
  ytdlpDownloading?: boolean;
  ytdlpProgress?: number;
  ffmpegInstalled: boolean;
  ffmpegVersion: string;
}

export interface AppOptions {
  defaultConnections: number;
  maxConcurrentDownloads: number;
  speedLimitEnabled: boolean;
  speedLimitKbps: number;
  defaultFolder: string;
  organizeByCategory: boolean;
  confirmBeforeDelete: boolean;
  browser: BrowserIntegrationSettings;
  tools: ToolsStatus;
}

export interface GrabbedLink {
  id: string;
  fileName: string;
  url: string;
  ext: string;
  sizeBytes: number;
  category: DownloadCategory;
  sourcePage: string;
}

export interface VideoEpisode {
  id: string;
  title: string;
  durationSec: number;
  url: string;
}

export interface FetchedVideoInfo {
  url: string;
  isPlaylist: boolean;
  title: string;
  channel: string;
  durationSec: number;
  thumbnailAccent: 'blue' | 'emerald' | 'amber' | 'slate';
  thumbnailTag: string;
  episodes: VideoEpisode[];
}

export interface ToastMessage {
  id: string;
  text: string;
  kind: 'info' | 'success' | 'warning' | 'error';
}

export type DeleteMode = 'listOnly' | 'withFile';
