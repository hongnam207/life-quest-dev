import { z } from 'zod';
import { deleteSetting, getSetting, setSetting } from '@/data/repositories/settingsRepository';
import type { ScheduledQuestReminder } from '@/domain/services/questNotificationPlan';
import type { StoredClassId } from '@/domain/types';

const deviceKey = 'de01:push:device';
const planKey = 'de01:push:plan';
const deviceSchema = z.object({
  installation: z.string(),
  token: z.string().regex(/^(?:ExponentPushToken|ExpoPushToken)\[[^\]\s]+\]$/),
});

export async function getExpoReminderDevice() {
  const value = await getSetting(deviceKey);
  if (!value) return null;
  try {
    const parsed = deviceSchema.safeParse(JSON.parse(value));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function registerExpoReminderDevice(installation: string, token: string) {
  const device = deviceSchema.parse({ installation, token });
  await setSetting(deviceKey, JSON.stringify(device));
}

export async function unregisterExpoReminderDevice(installation: string) {
  const device = await getExpoReminderDevice();
  if (device?.installation === installation) await deleteSetting(deviceKey);
}

export async function publishExpoReminderPlan(
  installation: string,
  locale: 'vi' | 'en',
  persona: StoredClassId | null,
  reminders: readonly ScheduledQuestReminder[],
) {
  const jobs = reminders.slice(0, 48).map(({ id, questId, questUpdatedAt, periodKey, fireAt, latestAt }) => ({
    id, questId, questUpdatedAt, periodKey, latestAt,
    // Allow the minute-based sender to pick up a reminder at the end of the window.
    fireAt: Math.min(fireAt, latestAt - 60_000),
  }));
  await setSetting(planKey, JSON.stringify({ installation, locale, persona, jobs }));
}
