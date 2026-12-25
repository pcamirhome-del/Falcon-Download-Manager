import {
  AlertCircle,
  CheckSquare,
  Clapperboard,
  Clock,
  FolderOpen,
  Loader2,
  Play,
  Plus,
  Search,
  Square,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { TranslationKey } from '../data/i18n';
import {
  FOLDER_PRESETS,
  VIDEO_PRESETS,
  simulateFetchVideoInfo,
} from '../data/mockDownloads';
import type {
  DownloadQueue,
  FetchedVideoInfo,
  Locale,
  SubtitleDelivery,
  SubtitleMode,
  VideoMeta,
  VideoQuality,
} from '../types/download';
import {
  estimateVideoSizeBytes,
  formatBytes,
  formatDuration,
  getCategorySubfolder,
  getQueueDisplayName,
  isValidDownloadUrl,
  sanitizeFileName,
} from '../utils/formatters';
import { ToggleSwitch } from './ToggleSwitch';

export interface VideoQueueEntry {
  url: string;
  fileName: string;
  savePath: string;
  totalBytes: number;
  category: 'video' | 'audio';
  videoMeta: VideoMeta;
}

interface AddVideoModalProps {
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  locale: Locale;
  queues: DownloadQueue[];
  defaultFolder: string;
  organizeByCategory: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    entries: VideoQueueEntry[];
    queueId: string;
    startNow: boolean;
  }) => void;
}

const QUALITIES: VideoQuality[] = [
  '2160p',
  '1440p',
  '1080p',
  '720p',
  '480p',
  '360p',
  'audio',
];

const SUB_LANGS: Array<{ code: string; labelKey: TranslationKey }> = [
  { code: 'ar', labelKey: 'langAr' },
  { code: 'en', labelKey: 'langEn' },
  { code: 'fr', labelKey: 'langFr' },
  { code: 'es', labelKey: 'langEs' },
  { code: 'de', labelKey: 'langDe' },
];

