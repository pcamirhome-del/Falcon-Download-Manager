import {
  File,
  FileArchive,
  FileAudio,
  FileBox,
  FileText,
  Film,
} from 'lucide-react';
import type { DownloadCategory } from '../types/download';

interface FileTypeIconProps {
  category: DownloadCategory;
  size?: 'sm' | 'md' | 'lg';
}

const STYLE_MAP: Record<
  DownloadCategory,
  { icon: typeof Film; bg: string; color: string }
> = {
  video: {
    icon: Film,
    bg: 'bg-rose-500/12 dark:bg-rose-400/15',
    color: 'text-rose-600 dark:text-rose-400',
  },
  audio: {
    icon: FileAudio,
    bg: 'bg-violet-500/12 dark:bg-violet-400/15',
    color: 'text-violet-600 dark:text-violet-400',
  },
  compressed: {
    icon: FileArchive,
    bg: 'bg-amber-500/15 dark:bg-amber-400/15',
    color: 'text-amber-700 dark:text-amber-400',
  },
  programs: {
    icon: FileBox,
    bg: 'bg-blue-500/12 dark:bg-blue-400/15',
    color: 'text-blue-600 dark:text-blue-400',
  },
  documents: {
    icon: FileText,
    bg: 'bg-sky-500/12 dark:bg-sky-400/15',
    color: 'text-sky-700 dark:text-sky-400',
  },
  other: {
    icon: File,
    bg: 'bg-slate-500/12 dark:bg-slate-400/15',
    color: 'text-slate-600 dark:text-slate-400',
  },
};

export function FileTypeIcon({ category, size = 'sm' }: FileTypeIconProps) {
  const { icon: Icon, bg, color } = STYLE_MAP[category];
  const dim =
    size === 'lg'
      ? 'w-9 h-9 rounded-md'
      : size === 'md'
        ? 'w-7 h-7 rounded'
        : 'w-6 h-6 rounded';
  const iconSize = size === 'lg' ? 'w-5 h-5' : size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 ${dim} ${bg} ${color}`}
      aria-hidden="true"
    >
      <Icon className={iconSize} strokeWidth={2} />
    </span>
  );
}

/** Crisp geometric Falcon emblem SVG mark */
export function FalconLogo({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M3 10.5L13.5 4L11.2 9.5L21 8L11.8 14.5L13.8 20L6.5 14.2L3 10.5Z"
        fill="currentColor"
      />
      <path
        d="M12 14.5L16.5 19.5L12.5 18L12 14.5Z"
        fill="currentColor"
        opacity="0.6"
      />
    </svg>
  );
}
