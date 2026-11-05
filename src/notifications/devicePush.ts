import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { easProjectIdFromEnv } from './easProjectId';
import { acquireExpoPushToken } from './push';

export function readEasProjectId(): string {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: unknown } } | undefined;
  const fromExtra = extra?.eas?.projectId;
  if (typeof fromExtra === 'string' && fromExtra.trim()) return fromExtra.trim();

  const fromEasConfig = Constants.easConfig?.projectId;
  if (typeof fromEasConfig === 'string' && fromEasConfig.trim()) return fromEasConfig.trim();

  return easProjectIdFromEnv(process.env.EXPO_PUBLIC_EAS_PROJECT_ID);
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
