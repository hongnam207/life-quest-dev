import { listPurposes, listQuestPurposes as listPurposeLinks } from '@/data/repositories/partnerRepository';
import { localDateKey } from '@/domain/services/recurrence';
import { z } from 'zod';
import { deleteSetting, listSettingsByPrefix, setSetting } from '@/data/repositories/settingsRepository';
import type { QuestCompletion } from '@/domain/types';
import { createId } from '@/lib/id';

const purposePrefix = 'de01:purpose:';
const completionPrefix = 'de01:completion:';
const snapshotSchema = z.object({
  deadlineAt: z.string().datetime(),
  deadlineOutcome: z.enum(['onTime', 'late']),
  towerFloor: z.number().int().nonnegative().optional(),
  recordedDueOn: z.string().optional(),
  onTime: z.boolean().optional(),
});

export async function listQuestPurposes() {
  const [legacy, links, purposes] = await Promise.all([
    listSettingsByPrefix(purposePrefix), listPurposeLinks(), listPurposes(),
  ]);
  const names = new Map(purposes.map(({ id, name }) => [id, name]));
  for (const [questId, purposeId] of Object.entries(links)) {
    const name = names.get(purposeId);
    if (name) legacy.set(questId, name);
  }
  return legacy;
}

export async function getQuestPurpose(questId: string) {
  return (await listQuestPurposes()).get(questId) ?? null;
}

export function clearLegacyQuestPurpose(questId: string) {
  return deleteSetting(purposePrefix + questId);
}

export function listDeadlineSnapshots() {
  return listSettingsByPrefix(completionPrefix);
}

export function readDeadlineSnapshot(value: string | undefined) {
  if (!value) return undefined;
  try {
    const result = snapshotSchema.safeParse(JSON.parse(value));
    if (!result.success) return undefined;
    return {
      ...result.data,
      recordedDueOn: result.data.recordedDueOn ?? localDateKey(new Date(result.data.deadlineAt)),
      onTime: result.data.onTime ?? (result.data.deadlineOutcome === 'onTime'),
    };
  } catch {
    return undefined;
  }
}

export async function saveDeadlineSnapshot(completion: QuestCompletion) {
  if (!completion.deadlineAt || !completion.deadlineOutcome) return;
  await setSetting(completionPrefix + completion.id, JSON.stringify({
    deadlineAt: completion.deadlineAt,
    deadlineOutcome: completion.deadlineOutcome,
    towerFloor: completion.towerFloor,
    recordedDueOn: completion.recordedDueOn,
    onTime: completion.onTime,
  }));
}

export async function saveDeadlineEvent(variant: 'A' | 'B', event: 'screen_open' | 'deadline_open', elapsedMs?: number) {
  await setSetting('de01:trial:' + createId(), JSON.stringify({
    variant, event, elapsedMs, recordedAt: new Date().toISOString(),
  }));
}
