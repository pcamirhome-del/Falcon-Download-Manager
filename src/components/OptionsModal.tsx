import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  Globe,
  Link2,
  Puzzle,
  RefreshCw,
  RotateCcw,
  Sliders,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { TranslationKey } from '../data/i18n';
import { FOLDER_PRESETS } from '../data/mockDownloads';
import type { AppOptions } from '../types/download';
import { generatePairingToken } from '../utils/formatters';
import { ToggleSwitch } from './ToggleSwitch';

type OptionsTab = 'general' | 'browser' | 'tools';

interface OptionsModalProps {
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  options: AppOptions;
  initialTab?: OptionsTab;
  onClose: () => void;
  onSave: (next: AppOptions) => void;
  onCopyToken: (token: string) => void;
  onOpenExtensionPopup: () => void;
  onOpenLinkGrabber: () => void;
  onStartYtdlpDownload: () => void;
  onSimulateYtdlpMissing: () => void;
  onCheckFfmpeg: () => void;
  onResetDemoData: () => void;
}

const SPEED_PRESETS = [
  { label: '2 MB/s', kbps: 2048 },
  { label: '5 MB/s', kbps: 5120 },
  { label: '10 MB/s', kbps: 10240 },
  { label: '20 MB/s', kbps: 20480 },
  { label: '50 MB/s', kbps: 51200 },
];

