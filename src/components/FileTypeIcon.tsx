import {
  FileArchive,
  FileAudio,
  FileBox,
  FileText,
  Film,
  Magnet,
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
  torrents: {
    icon: Magnet,
    bg: 'bg-emerald-500/12 dark:bg-emerald-400/15',
    color: 'text-emerald-700 dark:text-emerald-400',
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
