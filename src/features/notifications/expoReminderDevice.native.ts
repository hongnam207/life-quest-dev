import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const projectId = process.env.EXPO_PUBLIC_EXPO_PUSH_PROJECT_ID ??
  Constants.easConfig?.projectId ?? (Constants.expoConfig?.extra?.eas?.projectId as string | undefined);
export const expoPushSupported = Boolean(projectId) && (Platform.OS === 'android' || Platform.OS === 'ios');

export async function getExpoReminderToken() {
  return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
}