function ThumbnailPlaceholder({
  accent,
  tag,
  duration,
}: {
  accent: FetchedVideoInfo['thumbnailAccent'];
  tag: string;
  duration: number;
}) {
  const bgClass =
    accent === 'emerald'
      ? 'from-emerald-900 via-teal-800 to-slate-900'
      : accent === 'amber'
        ? 'from-amber-900 via-stone-800 to-slate-900'
        : accent === 'slate'
          ? 'from-slate-800 via-slate-700 to-slate-950'
          : 'from-blue-900 via-indigo-900 to-slate-950';

  return (
    <div
      className={`relative w-36 sm:w-44 aspect-video rounded-md bg-gradient-to-br ${bgClass} overflow-hidden shrink-0 border border-slate-300/60 dark:border-[#323846] flex items-center justify-center`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 160 90"
        className="absolute inset-0 w-full h-full opacity-20"
        preserveAspectRatio="none"
      >
        <path d="M0 70 Q40 40 80 62 T160 44 L160 90 L0 90 Z" fill="white" />
      </svg>
      <Clapperboard className="w-7 h-7 text-white/85 relative z-10" strokeWidth={1.7} />
      <span className="absolute top-1.5 start-1.5 px-1.5 py-0.5 rounded bg-black/55 text-[10px] font-mono text-white bidi-ltr">
        {tag}
      </span>
      <span className="absolute bottom-1.5 end-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-mono text-white tabular-nums bidi-ltr">
        {formatDuration(duration)}
      </span>
    </div>
  );
}

export function AddVideoModal({
  t,
  locale,
  queues,
  defaultFolder,
  organizeByCategory,
  onClose,
  onSubmit,
}: AddVideoModalProps) {
  const [url, setUrl] = useState(VIDEO_PRESETS[2].url);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState<FetchedVideoInfo | null>(null);
  const [selectedEpIds, setSelectedEpIds] = useState<Set<string>>(new Set());

  const [quality, setQuality] = useState<VideoQuality>('1080p');
  const [subtitleMode, setSubtitleMode] = useState<SubtitleMode>('manual');
  const [subtitleLang, setSubtitleLang] = useState('ar');
  const [subtitleDelivery, setSubtitleDelivery] = useState<SubtitleDelivery>('embed');
  const [embedThumbnail, setEmbedThumbnail] = useState(true);
  const [savePath, setSavePath] = useState(
    organizeByCategory ? `${defaultFolder}\\${getCategorySubfolder('video')}` : defaultFolder,
  );
  const [queueId, setQueueId] = useState(queues.find((q) => q.isMain)?.id || queues[0]?.id || 'main');
  const [showFolderPicker, setShowFolderPicker] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleFetch = (overrideUrl?: string) => {
    const targetUrl = (overrideUrl ?? url).trim();
    if (!targetUrl || !isValidDownloadUrl(targetUrl)) {
      setError(t('videoUrlRequired'));
      return;
    }
    setError('');
    setLoading(true);
    window.setTimeout(() => {
      const fetched = simulateFetchVideoInfo(targetUrl, locale === 'ar');
      setInfo(fetched);
      if (fetched.isPlaylist) {
        setSelectedEpIds(new Set(fetched.episodes.map((ep) => ep.id)));
      } else {
        setSelectedEpIds(new Set());
      }
      setLoading(false);
    }, 350);
  };

  const toggleEpisode = (id: string) => {
    setSelectedEpIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectedEpisodes = info?.isPlaylist
    ? info.episodes.filter((ep) => selectedEpIds.has(ep.id))
    : [];

  const targetCount = info ? (info.isPlaylist ? selectedEpisodes.length : 1) : 0;

  const estimatedTotalBytes = info
    ? info.isPlaylist
      ? selectedEpisodes.reduce(
          (sum, ep) => sum + estimateVideoSizeBytes(ep.durationSec, quality),
          0,
        )
      : estimateVideoSizeBytes(info.durationSec, quality)
    : 0;

  const handleQueue = (startNow: boolean) => {
    if (!info) return;
    if (info.isPlaylist && selectedEpisodes.length === 0) {
      setError(t('playlistEmptySelection'));
      return;
    }
    setError('');

    const isAudioOnly = quality === 'audio';
    const ext = isAudioOnly ? 'm4a' : 'mp4';
    const folder =
      savePath.trim() ||
      (organizeByCategory
        ? `${defaultFolder}\\${getCategorySubfolder(isAudioOnly ? 'audio' : 'video')}`
        : defaultFolder);

    const baseMeta = (durationSec: number): VideoMeta => ({
      quality,
      channel: info.channel,
      durationSec,
      subtitleMode,
      subtitleLang: subtitleMode === 'none' ? undefined : subtitleLang,
      subtitleDelivery: subtitleMode === 'none' ? undefined : subtitleDelivery,
      embedThumbnail,
    });

    const entries: VideoQueueEntry[] = info.isPlaylist
      ? selectedEpisodes.map((ep) => ({
          url: ep.url,
          fileName: `${sanitizeFileName(ep.title)}_${isAudioOnly ? 'audio' : quality}.${ext}`,
          savePath: folder,
          totalBytes: estimateVideoSizeBytes(ep.durationSec, quality),
          category: isAudioOnly ? 'audio' : 'video',
          videoMeta: baseMeta(ep.durationSec),
        }))
      : [
          {
            url: info.url,
            fileName: `${sanitizeFileName(info.title)}_${isAudioOnly ? 'audio' : quality}.${ext}`,
            savePath: folder,
            totalBytes: estimateVideoSizeBytes(info.durationSec, quality),
            category: isAudioOnly ? 'audio' : 'video',
            videoMeta: baseMeta(info.durationSec),
          },
        ];

    onSubmit({ entries, queueId, startNow });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/45 dark:bg-black/65"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t('addVideoTitle')}
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-lg bg-white dark:bg-[#181b22] border border-slate-300 dark:border-[#2e3545] shadow-2xl overflow-hidden">
        {/* Title bar */}
        <div className="shrink-0 flex items-center justify-between px-4 h-10 bg-[#f3f5f8] dark:bg-[#13161c] border-b border-slate-200 dark:border-[#262b36]">
          <div className="flex items-center gap-2 min-w-0">
            <Clapperboard className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <h2 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
              {t('addVideoTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('cancel')}
            className="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-[#252a35] hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          <div className="px-3 py-2 rounded-md border border-slate-200 dark:border-[#2a303d] bg-[#f8fafc] dark:bg-[#12151b] text-[11px] text-slate-600 dark:text-slate-400">
            {t('addVideoSimNote')}
          </div>

          {/* URL input + Fetch Info button */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="video-url-input"
                className="font-semibold text-slate-700 dark:text-slate-200"
              >
                {t('labelVideoUrl')}
              </label>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  {t('samples')}:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setUrl(VIDEO_PRESETS[0].url);
                    handleFetch(VIDEO_PRESETS[0].url);
                  }}
                  className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
                >
                  {t('sampleVideo')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUrl(VIDEO_PRESETS[1].url);
                    handleFetch(VIDEO_PRESETS[1].url);
                  }}
                  className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
                >
                  {t('sampleArabicVideo')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUrl(VIDEO_PRESETS[2].url);
                    handleFetch(VIDEO_PRESETS[2].url);
                  }}
                  className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
                >
                  {t('samplePlaylist')}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                id="video-url-input"
                type="text"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  setError('');
                }}
                placeholder={t('videoUrlPlaceholder')}
                dir="ltr"
                className="flex-1 h-9 px-2.5 rounded-md font-mono text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 text-start"
              />
              <button
                type="button"
                disabled={loading}
                onClick={() => handleFetch()}
                className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
              >
                {loading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Search className="w-3.5 h-3.5" />
                )}
                <span>{loading ? t('fetchingInfo') : t('fetchInfo')}</span>
              </button>
            </div>

            {error && (
              <div className="flex items-center gap-1.5 text-[11px] text-red-600 dark:text-red-400">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Fetched metadata & configuration */}
          {info && (
            <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-[#262b36]">
              {/* Preview header */}
              <div className="flex flex-col sm:flex-row gap-3">
                <ThumbnailPlaceholder
                  accent={info.thumbnailAccent}
                  tag={info.thumbnailTag}
                  duration={info.durationSec}
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                    {info.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>
                      {t('videoChannel')}:{' '}
                      <strong className="font-medium text-slate-700 dark:text-slate-200">
                        {info.channel}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span className="font-mono tabular-nums bidi-ltr">
                        {formatDuration(info.durationSec)}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Quality selector grid */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {t('videoQuality')}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {t('totalEstimatedSize')}:{' '}
                    <strong className="text-slate-800 dark:text-slate-200 bidi-ltr">
                      {formatBytes(estimatedTotalBytes)}
                    </strong>
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {QUALITIES.map((q) => {
                    const active = quality === q;
                    const refDuration = info.isPlaylist
                      ? info.episodes[0]?.durationSec || 900
                      : info.durationSec;
                    const approx = estimateVideoSizeBytes(refDuration, q);
                    return (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setQuality(q)}
                        className={`flex items-center justify-between px-2.5 h-8 rounded-md border text-[11px] cursor-pointer transition-colors ${
                          active
                            ? 'bg-blue-600 text-white border-blue-600 dark:bg-blue-500 dark:border-blue-500 font-semibold'
                            : 'bg-white dark:bg-[#12151b] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#2c3240] hover:bg-slate-50 dark:hover:bg-[#1e222b]'
                        }`}
                      >
                        <span className="font-mono bidi-ltr">
                          {q === 'audio' ? t('audioOnlyLabel') : q}
                        </span>
                        <span
                          className={`font-mono tabular-nums bidi-ltr ${
                            active ? 'text-blue-100' : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          ~{formatBytes(approx, 0)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Subtitles + Thumbnail Embed */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-200">
                    {t('videoSubtitles')}
                  </label>
                  <select
                    value={subtitleMode}
                    onChange={(e) => setSubtitleMode(e.target.value as SubtitleMode)}
                    className="w-full h-8 px-2 rounded-md text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  >
                    <option value="none">{t('subNone')}</option>
                    <option value="manual">{t('subManual')}</option>
                    <option value="auto">{t('subAuto')}</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-200">
                    {t('subLanguage')}
                  </label>
                  <select
                    value={subtitleLang}
                    disabled={subtitleMode === 'none'}
                    onChange={(e) => setSubtitleLang(e.target.value)}
                    className="w-full h-8 px-2 rounded-md text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 disabled:opacity-45 focus:outline-none focus:border-blue-500"
                  >
                    {SUB_LANGS.map((l) => (
                      <option key={l.code} value={l.code}>
                        {t(l.labelKey)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-200">
                    {t('subDelivery')}
                  </label>
                  <select
                    value={subtitleDelivery}
                    disabled={subtitleMode === 'none'}
                    onChange={(e) =>
                      setSubtitleDelivery(e.target.value as SubtitleDelivery)
                    }
                    className="w-full h-8 px-2 rounded-md text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 disabled:opacity-45 focus:outline-none focus:border-blue-500"
                  >
                    <option value="embed">{t('subEmbed')}</option>
                    <option value="separate">{t('subSeparate')}</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 py-1">
                <span className="text-slate-700 dark:text-slate-200 font-medium">
                  {t('embedThumbnail')}
                </span>
                <ToggleSwitch
                  checked={embedThumbnail}
                  onChange={setEmbedThumbnail}
                  label={t('embedThumbnail')}
                />
              </div>

              {/* Save Folder + Queue */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-200">
                    {t('labelSaveTo')}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={savePath}
                      onChange={(e) => setSavePath(e.target.value)}
                      dir="ltr"
                      className="flex-1 h-8 px-2.5 rounded-md font-mono text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 text-start focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowFolderPicker((v) => !v)}
                      aria-label={t('browse')}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-slate-300 dark:border-[#323846] bg-[#f8fafc] dark:bg-[#1e222b] hover:bg-slate-100 dark:hover:bg-[#252a35] text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {showFolderPicker && (
                    <div className="mt-1 p-1 rounded-md border border-slate-200 dark:border-[#2e3545] bg-white dark:bg-[#1e222b] shadow-lg max-h-28 overflow-y-auto">
                      {FOLDER_PRESETS.map((folder) => (
                        <button
                          key={folder}
                          type="button"
                          onClick={() => {
                            setSavePath(folder);
                            setShowFolderPicker(false);
                          }}
                          dir="ltr"
                          className="w-full text-start px-2 py-1 rounded font-mono text-[11px] text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-500/15 cursor-pointer"
                        >
                          {folder}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-200">
                    {t('labelQueue')}
                  </label>
                  <select
                    value={queueId}
                    onChange={(e) => setQueueId(e.target.value)}
                    className="w-full h-8 px-2 rounded-md text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  >
                    {queues.map((q) => (
                      <option key={q.id} value={q.id}>
                        {getQueueDisplayName(q, t)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Playlist Checklist */}
              {info.isPlaylist && (
                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-[#262b36]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {t('playlistEpisodes', {
                        selected: selectedEpisodes.length,
                        total: info.episodes.length,
                      })}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedEpIds(new Set(info.episodes.map((ep) => ep.id)))
                        }
                        className="inline-flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        <CheckSquare className="w-3 h-3" />
                        <span>{t('selectAll')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedEpIds(new Set())}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 hover:underline cursor-pointer"
                      >
                        <Square className="w-3 h-3" />
                        <span>{t('selectNone')}</span>
                      </button>
                    </div>
                  </div>

                  <div className="max-h-48 overflow-y-auto rounded-md border border-slate-200 dark:border-[#262b36] divide-y divide-slate-100 dark:divide-[#1f242e]">
                    {info.episodes.map((ep) => {
                      const checked = selectedEpIds.has(ep.id);
                      const epBytes = estimateVideoSizeBytes(ep.durationSec, quality);
                      return (
                        <label
                          key={ep.id}
                          className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-slate-50 dark:hover:bg-[#1e222b] cursor-pointer select-none"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleEpisode(ep.id)}
                              className="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer shrink-0"
                            />
                            <span className="text-xs text-slate-800 dark:text-slate-200 truncate">
                              {ep.title}
                            </span>
                          </span>
                          <span className="flex items-center gap-2.5 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                            <span className="bidi-ltr">{formatDuration(ep.durationSec)}</span>
                            <span className="bidi-ltr">~{formatBytes(epBytes, 0)}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-end gap-2 px-4 py-2.5 bg-[#f3f5f8] dark:bg-[#13161c] border-t border-slate-200 dark:border-[#262b36]">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center px-3 h-8 rounded-md border border-slate-300 dark:border-[#323846] bg-white dark:bg-[#1e222b] hover:bg-slate-100 dark:hover:bg-[#252a35] text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer"
          >
            {t('cancel')}
          </button>
          <button
            type="button"
            disabled={!info || targetCount === 0}
            onClick={() => handleQueue(false)}
            className="inline-flex items-center gap-1.5 px-3 h-8 rounded-md border border-blue-200 dark:border-blue-500/40 bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-100 dark:hover:bg-blue-500/25 text-blue-700 dark:text-blue-300 text-xs font-medium cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('queueVideosLater', { count: targetCount })}</span>
          </button>
          <button
            type="button"
            disabled={!info || targetCount === 0}
            onClick={() => handleQueue(true)}
            className="inline-flex items-center gap-1.5 px-3.5 h-8 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
          >
            <Play className="w-3.5 h-3.5 rtl:scale-x-[-1]" />
            <span>{t('queueVideosNow', { count: targetCount })}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
