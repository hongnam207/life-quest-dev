import { deadlineStatus, isDeadlineInCurrentWeek, questDeadline } from '@/domain/services/questDeadline';
import { questEntries } from '@/domain/services/questService';
import type { Quest, QuestOccurrence } from '@/domain/types';

export function weeklyDeadlineItems(quests: readonly Quest[], occurrences: readonly QuestOccurrence[], now: Date) {
  return questEntries(quests, occurrences, 'all', '', now).flatMap((entry) => {
    const status = deadlineStatus(entry, now);
    const deadline = questDeadline(entry.quest, now);
    return status && deadline && isDeadlineInCurrentWeek(deadline, now)
      ? [{ entry, status, deadline }]
      : [];
  }).sort((left, right) => left.deadline.getTime() - right.deadline.getTime());
}
