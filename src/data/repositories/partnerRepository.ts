import { requireUserId, supabase, throwIfError } from '@/data/supabase/client';
import type { PartnerRequest } from '@/domain/services/partnerService';

export interface Purpose {
  id: string;
  name: string;
}

export interface MetricRow {
  event: 'deadline_seen' | 'deadline_opened';
  elapsedMs: number;
  cohort: 'control' | 'feature';
}

export async function listPurposes(): Promise<Purpose[]> {
  const { data, error } = await supabase
    .from('purposes')
    .select('id, name')
    .order('created_at', { ascending: true });
  throwIfError(error, 'Could not load purposes.');
  return (data ?? []) as Purpose[];
}

export async function insertPurpose(id: string, name: string): Promise<void> {
  const playerId = await requireUserId();
  const { error } = await supabase.from('purposes').insert({ id, player_id: playerId, name });
  throwIfError(error, 'Could not save purpose.');
}

export async function updatePurpose(id: string, name: string): Promise<void> {
  const { error } = await supabase.from('purposes').update({ name }).eq('id', id);
  throwIfError(error, 'Could not save purpose.');
}

/** Linked quests return to "none" (ON DELETE CASCADE). */
export async function deletePurpose(id: string): Promise<void> {
  const { error } = await supabase.from('purposes').delete().eq('id', id);
  throwIfError(error, 'Could not remove purpose.');
}

/** Map of questId -> purposeId. */
export async function listQuestPurposes(): Promise<Record<string, string>> {
  const { data, error } = await supabase.from('quest_purposes').select('quest_id, purpose_id');
  throwIfError(error, 'Could not load quest purposes.');
  return Object.fromEntries((data ?? []).map((row) => [row.quest_id as string, row.purpose_id as string]));
}

export async function setQuestPurpose(questId: string, purposeId: string | null): Promise<void> {
  if (purposeId === null) {
    const { error } = await supabase.from('quest_purposes').delete().eq('quest_id', questId);
    throwIfError(error, 'Could not clear quest purpose.');
    return;
  }
  const playerId = await requireUserId();
  const { error } = await supabase
    .from('quest_purposes')
    .upsert({ quest_id: questId, player_id: playerId, purpose_id: purposeId }, { onConflict: 'quest_id' });
  throwIfError(error, 'Could not save quest purpose.');
}

export async function getCachedPartnerLine(
  request: PartnerRequest,
): Promise<string | null> {
  const { data, error } = await supabase
    .from('partner_lines')
    .select('line')
    .eq('class_id', request.persona)
    .eq('situation', request.situation)
    .eq('language', request.language)
    .maybeSingle();
  throwIfError(error, 'Could not load partner line.');
  return (data?.line as string | undefined) ?? null;
}

export async function saveCachedPartnerLine(request: PartnerRequest, line: string): Promise<void> {
  const playerId = await requireUserId();
  const { error } = await supabase.from('partner_lines').upsert(
    {
      player_id: playerId,
      class_id: request.persona,
      situation: request.situation,
      language: request.language,
      line,
    },
    { onConflict: 'player_id,class_id,situation,language' },
  );
  throwIfError(error, 'Could not cache partner line.');
}

/** Raw model text, or null on any failure. */
export async function requestPartnerLineFromModel(request: PartnerRequest): Promise<string | null> {
  const { data, error } = await supabase.functions.invoke('partner-reminder', { body: request });
  if (error || typeof (data as { line?: unknown } | null)?.line !== 'string') {
    return null;
  }
  return (data as { line: string }).line;
}

/** true when the row was new, false when this quest + situation was already reminded. */
export async function logReminderOnce(input: {
  questId: string;
  situation: string;
  source: 'ai' | 'static';
  scheduledFor: Date | null;
}): Promise<boolean> {
  const playerId = await requireUserId();
  const { data, error } = await supabase
    .from('reminder_log')
    .upsert(
      {
        player_id: playerId,
        quest_id: input.questId,
        situation: input.situation,
        source: input.source,
        scheduled_for: input.scheduledFor?.toISOString() ?? null,
      },
      { onConflict: 'player_id,quest_id,situation', ignoreDuplicates: true },
    )
    .select('id');
  throwIfError(error, 'Could not log reminder.');
  return (data ?? []).length > 0;
}

export async function markReminderOpened(questId: string, situation: string): Promise<void> {
  const { error } = await supabase
    .from('reminder_log')
    .update({ opened_at: new Date().toISOString() })
    .eq('quest_id', questId)
    .eq('situation', situation)
    .is('opened_at', null);
  throwIfError(error, 'Could not update reminder.');
}

export async function insertMetric(metric: MetricRow): Promise<void> {
  const playerId = await requireUserId();
  const { error } = await supabase.from('deadline_metrics').insert({
    player_id: playerId,
    event: metric.event,
    elapsed_ms: Math.max(0, Math.round(metric.elapsedMs)),
    cohort: metric.cohort,
  });
  throwIfError(error, 'Could not record metric.');
}
