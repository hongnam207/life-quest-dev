import { deadlineMoment, hoursLeft, completionOnTime } from '@/domain/services/deadlineService';
import { isCalendarDate, localDateKey, mondayOf } from '@/domain/services/recurrence';
import { requiredSubquestsOpen, type QuestEntry } from '@/domain/services/questService';
import type { Quest, QuestCompletion } from '@/domain/types';

/** A recurring deadline is the end of its actual period, unless an explicit
 * date falls inside that period. Never carry a date into a different period. */
export function deadlineForPeriod(quest: Quest, period: string | null): string | null {
  if (quest.recurrence === 'none') return quest.dueOn;
  if (!period) return null;
  const match = /^(day|week):(\d{4}-\d{2}-\d{2})$/.exec(period);
  const start = match?.[2];
  if (!match || !start || !isCalendarDate(start)) return null;
  if (
    (quest.recurrence === 'daily' && match[1] !== 'day') ||
    (quest.recurrence === 'weekly' && match[1] !== 'week')
  )
    return null;
  const end = new Date(
    Number(start.slice(0, 4)),
    Number(start.slice(5, 7)) - 1,
    Number(start.slice(8, 10)),
  );
  if (match[1] === 'week') {
    if (end.getDay() !== 1) return null;
    end.setDate(end.getDate() + 6);
  }
  const endKey = localDateKey(end);
  return quest.dueOn && quest.dueOn >= start && quest.dueOn <= endKey ? quest.dueOn : endKey;
}

type DatedEntry = QuestEntry & { completion?: QuestCompletion };

export function entryDeadline(entry: DatedEntry): string | null {
  const { quest, occurrence } = entry;
  if (entry.completion?.recordedDueOn !== undefined) return entry.completion.recordedDueOn;
  // A system template can be reassigned. A saved completion still belongs
  // to its original period; stray open rows from the old base do not.
  if (
    quest.source === 'system' &&
    occurrence?.status === 'active' &&
    quest.assignedPeriod !== occurrence.periodKey
  )
    return null;
  return deadlineForPeriod(quest, occurrence?.periodKey ?? null);
}

/** Time remaining to the existing local deadline. */
export function closingWindow(
  due: string | null,
  now: Date,
): 'dueToday' | 'withinSixHours' | 'withinThreeHours' | null {
  if (due !== localDateKey(now)) return null;
  const hours = hoursLeft(due, now);
  if (hours <= 3) return 'withinThreeHours';
  if (hours <= 6) return 'withinSixHours';
  return 'dueToday';
}

/** Group open entries up through the end of the local week. */
export function deadlineStatus(entry: QuestEntry, now: Date): 'soon' | 'overdue' | null {
  const { quest, occurrence } = entry;
  const due = entryDeadline(entry);
  if (!due || quest.status !== 'active' || quest.archivedAt || occurrence?.status === 'completed')
    return null;
  if (deadlineMoment(due) < now) return 'overdue';
  const sunday = mondayOf(now);
  sunday.setDate(sunday.getDate() + 6);
  return due <= localDateKey(sunday) ? 'soon' : null;
}

export function deadlineEntries(
  entries: readonly QuestEntry[],
  now: Date,
  quests: readonly Quest[] = [],
): QuestEntry[] {
  return entries
    .filter((entry) => deadlineStatus(entry, now) !== null)
    .sort((a, b) => {
      const aStatus = deadlineStatus(a, now);
      const bStatus = deadlineStatus(b, now);
      if (aStatus !== bStatus) return aStatus === 'soon' ? -1 : 1;
      const aDue = entryDeadline(a) ?? '';
      const bDue = entryDeadline(b) ?? '';
      const byDate = aStatus === 'soon' ? aDue.localeCompare(bDue) : bDue.localeCompare(aDue);
      if (byDate) return byDate;
      const aBlocked = requiredSubquestsOpen(a.quest, quests);
      const bBlocked = requiredSubquestsOpen(b.quest, quests);
      if (aBlocked !== bBlocked) return aBlocked ? 1 : -1;
      const aExplicit = a.quest.source === 'custom' && a.quest.dueOn === aDue;
      const bExplicit = b.quest.source === 'custom' && b.quest.dueOn === bDue;
      if (aExplicit !== bExplicit) return aExplicit ? -1 : 1;
      return a.quest.id.localeCompare(b.quest.id);
    });
}

/** An edited one-time deadline is not a reliable completion-time snapshot. */
export function completionTiming(entry: DatedEntry): 'onTime' | 'late' | null {
  const { quest, occurrence } = entry;
  const due = entryDeadline(entry);
  if (entry.completion?.deadlineOutcome !== undefined) return entry.completion.deadlineOutcome;
  const timestamp = occurrence?.completedAt ?? quest.completedAt;
  if (!due || !timestamp) return null;
  if (quest.recurrence === 'none' && quest.updatedAt !== quest.completedAt) return null;
  // An explicit recurring deadline can change later, so only report period timing
  // when the quest has not been edited after the completion.
  if (
    quest.source === 'custom' &&
    quest.recurrence === 'weekly' &&
    Date.parse(quest.updatedAt) > Date.parse(timestamp)
  )
    return null;
  const completed = new Date(timestamp);
  if (Number.isNaN(completed.getTime())) return null;
  return completionOnTime(due, completed) ? 'onTime' : 'late';
}

/** Counts only saved entries, not uncreated recurrence periods. */
export function weeklyDeadlineProgress(
  entries: readonly DatedEntry[],
  now: Date,
): { onTime: number; total: number } {
  const start = mondayOf(now);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const first = localDateKey(start);
  const last = localDateKey(end);
  const eligible = entries.filter((entry) => {
    if (entry.quest.archivedAt && !(entry.occurrence ? entry.occurrence.completedAt : entry.quest.completedAt))
      return false;
    const due = entryDeadline(entry);
    return due !== null && due >= first && due <= last;
  });
  return {
    onTime: eligible.filter((entry) => completionTiming(entry) === 'onTime').length,
    total: eligible.length,
  };
}

/** A suggestion from actual completions only, requiring three across two local days. */
export function preferredCompletionHour(completions: readonly QuestCompletion[]): number | null {
  const dates = completions
    .map((item) => new Date(item.completedAt))
    .filter((date) => !Number.isNaN(date.getTime()));
  if (dates.length < 3 || new Set(dates.map(localDateKey)).size < 2) return null;
  const counts = new Map<number, number>();
  for (const date of dates) counts.set(date.getHours(), (counts.get(date.getHours()) ?? 0) + 1);
  const [best, second] = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  if (!best || best[1] === second?.[1]) return null;
  const matchingDays = dates.filter((date) => date.getHours() === best[0]).map(localDateKey);
  return new Set(matchingDays).size >= 2 ? best[0] : null;
}
