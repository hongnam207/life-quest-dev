import type { ScheduledQuestReminder } from '@/domain/services/questNotificationPlan';

export const notificationSupported = typeof window !== 'undefined' && 'Notification' in window && window.isSecureContext;
export const notificationCapability = 'web';

export async function notificationPermission() {
  return notificationSupported && Notification.permission === 'granted';
}

export async function requestNotificationPermission() {
  return notificationSupported && (await Notification.requestPermission()) === 'granted';
}

export function clearQuestNotifications(): Promise<void> {
  return Promise.resolve();
}

export async function syncQuestNotifications(account: string, reminders: readonly ScheduledQuestReminder[]) {
  if (!(await notificationPermission())) return;
  const now = Date.now();
  for (const reminder of reminders) {
    if (Math.min(reminder.fireAt, reminder.latestAt - 30_000) > now || reminder.latestAt < now) continue;
    const key = 'lifequest:system-reminder:' + account + ':' + reminder.id;
    if (window.localStorage.getItem(key)) continue;

    const options = {
      body: reminder.body,
      tag: key,
      image: new URL('/notification-lifequest.jpg', window.location.origin).href,
    };

    // Record before showing so two tabs do not show the same alert.
    window.localStorage.setItem(key, String(now));
    try {
      if ('serviceWorker' in navigator) {
        try {
          const registration = await navigator.serviceWorker.register('/deadline-notifications.js');
          await registration.showNotification(reminder.title, options);
          continue;
        } catch {
          // Desktop browsers can display a notification without a service worker.
        }
      }
      new Notification(reminder.title, options);
    } catch {
      window.localStorage.removeItem(key);
    }
  }
}
