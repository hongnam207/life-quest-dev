import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { ScheduledQuestReminder } from '@/domain/services/questNotificationPlan';

const channel = 'lifequest-deadlines';
const prefix = 'lifequest:deadline:';
const historyKey = 'lifequest:deadline:history';
export const notificationSupported = Platform.OS === 'android' || Platform.OS === 'ios';
export const notificationCapability = 'native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function notificationPermission() {
  const response = await Notifications.getPermissionsAsync();
  return response.granted || response.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

export async function requestNotificationPermission() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(channel, {
      name: 'LifeQuest',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  await Notifications.requestPermissionsAsync();
  return notificationPermission();
}

export async function clearQuestNotifications(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(scheduled.filter(({ identifier }) => identifier.startsWith(prefix))
    .map(({ identifier }) => Notifications.cancelScheduledNotificationAsync(identifier)));
}

export async function syncQuestNotifications(account: string, reminders: readonly ScheduledQuestReminder[]) {
  if (!(await notificationPermission())) {
    await clearQuestNotifications();
    return;
  }
  const now = Date.now();
  const desired = new Map(
    reminders.filter(({ latestAt }) => latestAt >= now).slice(0, 48)
      .map((reminder) => [prefix + account + ':' + reminder.id, reminder]),
  );
  const existing = await Notifications.getAllScheduledNotificationsAsync();
  for (const request of existing) {
    if (!request.identifier.startsWith(prefix)) continue;
    const reminder = desired.get(request.identifier);
    if (reminder && request.content.title === reminder.title && request.content.body === reminder.body) {
      desired.delete(request.identifier);
    } else {
      await Notifications.cancelScheduledNotificationAsync(request.identifier);
    }
  }
  const saved = await AsyncStorage.getItem(historyKey);
  const history = new Map<string, number>(
    (saved ? JSON.parse(saved) as [string, number][] : []).filter(([, time]) => time > now - 604_800_000),
  );
  for (const [identifier, reminder] of desired) {
    const previous = history.get(identifier);
    if (previous !== undefined && previous <= now) continue;
    const fireAt = Math.max(reminder.fireAt, Date.now() + 1000);
    if (fireAt > reminder.latestAt) continue;
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: { title: reminder.title, body: reminder.body },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(fireAt),
        ...(Platform.OS === 'android' ? { channelId: channel } : {}),
      },
    });
    history.set(identifier, fireAt);
  }
  await AsyncStorage.setItem(historyKey, JSON.stringify([...history]));
}
