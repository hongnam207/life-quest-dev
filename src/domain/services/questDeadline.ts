import { completionOnTime, deadlineMoment, deadlineStatus as classifyDeadline, towerFloor } from '@/domain/services/deadlineService';
import { currentPeriodKey, localDateKey, mondayOf } from '@/domain/services/recurrence';
import type { QuestEntry } from '@/domain/services/questService';
import type { Quest, QuestCompletion } from '@/domain/types';

const HOUR = 3_600_000;
export function isReminderWindow(deadline: Date, now: Date): boolean {
  const remaining = deadline.getTime() - now.getTime();
  return remaining >= 3 * HOUR && remaining <= 6 * HOUR;
}

export function isDeadlineInCurrentWeek(deadline: Date, now: Date): boolean {
  const start = mondayOf(now);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return deadline >= start && deadline < end;
}

export type DeadlineStatus = 'soon' | 'urgent' | 'overdue';

export function questDeadline(quest: Quest, now: Date): Date | null {
  if (quest.recurrence === 'none' && !quest.dueOn) return null;

  const deadline = quest.recurrence === 'weekly' ? mondayOf(now) : new Date(now);
  if (quest.recurrence === 'weekly') deadline.setDate(deadline.getDate() + 6);
  if (quest.dueOn) {
    const explicit = deadlineMoment(quest.dueOn);
    if (quest.recurrence === 'none' ||
        currentPeriodKey(quest.recurrence, explicit) === currentPeriodKey(quest.recurrence, now)) {
      return explicit;
    }
  }
  return deadlineMoment(localDateKey(deadline));
}

export function deadlineStatus(entry: QuestEntry, now: Date): DeadlineStatus | null {
  if (entry.quest.status !== 'active' || entry.quest.archivedAt || entry.occurrence?.status === 'completed') return null;
  const deadline = questDeadline(entry.quest, now);
  if (!deadline) return null;
  const state = classifyDeadline(localDateKey(deadline), now);
  return state === 'later' ? null : state;
}

export function deadlineSnapshot(quest: Quest, completionTime: Date) {
  const deadline = questDeadline(quest, completionTime);
  const recordedDueOn = deadline ? localDateKey(deadline) : null;
  const onTime = completionOnTime(recordedDueOn, completionTime);
  return {
    recordedDueOn,
    onTime,
    deadlineAt: deadline?.toISOString() ?? null,
    deadlineOutcome: onTime === null ? null : (onTime ? 'onTime' : 'late') as 'onTime' | 'late',
  };
}

const TOWER_MILESTONES = [10, 25, 50, 100, 250, 500, 1000];

export function towerProgress(completions: readonly QuestCompletion[]) {
  const floor = towerFloor(completions);
  return { floor, next: TOWER_MILESTONES.find((milestone) => milestone > floor) };
}
