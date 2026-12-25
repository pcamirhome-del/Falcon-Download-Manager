import {
  FolderOpen,
  Gauge,
  Globe,
  Network,
  Sliders,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { TranslationKey } from '../data/i18n';
import { FOLDER_PRESETS, INITIAL_OPTIONS } from '../data/mockDownloads';
import type { AppOptions, BrowserIntegrationSettings } from '../types/download';
import { ToggleSwitch } from './ToggleSwitch';

type OptionsTab = 'connection' | 'speed' | 'saveTo' | 'browser' | 'general';

interface OptionsModalProps {
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  options: AppOptions;
  onClose: () => void;
  onSave: (next: AppOptions) => void;
}

const SPEED_PRESETS = [
  { label: '1 MB/s', kbps: 1024 },
  { label: '5 MB/s', kbps: 5120 },
  { label: '10 MB/s', kbps: 10240 },
  { label: '25 MB/s', kbps: 25600 },
  { label: '50 MB/s', kbps: 51200 },
];

const BROWSERS: Array<{
  key: Exclude<keyof BrowserIntegrationSettings, 'captureClipboard' | 'fileTypes'>;
  name: string;
  version: string;
}> = [
  { key: 'chrome', name: 'Google Chrome', version: 'Manifest V3' },
  { key: 'edge', name: 'Microsoft Edge', version: 'Chromium' },
  { key: 'firefox', name: 'Mozilla Firefox', version: 'WebExtension' },
  { key: 'brave', name: 'Brave Browser', version: 'Chromium' },
  { key: 'opera', name: 'Opera', version: 'Chromium' },
];

export function OptionsModal({ t, options, onClose, onSave }: OptionsModalProps) {
  const [tab, setTab] = useState<OptionsTab>('connection');
  const [draft, setDraft] = useState<AppOptions>(() => ({
    ...options,
    browser: { ...options.browser },
  }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const tabs: Array<{ id: OptionsTab; labelKey: TranslationKey; icon: typeof Network }> = [
    { id: 'connection', labelKey: 'optTabConnection', icon: Network },
    { id: 'speed', labelKey: 'optTabSpeed', icon: Gauge },
    { id: 'saveTo', labelKey: 'optTabSaveTo', icon: FolderOpen },
    { id: 'browser', labelKey: 'optTabBrowser', icon: Globe },
    { id: 'general', labelKey: 'optTabGeneral', icon: Sliders },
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
            className="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-[#252a35] hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 flex flex-col sm:flex-row min-h-0 overflow-hidden">
          {/* Vertical tabs */}
          <nav className="sm:w-44 shrink-0 flex sm:flex-col gap-0.5 p-2 bg-[#f6f7f9] dark:bg-[#14171e] border-b sm:border-b-0 sm:border-e border-slate-200 dark:border-[#262b36] overflow-x-auto">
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

          {/* Content panel */}
          <div className="flex-1 overflow-y-auto p-4 text-xs space-y-4">
            {tab === 'connection' && (
              <>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-slate-700 dark:text-slate-200">
                      {t('defaultMaxConn')}
                    </label>
                    <span className="font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-400">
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
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t('connectionsHint')}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200 dark:border-[#262b36]">
                  <div className="space-y-1">
                    <label className="block font-semibold text-slate-700 dark:text-slate-200">
                      {t('maxConcurrentDownloads')}
                    </label>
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
                      className="w-28 h-8 px-2.5 rounded-md font-mono text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block font-semibold text-slate-700 dark:text-slate-200">
                      {t('connectionTimeout')}
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={180}
                      value={draft.connectionTimeoutSec}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          connectionTimeoutSec: Math.max(
                            5,
                            Math.min(180, Number(e.target.value) || 30),
                          ),
                        })
                      }
                      className="w-28 h-8 px-2.5 rounded-md font-mono text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block font-semibold text-slate-700 dark:text-slate-200">
                      {t('retryCount')}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={99}
                      value={draft.retryCount}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          retryCount: Math.max(0, Math.min(99, Number(e.target.value) || 0)),
                        })
                      }
                      className="w-28 h-8 px-2.5 rounded-md font-mono text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </>
            )}

            {tab === 'speed' && (
              <>
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-[#262b36]">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {t('enableSpeedLimit')}
                  </span>
                  <ToggleSwitch
                    checked={draft.speedLimitEnabled}
                    onChange={(v) => setDraft({ ...draft, speedLimitEnabled: v })}
                    label={t('enableSpeedLimit')}
                  />
                </div>

                <div
                  className={`space-y-3 transition-opacity ${
                    draft.speedLimitEnabled ? 'opacity-100' : 'opacity-50'
                  }`}
                >
                  <div className="space-y-1">
                    <label className="block font-semibold text-slate-700 dark:text-slate-200">
                      {t('maxSpeedLabel')}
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
                      className="w-40 h-8 px-2.5 rounded-md font-mono text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      {t('speedPresets')}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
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
                          className={`px-2.5 h-7 rounded-md font-mono text-[11px] border cursor-pointer transition-colors ${
                            draft.speedLimitEnabled && draft.speedLimitKbps === preset.kbps
                              ? 'bg-blue-600 text-white border-blue-600 dark:bg-blue-500 dark:border-blue-500'
                              : 'bg-white dark:bg-[#12151b] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-[#323846] hover:bg-slate-100 dark:hover:bg-[#232833]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, speedLimitEnabled: false })}
                        className={`px-2.5 h-7 rounded-md text-[11px] border cursor-pointer transition-colors ${
                          !draft.speedLimitEnabled
                            ? 'bg-slate-800 text-white border-slate-800 dark:bg-slate-200 dark:text-slate-900 dark:border-slate-200'
                            : 'bg-white dark:bg-[#12151b] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-[#323846] hover:bg-slate-100 dark:hover:bg-[#232833]'
                        }`}
                      >
                        {t('unlimited')}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            {tab === 'saveTo' && (
              <>
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-200">
                    {t('defaultDownloadFolder')}
                  </label>
                  <input
                    type="text"
                    value={draft.defaultFolder}
                    onChange={(e) => setDraft({ ...draft, defaultFolder: e.target.value })}
                    dir="ltr"
                    className="w-full h-8 px-2.5 rounded-md font-mono text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 text-start"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {FOLDER_PRESETS.slice(0, 3).map((folder) => (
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

                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-200">
                    {t('tempFolder')}
                  </label>
                  <input
                    type="text"
                    value={draft.tempFolder}
                    onChange={(e) => setDraft({ ...draft, tempFolder: e.target.value })}
                    dir="ltr"
                    className="w-full h-8 px-2.5 rounded-md font-mono text-xs bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 text-start"
                  />
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-[#262b36]">
                  <div className="flex items-center justify-between gap-3">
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
                      {t('askBeforeOverwrite')}
                    </span>
                    <ToggleSwitch
                      checked={draft.askBeforeOverwrite}
                      onChange={(v) => setDraft({ ...draft, askBeforeOverwrite: v })}
                      label={t('askBeforeOverwrite')}
                    />
                  </div>
                </div>
              </>
            )}

            {tab === 'browser' && (
              <>
                <div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100">
                    {t('browserCaptureTitle')}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {t('browserCaptureDesc')}
                  </p>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-[#262b36] rounded-md border border-slate-200 dark:border-[#262b36]">
                  {BROWSERS.map((b) => (
                    <div
                      key={b.key}
                      className="flex items-center justify-between gap-3 px-3 py-2.5"
                    >
                      <div>
                        <div className="font-medium text-slate-800 dark:text-slate-100">
                          {b.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {b.version}
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={draft.browser[b.key]}
                        onChange={(v) =>
                          setDraft({
                            ...draft,
                            browser: { ...draft.browser, [b.key]: v },
                          })
                        }
                        label={b.name}
                      />
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-slate-700 dark:text-slate-200">
                    {t('captureClipboard')}
                  </span>
                  <ToggleSwitch
                    checked={draft.browser.captureClipboard}
                    onChange={(v) =>
                      setDraft({
                        ...draft,
                        browser: { ...draft.browser, captureClipboard: v },
                      })
                    }
                    label={t('captureClipboard')}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-200">
                    {t('autoCaptureTypes')}
                  </label>
                  <textarea
                    rows={2}
                    value={draft.browser.fileTypes}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        browser: { ...draft.browser, fileTypes: e.target.value },
                      })
                    }
                    dir="ltr"
                    className="w-full p-2 rounded-md font-mono text-[11px] bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 text-start resize-none"
                  />
                </div>
              </>
            )}

            {tab === 'general' && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-700 dark:text-slate-200">
                    {t('generalStartup')}
                  </span>
                  <ToggleSwitch
                    checked={draft.launchOnStartup}
                    onChange={(v) => setDraft({ ...draft, launchOnStartup: v })}
                    label={t('generalStartup')}
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-700 dark:text-slate-200">
                    {t('generalSound')}
                  </span>
                  <ToggleSwitch
                    checked={draft.playSoundOnComplete}
                    onChange={(v) => setDraft({ ...draft, playSoundOnComplete: v })}
                    label={t('generalSound')}
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-700 dark:text-slate-200">
                    {t('generalNotification')}
                  </span>
                  <ToggleSwitch
                    checked={draft.showNotificationOnComplete}
                    onChange={(v) => setDraft({ ...draft, showNotificationOnComplete: v })}
                    label={t('generalNotification')}
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-700 dark:text-slate-200">
                    {t('generalConfirmDelete')}
                  </span>
                  <ToggleSwitch
                    checked={draft.confirmBeforeDeleteActive}
                    onChange={(v) => setDraft({ ...draft, confirmBeforeDeleteActive: v })}
                    label={t('generalConfirmDelete')}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-2.5 bg-[#f3f5f8] dark:bg-[#13161c] border-t border-slate-200 dark:border-[#262b36]">
          <button
            type="button"
            onClick={() =>
              setDraft({
                ...INITIAL_OPTIONS,
                browser: { ...INITIAL_OPTIONS.browser },
              })
            }
            className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            {t('resetDefaults')}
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