export function OptionsModal({
  t,
  options,
  initialTab = 'general',
  onClose,
  onSave,
  onCopyToken,
  onOpenExtensionPopup,
  onOpenLinkGrabber,
  onStartYtdlpDownload,
  onSimulateYtdlpMissing,
  onCheckFfmpeg,
  onResetDemoData,
}: OptionsModalProps) {
  const [tab, setTab] = useState<OptionsTab>(initialTab);
  const [draft, setDraft] = useState<AppOptions>(() => ({
    ...options,
    browser: { ...options.browser },
    tools: { ...options.tools },
  }));

  // Keep live tools download progress synced into modal while open
  useEffect(() => {
    setDraft((prev) => ({
      ...prev,
      tools: { ...options.tools },
    }));
  }, [options.tools]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const tokenMatches =
    draft.browser.extensionToken.trim() === draft.browser.token.trim();

  const tabs: Array<{ id: OptionsTab; labelKey: TranslationKey; icon: typeof Sliders }> = [
    { id: 'general', labelKey: 'optTabGeneral', icon: Sliders },
    { id: 'browser', labelKey: 'optTabBrowser', icon: Globe },
    { id: 'tools', labelKey: 'optTabTools', icon: Wrench },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/45 dark:bg-black/65"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t('optionsTitle')}
    >
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-lg bg-white dark:bg-[#181b22] border border-slate-300 dark:border-[#2e3545] shadow-2xl overflow-hidden">
        {/* Title bar */}
        <div className="shrink-0 flex items-center justify-between px-4 h-10 bg-[#f3f5f8] dark:bg-[#13161c] border-b border-slate-200 dark:border-[#262b36]">
          <h2 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
            {t('optionsTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('cancel')}
            className="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-[#252a35] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 flex flex-col sm:flex-row min-h-0 overflow-hidden">
          <nav className="sm:w-52 shrink-0 flex sm:flex-col gap-0.5 p-2 bg-[#f6f7f9] dark:bg-[#14171e] border-b sm:border-b-0 sm:border-e border-slate-200 dark:border-[#262b36] overflow-x-auto">
            {tabs.map(({ id, labelKey, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`flex items-center gap-2 px-2.5 h-8 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-blue-600/12 dark:bg-blue-500/18 text-blue-700 dark:text-blue-300 font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/65 dark:hover:bg-[#1f242e]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{t(labelKey)}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex-1 overflow-y-auto p-4 text-xs space-y-4">
            {tab === 'general' && (
              <>
                {/* Default connections */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-slate-700 dark:text-slate-200">
                      {t('defaultMaxConn')}
                    </label>
                    <span className="font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-400 bidi-ltr">
                      {draft.defaultConnections}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={32}
                    value={draft.defaultConnections}
                    onChange={(e) =>
                      setDraft({ ...draft, defaultConnections: Number(e.target.value) })
                    }
                    className="win-slider w-full bg-slate-200 dark:bg-[#2a303d]"
                  />
                </div>

                {/* Max concurrent */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-[#262b36]">
                  <div>
                    <div className="font-semibold text-slate-700 dark:text-slate-200">
                      {t('maxConcurrentDownloads')}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {t('maxConcurrentHint')}
                    </div>
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={draft.maxConcurrentDownloads}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        maxConcurrentDownloads: Math.max(
                          1,
                          Math.min(10, Number(e.target.value) || 1),
                        ),
                      })
                    }
                    className="w-20 h-8 px-2.5 rounded-md font-mono text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Speed limit */}
                <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-[#262b36]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {t('enableSpeedLimit')}
                    </span>
                    <ToggleSwitch
                      checked={draft.speedLimitEnabled}
                      onChange={(v) => setDraft({ ...draft, speedLimitEnabled: v })}
                      label={t('enableSpeedLimit')}
                    />
                  </div>
                  <div className={draft.speedLimitEnabled ? '' : 'opacity-50'}>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="text-slate-600 dark:text-slate-400">
                        {t('maxSpeedLabel')}:
                      </label>
                      <input
                        type="number"
                        min={128}
                        max={204800}
                        step={256}
                        disabled={!draft.speedLimitEnabled}
                        value={draft.speedLimitKbps}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            speedLimitKbps: Math.max(128, Number(e.target.value) || 128),
                          })
                        }
                        className="w-32 h-8 px-2.5 rounded-md font-mono text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {SPEED_PRESETS.map((preset) => (
                        <button
                          key={preset.kbps}
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              speedLimitEnabled: true,
                              speedLimitKbps: preset.kbps,
                            })
                          }
                          className={`px-2 h-7 rounded-md font-mono text-[11px] border cursor-pointer bidi-ltr ${
                            draft.speedLimitEnabled && draft.speedLimitKbps === preset.kbps
                              ? 'bg-blue-600 text-white border-blue-600 dark:bg-blue-500 dark:border-blue-500'
                              : 'bg-white dark:bg-[#12151b] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-[#323846] hover:bg-slate-100 dark:hover:bg-[#232833]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Folder & toggles */}
                <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-[#262b36]">
                  <div className="space-y-1">
                    <label className="block font-semibold text-slate-700 dark:text-slate-200">
                      {t('defaultDownloadFolder')}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={draft.defaultFolder}
                      onChange={(e) =>
                        setDraft({ ...draft, defaultFolder: e.target.value })
                      }
                      className="w-full h-8 px-2.5 rounded-md font-mono text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 text-start focus:outline-none focus:border-blue-500"
                    />
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      {FOLDER_PRESETS.slice(0, 2).map((folder) => (
                        <button
                          key={folder}
                          type="button"
                          dir="ltr"
                          onClick={() => setDraft({ ...draft, defaultFolder: folder })}
                          className="text-[11px] font-mono text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          {folder}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="text-slate-700 dark:text-slate-200">
                      {t('organizeByCategory')}
                    </span>
                    <ToggleSwitch
                      checked={draft.organizeByCategory}
                      onChange={(v) => setDraft({ ...draft, organizeByCategory: v })}
                      label={t('organizeByCategory')}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-700 dark:text-slate-200">
                      {t('confirmBeforeDelete')}
                    </span>
                    <ToggleSwitch
                      checked={draft.confirmBeforeDelete}
                      onChange={(v) => setDraft({ ...draft, confirmBeforeDelete: v })}
                      label={t('confirmBeforeDelete')}
                    />
                  </div>
                </div>
              </>
            )}

            {tab === 'browser' && (
              <>
                <div className="px-3 py-2 rounded-md border border-slate-200 dark:border-[#2a303d] bg-[#f8fafc] dark:bg-[#12151b] text-[11px] text-slate-600 dark:text-slate-400">
                  {t('browserSimDisclaimer')}
                </div>

                <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-[#262b36]">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {t('enableCapture')}
                  </span>
                  <ToggleSwitch
                    checked={draft.browser.enabled}
                    onChange={(v) =>
                      setDraft({
                        ...draft,
                        browser: { ...draft.browser, enabled: v },
                      })
                    }
                    label={t('enableCapture')}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block font-semibold text-slate-700 dark:text-slate-200">
                      {t('localPort')}
                    </label>
                    <input
                      type="number"
                      min={1024}
                      max={65535}
                      dir="ltr"
                      value={draft.browser.port}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          browser: {
                            ...draft.browser,
                            port: Math.max(1024, Math.min(65535, Number(e.target.value) || 17321)),
                          },
                        })
                      }
                      className="w-full h-8 px-2.5 rounded-md font-mono text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 text-start focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="block font-semibold text-slate-700 dark:text-slate-200">
                      {t('bridgeStatus')}
                    </span>
                    <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-slate-200 dark:border-[#2a303d] bg-[#fafbfc] dark:bg-[#12151b]">
                      {!draft.browser.enabled ? (
                        <>
                          <XCircle className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-slate-600 dark:text-slate-400">
                            {t('bridgeDisconnected')}
                          </span>
                        </>
                      ) : !tokenMatches ? (
                        <>
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          <span className="text-amber-700 dark:text-amber-400">
                            {t('bridgeMismatch')}
                          </span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                            {t('bridgeConnected')}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Pairing token */}
                <div className="space-y-1.5">
                  <label className="block font-semibold text-slate-700 dark:text-slate-200">
                    {t('pairingToken')}
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      dir="ltr"
                      value={draft.browser.token}
                      className="flex-1 min-w-[160px] h-8 px-2.5 rounded-md font-mono text-xs bg-[#f3f5f8] dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 text-start"
                    />
                    <button
                      type="button"
                      onClick={() => onCopyToken(draft.browser.token)}
                      className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md border border-slate-300 dark:border-[#323846] bg-white dark:bg-[#1e222b] hover:bg-slate-100 dark:hover:bg-[#252a35] text-slate-700 dark:text-slate-200 font-medium cursor-pointer whitespace-nowrap"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{t('copyToken')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nextToken = generatePairingToken();
                        setDraft({
                          ...draft,
                          browser: {
                            ...draft.browser,
                            token: nextToken,
                            extensionToken: nextToken,
                          },
                        });
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md border border-slate-300 dark:border-[#323846] bg-white dark:bg-[#1e222b] hover:bg-slate-100 dark:hover:bg-[#252a35] text-slate-700 dark:text-slate-200 font-medium cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{t('regenerateToken')}</span>
                    </button>
                  </div>
                </div>

                {/* Launch simulated UI tools */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-200 dark:border-[#262b36]">
                  <button
                    type="button"
                    onClick={() => {
                      onSave(draft);
                      onClose();
                      onOpenExtensionPopup();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 h-8 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-medium cursor-pointer"
                  >
                    <Puzzle className="w-3.5 h-3.5" />
                    <span>{t('openExtensionPopup')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSave(draft);
                      onClose();
                      onOpenLinkGrabber();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 h-8 rounded-md border border-slate-300 dark:border-[#323846] bg-white dark:bg-[#1e222b] hover:bg-slate-100 dark:hover:bg-[#252a35] text-slate-800 dark:text-slate-200 font-medium cursor-pointer"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>{t('openLinkGrabber')}</span>
                  </button>
                </div>
              </>
            )}

            {tab === 'tools' && (
              <>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t('toolsIntro')}
                </p>

                {/* yt-dlp */}
                <div className="rounded-md border border-slate-200 dark:border-[#2a303d] bg-[#fafbfc] dark:bg-[#14171e] p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 font-mono bidi-ltr">
                        yt-dlp
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px]">
                        {draft.tools.ytdlpInstalled ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{t('toolFound')}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>{t('toolMissing')}</span>
                          </span>
                        )}
                        {draft.tools.ytdlpInstalled && (
                          <span className="text-slate-500 dark:text-slate-400 font-mono bidi-ltr">
                            {draft.tools.ytdlpVersion}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {!draft.tools.ytdlpInstalled ? (
                        <button
                          type="button"
                          disabled={draft.tools.ytdlpDownloading}
                          onClick={onStartYtdlpDownload}
                          className="inline-flex items-center gap-1.5 px-3 h-8 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{t('downloadYtdlp')}</span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={draft.tools.ytdlpDownloading}
                            onClick={onStartYtdlpDownload}
                            className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-md border border-slate-300 dark:border-[#323846] bg-white dark:bg-[#1e222b] text-slate-700 dark:text-slate-200 text-[11px] font-medium hover:bg-slate-100 dark:hover:bg-[#252a35] cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>{t('updateYtdlp')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={onSimulateYtdlpMissing}
                            className="px-2 h-7 rounded-md text-[11px] text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                          >
                            {t('simulateMissing')}
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {draft.tools.ytdlpDownloading && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                        <span>{t('downloadingTool', { tool: 'yt-dlp' })}</span>
                        <span className="font-mono tabular-nums bidi-ltr">
                          {Math.round(draft.tools.ytdlpProgress ?? 0)}%
                        </span>
                      </div>
                      <div className="h-2 rounded-sm bg-slate-200 dark:bg-[#252a35] overflow-hidden">
                        <div
                          className="h-full bg-blue-600 dark:bg-blue-500 transition-[width] duration-200"
                          style={{ width: `${draft.tools.ytdlpProgress ?? 0}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* ffmpeg */}
                <div className="rounded-md border border-slate-200 dark:border-[#2a303d] bg-[#fafbfc] dark:bg-[#14171e] p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 font-mono bidi-ltr">
                      ffmpeg
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{t('toolFound')}</span>
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 font-mono bidi-ltr">
                        {draft.tools.ffmpegVersion}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onCheckFfmpeg}
                    className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-md border border-slate-300 dark:border-[#323846] bg-white dark:bg-[#1e222b] text-slate-700 dark:text-slate-200 text-[11px] font-medium hover:bg-slate-100 dark:hover:bg-[#252a35] cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>{t('checkFfmpeg')}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-2.5 bg-[#f3f5f8] dark:bg-[#13161c] border-t border-slate-200 dark:border-[#262b36]">
          <button
            type="button"
            onClick={onResetDemoData}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t('resetDemoData')}</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center px-3 h-8 rounded-md border border-slate-300 dark:border-[#323846] bg-white dark:bg-[#1e222b] hover:bg-slate-100 dark:hover:bg-[#252a35] text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(draft);
                onClose();
              }}
              className="inline-flex items-center px-4 h-8 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
            >
              {t('save')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
