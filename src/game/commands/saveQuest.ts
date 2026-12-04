import { clearLegacyQuestPurpose } from '@/data/repositories/deadlineRepository';
import { assignPurpose, savePurpose } from '@/game/commands/futureSelf';
import { useFutureSelfStore } from '@/stores/futureSelfStore';
import { getDatabase } from '@/data/db/client';
import {
  countCompletionsForQuest,
  getQuestById,
  insertQuest,
  listOccurrences,
  listQuests,
  saveOccurrence,
  saveQuest,
} from '@/data/repositories/questRepository';
import { DomainError } from '@/domain/errors';
import { currentPeriodKey } from '@/domain/services/recurrence';
import { createQuest, editQuest, type QuestDraft } from '@/domain/services/questService';
import { createId } from '@/lib/id';
import { nowIso } from '@/lib/time';
import { useQuestStore } from '@/stores/questStore';

async function resolvePurposeId(name: string | null | undefined) {
  if (!name) return null;
  const normalized = name.trim().replace(/\s+/g, ' ');
  const existing = useFutureSelfStore.getState().purposes.find(
    (purpose) => purpose.name.toLowerCase() === normalized.toLowerCase(),
  );
  return existing?.id ?? savePurpose(normalized);
}

export async function createQuestCommand(draft: QuestDraft): Promise<string> {
  const db = await getDatabase();
  const quests = await listQuests();
  const quest = createQuest({
    ...draft,
    id: createId(),
    createdAt: nowIso(),
    quests,
  });

  const purposeId = await resolvePurposeId(quest.purpose);
  await db.withTransactionAsync(async () => {
    await insertQuest(quest);
    if (purposeId) await assignPurpose(quest.id, purposeId);
  });
  useQuestStore.getState().replaceQuest(quest);
  return quest.id;
}

export async function updateQuestCommand(questId: string, draft: QuestDraft): Promise<void> {
  const db = await getDatabase();
  const editedAt = nowIso();
  const quests = await listQuests();
  const current = quests.find((quest) => quest.id === questId);
  if (!current) {
    throw new DomainError('not_found');
  }
  const hasHistory = (await countCompletionsForQuest(questId)) > 0;
  const next = editQuest(current, draft, quests, editedAt, hasHistory);
  const occurrences = await listOccurrences();
  const openOccurrence =
    next.recurrence === 'none'
      ? null
      : (occurrences.find(
          (occurrence) =>
            occurrence.questId === next.id &&
            occurrence.periodKey === currentPeriodKey(next.recurrence, new Date()) &&
            occurrence.status === 'active',
        ) ?? null);
  const updatedOccurrence = openOccurrence
    ? {
        ...openOccurrence,
        experienceReward: next.experienceReward,
        goldReward: next.goldReward,
      }
    : null;

  const purposeChanged = next.purpose !== current.purpose;
  const purposeId = purposeChanged ? await resolvePurposeId(next.purpose) : null;
  await db.withTransactionAsync(async () => {
    await saveQuest(next);
    if (purposeChanged) {
      await assignPurpose(next.id, purposeId);
      await clearLegacyQuestPurpose(next.id);
    }
    if (updatedOccurrence) {
      await saveOccurrence(updatedOccurrence);
    }
  });

  useQuestStore.getState().replaceQuest(next);
  if (updatedOccurrence) {
    useQuestStore.getState().replaceOccurrence(updatedOccurrence);
  }
}
