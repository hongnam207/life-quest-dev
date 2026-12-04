import {
  deletePurpose,
  insertPurpose,
  listPurposes,
  listQuestPurposes,
  setQuestPurpose,
  updatePurpose,
} from '@/data/repositories/partnerRepository';
import { getSetting, setSetting } from '@/data/repositories/settingsRepository';
import { validatePortrait, validatePurposeName } from '@/domain/services/purposeService';
import { createId } from '@/lib/id';
import { useFutureSelfStore } from '@/stores/futureSelfStore';

const PORTRAIT_KEY = 'future_portrait';

/** Reloads purposes and portrait from Supabase. */
export async function loadFutureSelf(): Promise<void> {
  const [purposes, questPurposes, portrait] = await Promise.all([
    listPurposes(),
    listQuestPurposes(),
    getSetting(PORTRAIT_KEY),
  ]);
  useFutureSelfStore.getState().set({ purposes, questPurposes, portrait: portrait || null });
}

/** Creates a purpose, or renames it when `id` is given. Throws DomainError (copy code). */
export async function savePurpose(rawName: string, id: string | null = null): Promise<string> {
  const name = validatePurposeName(rawName, useFutureSelfStore.getState().purposes, id);
  const purposeId = id ?? createId();
  if (id === null) await insertPurpose(purposeId, name);
  else await updatePurpose(purposeId, name);
  await loadFutureSelf();
  return purposeId;
}

export async function removePurpose(id: string): Promise<void> {
  await deletePurpose(id);
  await loadFutureSelf();
}

export async function assignPurpose(questId: string, purposeId: string | null): Promise<void> {
  await setQuestPurpose(questId, purposeId);
  await loadFutureSelf();
}

export async function saveFuturePortrait(rawText: string): Promise<void> {
  const text = validatePortrait(rawText);
  await setSetting(PORTRAIT_KEY, text);
  await loadFutureSelf();
}
