import { z } from 'zod';
import { requireUserId, supabase, throwIfError } from '@/data/supabase/client';
import { deleteSetting, getSetting, listSettingsByPrefix, setSetting } from '@/data/repositories/settingsRepository';
import type { PartnerRequest } from '@/domain/services/partnerService';
import { createId } from '@/lib/id';

export interface Purpose { id: string; name: string }
export interface MetricRow {
  event: 'deadline_seen' | 'deadline_opened';
  elapsedMs: number;
  cohort: 'control' | 'feature';
}

const purposePrefix = 'de01:reasons:';
const questPurposePrefix = 'de01:reason-link:';
const reminderLogPrefix = 'de01:partner-reminder:';
const purposeEntry = z.object({ name: z.string(), createdAt: z.string() });

function decode(value: string | null): unknown {
  try { return value ? JSON.parse(value) : null; } catch { return null; }
}

export async function listPurposes(): Promise<Purpose[]> {
  const rows = [...await listSettingsByPrefix(purposePrefix)].flatMap(([id, value]) => {
    const parsed = purposeEntry.safeParse(decode(value));
    return parsed.success ? [{ id, ...parsed.data }] : [];
  });
  return rows.sort((left, right) => left.createdAt.localeCompare(right.createdAt))
    .map(({ id, name }) => ({ id, name }));
}

export async function insertPurpose(id: string, name: string): Promise<void> {
  await setSetting(purposePrefix + id, JSON.stringify({ name, createdAt: new Date().toISOString() }));
}

export async function updatePurpose(id: string, name: string): Promise<void> {
  const key = purposePrefix + id;
  const parsed = purposeEntry.safeParse(decode(await getSetting(key)));
  if (parsed.success) await setSetting(key, JSON.stringify({ ...parsed.data, name }));
}

export async function deletePurpose(id: string): Promise<void> {
  const links = await listSettingsByPrefix(questPurposePrefix);
  await deleteSetting(purposePrefix + id);
  await Promise.all([...links].filter(([, purpose]) => purpose === id)
    .map(([questId]) => deleteSetting(questPurposePrefix + questId)));
}

export async function listQuestPurposes(): Promise<Record<string, string>> {
  return Object.fromEntries(await listSettingsByPrefix(questPurposePrefix));
}

export async function setQuestPurpose(questId: string, purposeId: string | null): Promise<void> {
  const key = questPurposePrefix + questId;
  if (purposeId === null) await deleteSetting(key);
  else await setSetting(key, purposeId);
}

function cacheKey(request: PartnerRequest) {
  return 'de01:partner-copy:' + [request.persona, request.situation, request.language].join(':');
}

export function getCachedPartnerLine(request: PartnerRequest): Promise<string | null> {
  return getSetting(cacheKey(request));
}

export function saveCachedPartnerLine(request: PartnerRequest, line: string): Promise<void> {
  return setSetting(cacheKey(request), line);
}

export async function requestPartnerLineFromModel(request: PartnerRequest): Promise<string | null> {
  if (process.env.EXPO_PUBLIC_BTC_PARTNER_FUNCTION !== '1') return null;
  const { data, error } = await supabase.functions.invoke('partner-reminder', { body: request });
  return !error && typeof data?.line === 'string' ? data.line : null;
}

const reminderRecord = z.object({
  source: z.enum(['ai', 'static']),
  scheduledFor: z.string().nullable(),
  openedAt: z.string().optional(),
});

export async function logReminderOnce(input: {
  questId: string;
  situation: string;
  source: 'ai' | 'static';
  scheduledFor: Date | null;
}): Promise<boolean> {
  const playerId = await requireUserId();
  const { error } = await supabase.from('settings').insert({
    player_id: playerId,
    key: reminderLogPrefix + input.questId + ':' + input.situation,
    value: JSON.stringify({ source: input.source, scheduledFor: input.scheduledFor?.toISOString() ?? null }),
  });
  if (error?.code === '23505') return false;
  throwIfError(error, 'Could not log reminder.');
  return true;
}

export async function markReminderOpened(questId: string, situation: string): Promise<void> {
  const key = reminderLogPrefix + questId + ':' + situation;
  const parsed = reminderRecord.safeParse(decode(await getSetting(key)));
  if (parsed.success && !parsed.data.openedAt) {
    await setSetting(key, JSON.stringify({ ...parsed.data, openedAt: new Date().toISOString() }));
  }
}

export function insertMetric(metric: MetricRow): Promise<void> {
  return setSetting('de01:metrics:' + createId(), JSON.stringify({
    ...metric, elapsedMs: Math.max(0, Math.round(metric.elapsedMs)), recordedAt: new Date().toISOString(),
  }));
}
