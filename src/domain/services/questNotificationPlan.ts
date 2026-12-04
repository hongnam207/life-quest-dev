import { pickReminderTime, suggestedCompletionHour } from '@/domain/services/deadlineService';
import { localDateKey } from '@/domain/services/recurrence';
import { questDeadline } from '@/domain/services/questDeadline';
import { questEntries } from '@/domain/services/questService';
import { currentPeriodKey } from '@/domain/services/recurrence';
import type { Quest, QuestCompletion, QuestOccurrence } from '@/domain/types';

const HOUR_MS = 3_600_000;

export interface ScheduledQuestReminder {
  id: string;
  questId: string;
  questUpdatedAt: string;
  periodKey: string | null;
  fireAt: number;
  latestAt: number;
  title: string;
  body: string;
}

function completionHours(completions: readonly QuestCompletion[], now: Date) {
  return completions.flatMap(({ completedAt }) => {
    const date = new Date(completedAt);
    return date <= now ? [date.getHours()] : [];
  });
}

export function suggestReminderHour(completions: readonly QuestCompletion[], now: Date): number | null {
  return suggestedCompletionHour(completionHours(completions, now));
}

export function planQuestReminders(
  quests: readonly Quest[],
  occurrences: readonly QuestOccurrence[],
  now: Date,
  copy: (quest: Quest) => Pick<ScheduledQuestReminder, 'title' | 'body'>,
  completions: readonly QuestCompletion[] = [],
): ScheduledQuestReminder[] {
  const hours = completionHours(completions, now);
  return questEntries(quests, occurrences, 'all', '', now).flatMap(({ quest, occurrence }) => {
    const deadline = questDeadline(quest, now)?.getTime();
    if (!deadline || occurrence?.status === 'completed' || deadline - now.getTime() < 3 * HOUR_MS) return [];
    const time = pickReminderTime(localDateKey(new Date(deadline)), new Date(0), hours);
    if (!time) return [];
    return [{
      id: quest.id + ':' + deadline,
      questId: quest.id,
      questUpdatedAt: quest.updatedAt,
      periodKey: currentPeriodKey(quest.recurrence, now),
      fireAt: time.getTime(),
      latestAt: deadline - 3 * HOUR_MS,
      ...copy(quest),
    }];
  }).sort((left, right) => left.fireAt - right.fireAt);
}
