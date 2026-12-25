import type { DownloadQueue, Locale } from '../types/download';

export type QueueLiveState = 'active' | 'waiting' | 'disabled';

function parseMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number.parseInt(hStr || '0', 10);
  const m = Number.parseInt(mStr || '0', 10);
  return Math.max(0, Math.min(23, Number.isFinite(h) ? h : 0)) * 60 +
    Math.max(0, Math.min(59, Number.isFinite(m) ? m : 0));
}

export function isOvernightWindow(startTime: string, stopTime: string): boolean {
  return parseMinutes(startTime) > parseMinutes(stopTime);
}

/**
 * Returns whether the given timestamp falls inside the queue's scheduled window.
 * Properly handles overnight windows like 23:00–06:00 (where stop <= start means
 * the window starts on a selected day and continues past midnight into the next day).
 */
export function isWithinScheduleWindow(queue: DownloadQueue, now = new Date()): boolean {
  if (!queue.enabled) return false;
  if (queue.isMain) return true;
  if (queue.days.length === 0) return false;

  const startMin = parseMinutes(queue.startTime);
  const stopMin = parseMinutes(queue.stopTime);
  const curMin = now.getHours() * 60 + now.getMinutes();
  const today = now.getDay();
  const yesterday = (today + 6) % 7;

  if (startMin === stopMin) {
    // 24-hour window on enabled days
    return queue.days.includes(today);
  }

  if (startMin < stopMin) {
    // Same-day window (e.g. 09:00–17:00)
    return queue.days.includes(today) && curMin >= startMin && curMin < stopMin;
  }

  // Overnight window (e.g. 23:00–06:00)
  // Active either in late evening of an enabled day OR early morning after an enabled day.
  return (
    (queue.days.includes(today) && curMin >= startMin) ||
    (queue.days.includes(yesterday) && curMin < stopMin)
  );
}

export function getQueueLiveState(queue: DownloadQueue, now = new Date()): QueueLiveState {
  if (!queue.enabled) return 'disabled';
  if (queue.isMain) return 'active';
  if (queue.days.length === 0) return 'disabled';
  return isWithinScheduleWindow(queue, now) ? 'active' : 'waiting';
}

/**
 * Finds the next Date when this queue's scheduled window starts.
 * Returns null if disabled, main queue, or no active weekdays.
 */
export function getNextRunDate(queue: DownloadQueue, now = new Date()): Date | null {
  if (!queue.enabled || queue.isMain || queue.days.length === 0) return null;

  const startMin = parseMinutes(queue.startTime);
  const startH = Math.floor(startMin / 60);
  const startM = startMin % 60;

  // Check today through +7 days
  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offset);
    candidate.setHours(startH, startM, 0, 0);

    if (!queue.days.includes(candidate.getDay())) continue;
    if (candidate.getTime() > now.getTime()) {
      return candidate;
    }
  }
  return null;
}

export function formatNextRun(
  date: Date | null,
  now: Date,
  locale: Locale,
  labels: { today: string; tomorrow: string },
): string {
  if (!date) return '—';

  const startOfNow = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startOfTarget - startOfNow) / (24 * 60 * 60 * 1000));

  const timeStr = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

  if (diffDays === 0) return `${labels.today} ${timeStr}`;
  if (diffDays === 1) return `${labels.tomorrow} ${timeStr}`;

  const dayName = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
    weekday: 'short',
  }).format(date);

  return `${dayName} ${timeStr}`;
}
