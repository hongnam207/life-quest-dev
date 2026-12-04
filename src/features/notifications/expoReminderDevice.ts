export const expoPushSupported = false;
export function getExpoReminderToken(): Promise<string> {
  return Promise.reject(new Error('Expo Push requires a native build.'));
}
