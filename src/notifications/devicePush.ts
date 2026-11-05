import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { acquireExpoPushToken } from './push';

export function readEasProjectId(): string {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: unknown } } | undefined;
  const fromExtra = extra?.eas?.projectId;
  if (typeof fromExtra === 'string' && fromExtra.trim()) return fromExtra.trim();
  const fromEnv = process.env.EXPO_PUBLIC_EAS_PROJECT_ID?.trim();
  return fromEnv ?? '';
}

export function acquireDevicePushToken(): Promise<string> {
  return acquireExpoPushToken({
    platform: Platform.OS,
    isDevice: Device.isDevice,
    projectId: readEasProjectId(),
    channelImportance: 5,
    notifications: {
      getPermissionsAsync: () => Notifications.getPermissionsAsync(),
      requestPermissionsAsync: () => Notifications.requestPermissionsAsync(),
      setNotificationChannelAsync: (channelId, channel) =>
        Notifications.setNotificationChannelAsync(channelId, channel),
      getExpoPushTokenAsync: (options) => Notifications.getExpoPushTokenAsync(options),
    },
  });
}
