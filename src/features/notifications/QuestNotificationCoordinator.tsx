import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useTranslation } from 'react-i18next';

import { publishExpoReminderPlan } from '@/data/repositories/expoReminderRepository';
import { usePlayerStore } from '@/stores/playerStore';
import { getExpoReminderInstallation, isExpoReminderEnabled } from './expoReminderPreference';
import { planQuestReminders } from '@/domain/services/questNotificationPlan';
import { questTitle } from '@/features/quests/questText';
import { deadlineVariant } from '@/game/commands/deadlineReminders';
import { useDeviceReminderStore } from '@/stores/deviceReminderStore';
import { useQuestStore } from '@/stores/questStore';
import { clearQuestNotifications, notificationSupported, syncQuestNotifications } from './questNotifications';

const preferenceKey = (account: string) => 'lifequest:deadline:enabled:' + account;
let operations: Promise<void> = Promise.resolve();

function enqueue(action: () => Promise<void>) {
  operations = operations.catch(() => undefined).then(action);
  return operations;
}

export function stopQuestNotificationSchedule() {
  return enqueue(clearQuestNotifications);
}

export async function deviceRemindersEnabled(account: string) {
  return (await AsyncStorage.getItem(preferenceKey(account))) === '1';
}

export async function setDeviceRemindersEnabled(account: string, enabled: boolean) {
  await AsyncStorage.setItem(preferenceKey(account), enabled ? '1' : '0');
  useDeviceReminderStore.getState().refresh();
  if (!enabled) await stopQuestNotificationSchedule();
}

export function QuestNotificationCoordinator({ account }: { account: string }) {
  const { t, i18n } = useTranslation();
  const lastPublished = useRef('');
  const persona = usePlayerStore((state) => state.character?.classId ?? null);
  const completions = useQuestStore((state) => state.completions);
  const quests = useQuestStore((state) => state.quests);
  const occurrences = useQuestStore((state) => state.occurrences);
  const revision = useDeviceReminderStore((state) => state.revision);

  useEffect(() => {
    if (!notificationSupported) return;
    let active = true;
    let installation: string | null = null;
    const check = () => {
      void enqueue(async () => {
        if (!active) return;
        if (deadlineVariant(account) === 'A') {
          await clearQuestNotifications();
          return;
        }
        const now = new Date();
        const reminders = planQuestReminders(quests, occurrences, now, (quest) => ({
          title: t('quests.deadline.deviceTitle'),
          body: t('quests.deadline.deviceBody', { title: questTitle(quest, t) }),
        }), completions);

        installation = await getExpoReminderInstallation();
        if (installation && await isExpoReminderEnabled()) {
          const locale = i18n.language.startsWith('vi') ? 'vi' : 'en';
          const signature = JSON.stringify([installation, locale, persona, reminders]);
          if (active && lastPublished.current !== signature) {
            await publishExpoReminderPlan(installation, locale, persona, reminders);
            lastPublished.current = signature;
          }
          await clearQuestNotifications();
        } else {
          lastPublished.current = '';
          if (active && await deviceRemindersEnabled(account)) await syncQuestNotifications(account, reminders);
          else if (active) await clearQuestNotifications();
        }
      }).catch(() => undefined);
    };
    check();
    const timer = setInterval(check, 30_000);
    const listener = AppState.addEventListener('change', (state) => { if (state === 'active') check(); });
    return () => {
      active = false;
      clearInterval(timer);
      listener.remove();
    };
  }, [account, quests, occurrences, completions, revision, t, i18n.language, persona]);

  return null;
}
