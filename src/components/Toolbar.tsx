import {
  CalendarClock,
  Clapperboard,
  Gauge,
  Languages,
  Link2,
  Menu,
  Moon,
  Pause,
  Play,
  Plus,
  Puzzle,
  Settings,
  Sun,
  Trash2,
} from 'lucide-react';
import type { TranslationKey } from '../data/i18n';
import type { Locale, Theme } from '../types/download';
import { FalconLogo } from './FileTypeIcon';

interface ToolbarProps {
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  locale: Locale;
  theme: Theme;
  canResume: boolean;
  canPause: boolean;
  canDelete: boolean;
  speedLimitEnabled: boolean;
  speedLimitLabel: string;
  extensionConnected: boolean;
  grabberCount: number;
  onAddUrl: () => void;
  onAddVideo: () => void;
  onResume: () => void;
  onPause: () => void;
  onDelete: () => void;
  onOpenScheduler: () => void;
  onOpenOptions: () => void;
  onOpenLinkGrabber: () => void;
  onToggleExtensionPopup: () => void;
  onToggleSpeedLimit: () => void;
  onToggleTheme: () => void;
  onToggleLocale: () => void;
  onToggleSidebar: () => void;
}

export function Toolbar({
  t,
  theme,
  canResume,
  canPause,
  canDelete,
  speedLimitEnabled,
  speedLimitLabel,
  extensionConnected,
  grabberCount,
  onAddUrl,
  onAddVideo,
  onResume,
  onPause,
  onDelete,
  onOpenScheduler,
  onOpenOptions,
  onOpenLinkGrabber,
  onToggleExtensionPopup,
  onToggleSpeedLimit,
  onToggleTheme,
  onToggleLocale,
  onToggleSidebar,
}: ToolbarProps) {
  return (
    <header className="shrink-0 bg-[#f6f7f9] dark:bg-[#161920] border-b border-slate-200 dark:border-[#262b36] select-none">
      <div className="flex items-center justify-between gap-2 px-3 h-14 overflow-x-auto">
        {/* Start side: Brand + Primary Actions */}
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer"
            aria-label={t('menu')}
          >
            <Menu className="w-4 h-4" />
          </button>

          {/* Falcon Brand Mark */}
          <div className="flex items-center gap-2 pe-3 me-1.5 border-e border-slate-200 dark:border-[#262b36] shrink-0">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-blue-600 text-white shrink-0">
              <FalconLogo className="w-4 h-4 rtl:scale-x-[-1]" />
            </span>
            <span className="text-[14px] font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              {t('appShortName')}
            </span>
          </div>

          {/* Add URL */}
          <button
            type="button"
            onClick={onAddUrl}
            className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-md bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-[#161920]"
          >
            <Plus className="w-4 h-4 shrink-0" strokeWidth={2.3} />
            <span>{t('addUrl')}</span>
          </button>

          {/* Add Video */}
          <button
            type="button"
            onClick={onAddVideo}
            className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-md bg-white dark:bg-[#1e222b] hover:bg-slate-100 dark:hover:bg-[#252a35] border border-slate-200 dark:border-[#2c3240] text-slate-800 dark:text-slate-100 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Clapperboard className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{t('addVideo')}</span>
          </button>

          <span className="w-px h-6 bg-slate-200 dark:bg-[#2a303c] mx-1 shrink-0" aria-hidden="true" />

          {/* Transfer controls */}
          <button
            type="button"
            onClick={onResume}
            disabled={!canResume}
            className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-md text-[13px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/75 dark:hover:bg-[#232833] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Play className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 rtl:scale-x-[-1]" />
            <span>{t('resume')}</span>
          </button>

          <button
            type="button"
            onClick={onPause}
            disabled={!canPause}
            className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-md text-[13px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/75 dark:hover:bg-[#232833] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Pause className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>{t('pause')}</span>
          </button>

          <button
            type="button"
            onClick={onDelete}
            disabled={!canDelete}
            className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-md text-[13px] font-medium text-slate-700 dark:text-slate-200 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-500/12 dark:hover:text-red-300 disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>{t('delete')}</span>
          </button>

          <span className="w-px h-6 bg-slate-200 dark:bg-[#2a303c] mx-1 shrink-0" aria-hidden="true" />

          {/* Scheduler & Options */}
          <button
            type="button"
            onClick={onOpenScheduler}
            className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-md text-[13px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/75 dark:hover:bg-[#232833] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <CalendarClock className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
            <span>{t('scheduler')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenOptions}
            className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-md text-[13px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/75 dark:hover:bg-[#232833] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Settings className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
            <span>{t('options')}</span>
          </button>
        </div>

        {/* End side: Simulated browser tools, Speed limit, Language, Theme */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenLinkGrabber}
            title={t('linkGrabber')}
            className="hidden xl:inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md bg-white dark:bg-[#1e222b] border border-slate-200 dark:border-[#2c3240] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#252a35] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Link2 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
            <span>{t('linkGrabber')}</span>
            <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400 bidi-ltr">
              ({grabberCount})
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleExtensionPopup}
            title={t('extensionPopup')}
            className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md bg-white dark:bg-[#1e222b] border border-slate-200 dark:border-[#2c3240] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#252a35] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Puzzle
              className={`w-3.5 h-3.5 shrink-0 ${
                extensionConnected
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
            />
            <span className="hidden md:inline">{t('extensionPopup')}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSpeedLimit}
            title={speedLimitEnabled ? t('speedLimitOn') : t('speedLimitOff')}
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              speedLimitEnabled
                ? 'bg-amber-50 dark:bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                : 'bg-white dark:bg-[#1e222b] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#2c3240] hover:bg-slate-100 dark:hover:bg-[#252a35]'
            }`}
          >
            <Gauge className="w-3.5 h-3.5 shrink-0" />
            <span className="font-mono tabular-nums bidi-ltr">{speedLimitLabel}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLocale}
            title={t('switchLanguage')}
            className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md bg-white dark:bg-[#1e222b] border border-slate-200 dark:border-[#2c3240] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#252a35] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Languages className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
            <span>{t('langBadge')}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? t('lightMode') : t('darkMode')}
            aria-label={theme === 'dark' ? t('lightMode') : t('darkMode')}
            className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-white dark:bg-[#1e222b] border border-slate-200 dark:border-[#2c3240] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#252a35] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
