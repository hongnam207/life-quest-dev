import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** Refresh visible reminders when the local deadline window changes. */
export function useLocalClock(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const deadline = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59);
    const nextBoundary = [6, 3, 0]
      .map((hours) => deadline.getTime() - hours * 3_600_000)
      .find((time) => time > now.getTime()) ?? next.getTime();
    const timer = setTimeout(() => setNow(new Date()), Math.max(100, nextBoundary - Date.now() + 100));
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(new Date());
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [now]);
  return now;
}

export function formatLocalDeadline(date: string, language: string): string {
  const local = new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)));
  return new Intl.DateTimeFormat(language.startsWith('vi') ? 'vi-VN' : 'en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(local);
}
