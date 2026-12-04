import { isCalendarDate } from '@/domain/services/recurrence';

export type DeadlineStatus = 'overdue' | 'urgent' | 'soon' | 'later';

export const HOUR_MS = 3_600_000;
export const URGENT_HOURS = 6;
export const SOON_HOURS = 24;
/** Reminder window before a deadline, in hours. */
export const REMINDER_WINDOW_HOURS = { from: 6, to: 3 } as const;
/** Evening peak used when the player has no completion history yet. */
const DEFAULT_REMINDER_HOUR = 21;
const MIN_HISTORY_FOR_PERSONAL_HOUR = 3;

/** A due date means 23:59 on that day, on the device clock. */
export function deadlineMoment(dueOn: string): Date {
  if (!isCalendarDate(dueOn)) {
    throw new RangeError(`Invalid due date: ${dueOn}`);
  }
  const [year, month, day] = dueOn.split('-').map(Number) as [number, number, number];
  return new Date(year, month - 1, day, 23, 59, 0, 0);
}

export function hoursLeft(dueOn: string, now: Date): number {
  return (deadlineMoment(dueOn).getTime() - now.getTime()) / HOUR_MS;
}

export function deadlineStatus(dueOn: string | null, now: Date): DeadlineStatus | null {
  if (dueOn === null) {
    return null;
  }
  const left = hoursLeft(dueOn, now);
  if (left < 0) {
    return 'overdue';
  }
  if (left < URGENT_HOURS) {
    return 'urgent';
  }
  return left <= SOON_HOURS ? 'soon' : 'later';
}

/** true = on time, false = late, null = the quest had no deadline. */
export function completionOnTime(dueOn: string | null, completedAt: Date): boolean | null {
  if (dueOn === null) {
    return null;
  }
  return completedAt.getTime() <= deadlineMoment(dueOn).getTime();
}

/** One Tower floor per on-time completion, derived from history. */
export function towerFloor(completions: readonly { onTime?: boolean | null }[]): number {
  return completions.filter((completion) => completion.onTime === true).length;
}

export function suggestedCompletionHour(hours: readonly number[]): number | null {
  if (hours.length < MIN_HISTORY_FOR_PERSONAL_HOUR) return null;
  const counts = new Map<number, number>();
  for (const hour of hours) {
    counts.set(hour, (counts.get(hour) ?? 0) + 1);
  }
  let best = DEFAULT_REMINDER_HOUR;
  let bestCount = 0;
  for (const [hour, count] of counts) {
    if (count > bestCount) {
      best = hour;
      bestCount = count;
    }
  }
  return best;
}

/**
 * Reminder time inside the 3–6 h window, near the hour the player usually completes quests
 * (21:00 with fewer than 3 completions). null once the window is over; now if it already began.
 * shortcut: uses completion hours, switch to app-open hours once those are logged.
 */
export function pickReminderTime(
  dueOn: string,
  now: Date,
  completionHours: readonly number[],
): Date | null {
  const deadline = deadlineMoment(dueOn).getTime();
  const start = deadline - REMINDER_WINDOW_HOURS.from * HOUR_MS;
  const end = deadline - REMINDER_WINDOW_HOURS.to * HOUR_MS;
  if (now.getTime() > end) {
    return null;
  }
  const preferredHour = suggestedCompletionHour(completionHours) ?? DEFAULT_REMINDER_HOUR;
  const due = deadlineMoment(dueOn);
  const preferred = new Date(due.getFullYear(), due.getMonth(), due.getDate(), preferredHour, 0, 0, 0);
  const clamped = Math.min(Math.max(preferred.getTime(), start), end);
  return new Date(Math.max(clamped, now.getTime()));
}
