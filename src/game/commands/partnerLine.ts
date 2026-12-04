import {
  getCachedPartnerLine,
  insertMetric,
  logReminderOnce,
  markReminderOpened,
  requestPartnerLineFromModel,
  saveCachedPartnerLine,
} from '@/data/repositories/partnerRepository';
import { requireUserId } from '@/data/supabase/client';
import {
  experimentCohort,
  fillPartnerLine,
  moderatePartnerLine,
  partnerFallbackKey,
  type PartnerRequest,
} from '@/domain/services/partnerService';
import { i18n } from '@/i18n';

export interface PartnerLine {
  text: string;
  source: 'ai' | 'static';
}

/** Control accounts get no reminders. */
export function partnerCohort(userId: string): 'control' | 'feature' {
  return process.env.EXPO_PUBLIC_DEADLINE_TRIAL === '1' ? experimentCohort(userId) : 'feature';
}

export async function partnerEnabled(): Promise<boolean> {
  return partnerCohort(await requireUserId()) === 'feature';
}

/**
 * Cache, then model, then the static locale line. Placeholders are filled here,
 * so names and quest titles never go to the model. Returns null for control accounts
 * and when this quest + situation was already reminded.
 */
export async function getPartnerLine(
  request: PartnerRequest,
  values: Record<string, string | number>,
  reminder?: { questId: string; scheduledFor: Date | null },
): Promise<PartnerLine | null> {
  if (!(await partnerEnabled())) {
    return null;
  }

  let template: string | null = null;
  try {
    const cached = await getCachedPartnerLine(request);
    template = cached ? moderatePartnerLine(cached) : null;
    if (!template) {
      const fresh = await requestPartnerLineFromModel(request);
      template = fresh ? moderatePartnerLine(fresh) : null;
      if (template) {
        await saveCachedPartnerLine(request, template);
      }
    }
  } catch {
    template = null;
  }
  const source = template ? 'ai' : 'static';
  template ??= i18n.t(partnerFallbackKey(request.persona, request.situation), { lng: request.language });

  if (reminder) {
    try {
      const isNew = await logReminderOnce({
        questId: reminder.questId,
        situation: request.situation,
        source,
        scheduledFor: reminder.scheduledFor,
      });
      if (!isNew) {
        return null;
      }
    } catch {
      // A failed log must not hide the reminder.
    }
  }
  return { text: fillPartnerLine(template, values), source };
}

export async function openReminder(questId: string, situation: string): Promise<void> {
  await markReminderOpened(questId, situation);
}

/** Fire and forget: a metric must never block the screen. */
export function recordDeadlineMetric(event: 'deadline_seen' | 'deadline_opened', elapsedMs: number): void {
  void requireUserId()
    .then((userId) => insertMetric({ event, elapsedMs, cohort: partnerCohort(userId) }))
    .catch(() => undefined);
}
