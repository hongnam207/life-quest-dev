import AsyncStorage from '@react-native-async-storage/async-storage';

import { getExpoReminderDevice, registerExpoReminderDevice, unregisterExpoReminderDevice } from '@/data/repositories/expoReminderRepository';
import { createId } from '@/lib/id';
import { useDeviceReminderStore } from '@/stores/deviceReminderStore';
import { expoPushSupported, getExpoReminderToken } from './expoReminderDevice';

const installationKey = 'lifequest:expo-push:installation';

export async function getExpoReminderInstallation() {
  return expoPushSupported ? AsyncStorage.getItem(installationKey) : null;
}

export async function isExpoReminderEnabled() {
  const installation = await getExpoReminderInstallation();
  return Boolean(installation && (await getExpoReminderDevice())?.installation === installation);
}

export async function setExpoReminderEnabled(enabled: boolean) {
  if (!expoPushSupported) return;
  const stored = await getExpoReminderInstallation();
  if (enabled) {
    const installation = stored ?? createId();
    await AsyncStorage.setItem(installationKey, installation);
    await registerExpoReminderDevice(installation, await getExpoReminderToken());
  } else if (stored) {
    await unregisterExpoReminderDevice(stored);
  }
  useDeviceReminderStore.getState().refresh();
}
