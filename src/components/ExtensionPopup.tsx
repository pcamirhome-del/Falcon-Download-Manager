import {
  AlertTriangle,
  CheckCircle2,
  Link2,
  Puzzle,
  RefreshCw,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { TranslationKey } from '../data/i18n';
import type { BrowserIntegrationSettings } from '../types/download';
import { ToggleSwitch } from './ToggleSwitch';

interface ExtensionPopupProps {
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  browser: BrowserIntegrationSettings;
  onUpdateBrowser: (patch: Partial<BrowserIntegrationSettings>) => void;
  onGrabPageLinks: () => void;
  onOpenLinkGrabber: () => void;
  onClose: () => void;
}

export function ExtensionPopup({
  t,
  browser,
  onUpdateBrowser,
  onGrabPageLinks,
  onOpenLinkGrabber,
  onClose,
}: ExtensionPopupProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const tokenMatches = browser.extensionToken.trim() === browser.token.trim();
  const isConnected = browser.enabled && tokenMatches;

  return (
    <div
      ref={ref}
      className="fixed top-14 end-3 z-50 w-80 max-w-[calc(100vw-24px)] rounded-lg bg-white dark:bg-[#181b22] border border-slate-300 dark:border-[#2e3545] shadow-2xl overflow-hidden text-xs"
      role="dialog"
      aria-label={t('extPopupTitle')}
    >
      {/* Extension header */}
      <div className="flex items-center justify-between px-3.5 h-10 bg-[#f3f5f8] dark:bg-[#13161c] border-b border-slate-200 dark:border-[#262b36]">
        <div className="flex items-center gap-2 min-w-0">
          <Puzzle className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
            {t('extPopupTitle')}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('btnClose')}
          className="inline-flex items-center justify-center w-6 h-6 rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-[#252a35] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="p-3.5 space-y-3">
        {/* Simulation notice */}
        <div className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-[#2a303d] bg-[#f8fafc] dark:bg-[#12151b] text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
          {t('browserSimDisclaimer')}
        </div>

        {/* Status row */}
        <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-[#232833]">
          <span className="text-slate-600 dark:text-slate-400">{t('bridgeStatus')}</span>
          {!browser.enabled ? (
            <span className="inline-flex items-center gap-1 font-medium text-slate-500 dark:text-slate-400">
              <XCircle className="w-3.5 h-3.5" />
              <span>{t('bridgeDisconnected')}</span>
            </span>
          ) : !tokenMatches ? (
            <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{t('bridgeMismatch')}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{t('bridgeConnected')}</span>
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="text-slate-500 dark:text-slate-400">{t('localPort')}</span>
          <span className="font-mono text-slate-800 dark:text-slate-200 bidi-ltr">
            127.0.0.1:{browser.port}
          </span>
        </div>

        {/* Capture toggle */}
        <div className="flex items-center justify-between gap-2 py-1">
          <span className="font-medium text-slate-800 dark:text-slate-200">
            {t('extCaptureToggle')}
          </span>
          <ToggleSwitch
            checked={browser.extensionCaptureEnabled}
            disabled={!isConnected}
            onChange={(v) => onUpdateBrowser({ extensionCaptureEnabled: v })}
            label={t('extCaptureToggle')}
          />
        </div>

        {/* Extension token input */}
        <div className="space-y-1">
          <label className="block font-medium text-slate-700 dark:text-slate-300">
            {t('extTokenInput')}
          </label>
          <input
            type="text"
            dir="ltr"
            value={browser.extensionToken}
            onChange={(e) => onUpdateBrowser({ extensionToken: e.target.value })}
            className="w-full h-8 px-2.5 rounded-md font-mono text-[11px] bg-white dark:bg-[#12151b] border border-slate-300 dark:border-[#323846] text-slate-900 dark:text-slate-100 text-start focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-1.5 pt-1">
          <button
            type="button"
            disabled={!isConnected}
            onClick={onGrabPageLinks}
            className="w-full inline-flex items-center justify-center gap-1.5 h-8 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white font-medium cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t('extCapturePage')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenLinkGrabber();
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 h-8 rounded-md border border-slate-300 dark:border-[#323846] bg-white dark:bg-[#1e222b] hover:bg-slate-100 dark:hover:bg-[#252a35] text-slate-800 dark:text-slate-200 font-medium cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>{t('openLinkGrabber')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
