import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { suggestReminderHour } from '@/domain/services/questNotificationPlan';
import { useQuestStore } from '@/stores/questStore';
import { expoPushSupported } from './expoReminderDevice';
import { isExpoReminderEnabled, setExpoReminderEnabled } from './expoReminderPreference';
import { AppText } from '@/components/ui/AppText';
import { Button, Panel } from '@/components/ui';
import { deadlineVariant } from '@/game/commands/deadlineReminders';
import { deviceRemindersEnabled, setDeviceRemindersEnabled } from './QuestNotificationCoordinator';
import { notificationCapability, notificationSupported, requestNotificationPermission } from './questNotifications';

export function QuestNotificationSetting({ account }: { account: string }) {
  const { t } = useTranslation();
  const [remoteEnabled, setRemoteEnabled] = useState(false);
  const completions = useQuestStore((state) => state.completions);
  const suggestedHour = suggestReminderHour(completions, new Date());
  const [enabled, setEnabled] = useState(false);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    void Promise.all([deviceRemindersEnabled(account), isExpoReminderEnabled()]).then(([value, remote]) => {
      if (alive) { setEnabled(value); setRemoteEnabled(remote); }
    }).catch(() => {
      if (alive) setError(true);
    }).finally(() => {
      if (alive) setPending(false);
    });
    return () => { alive = false; };
  }, [account]);

  if (deadlineVariant(account) === 'A') return null;

  return (
    <Panel>
      <AppText variant="heading">{t('quests.deadline.deviceSettings')}</AppText>
      <AppText variant="caption">
        {t('quests.deadline.' + (notificationCapability === 'web' ? 'deviceHelpWeb' : 'deviceHelpNative'))}
      </AppText>
      <AppText variant="caption">{suggestedHour === null
        ? t('quests.deadline.goldenWaiting')
        : t('quests.deadline.goldenSuggestion', { time: String(suggestedHour).padStart(2, '0') + ':00' })}
      </AppText>
      <Button disabled={pending || remoteEnabled || !notificationSupported} label={t('quests.deadline.' + (enabled ? 'deviceOff' : 'deviceOn'))}
        onPress={async () => {
          setPending(true);
          setError(false);
          try {
            if (!enabled && !(await requestNotificationPermission())) {
              setError(true);
              return;
            }
            await setDeviceRemindersEnabled(account, !enabled);
            setEnabled(!enabled);
          } catch {
            setError(true);
          } finally {
            setPending(false);
          }
        }}
      />
      {expoPushSupported ? (
        <>
          <AppText variant="caption">{t('quests.deadline.expoHelp')}</AppText>
          <Button
            tone="secondary"
            disabled={pending}
            label={t(remoteEnabled ? 'quests.deadline.expoOff' : 'quests.deadline.expoOn')}
            onPress={async () => {
              setPending(true);
              setError(false);
              try {
                if (!remoteEnabled && !(await requestNotificationPermission())) {
                  setError(true);
                  return;
                }
                await setExpoReminderEnabled(!remoteEnabled);
                setRemoteEnabled(!remoteEnabled);
              } catch {
                setError(true);
              } finally {
                setPending(false);
              }
            }}
          />
        </>
      ) : null}
      {!notificationSupported || error ? <AppText variant="caption">{t('quests.deadline.deviceError')}</AppText> : null}
    </Panel>
  );
}
