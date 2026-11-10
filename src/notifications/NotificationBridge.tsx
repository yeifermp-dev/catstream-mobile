import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { loadStoredAccessSession } from '../api/accessStore';
import { getApi } from '../api/client';
import type { PushPlatform } from '../api/types';
import { acquireDevicePushToken } from './devicePush';
import { readPushPreference, writePushPreference } from './preference';
import { openNotificationTarget, syncPushRegistration } from './push';
import { listenForWebPushOpen } from './webPushBrowser';

type NotificationResponse = {
  notification: { request: { content: { data: unknown } } };
};

type NotificationsModule = {
  addNotificationResponseReceivedListener: (
    listener: (response: NotificationResponse) => void,
  ) => { remove: () => void };
  getLastNotificationResponseAsync: () => Promise<NotificationResponse | null>;
  clearLastNotificationResponseAsync: () => Promise<void>;
  setNotificationHandler: (handler: {
    handleNotification: () => Promise<{
      shouldShowBanner: boolean;
      shouldShowList: boolean;
      shouldPlaySound: boolean;
      shouldSetBadge: boolean;
    }>;
  }) => void;
};

export function NotificationBridge(): null {
  const router = useRouter();

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    return listenForWebPushOpen((path) => {
      router.push(path as never);
    });
  }, [router]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const platform: PushPlatform = Platform.OS === 'ios' ? 'ios' : 'android';
    void loadStoredAccessSession()
      .then(() => readPushPreference())
      .then(async (preference) => {
        if (!preference.enabled) return;
        const token = await acquireDevicePushToken();
        const registered = await syncPushRegistration({
          enabled: true,
          previousToken: preference.token,
          nextToken: token,
          platform,
          api: getApi(),
        });
        await writePushPreference(true, registered);
      })
      .catch(() => undefined);
    let removed = false;
    let subscription: { remove: () => void } | null = null;

    void import('expo-notifications').then((mod) => {
      if (removed) return;
      const notifications = mod as unknown as NotificationsModule;
      notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: false,
          shouldSetBadge: false,
        }),
      });
      const open = (response: NotificationResponse | null) => {
        if (!response) return;
        openNotificationTarget(response.notification.request.content.data, (href) => {
          router.push(href as never);
        });
      };
      subscription = notifications.addNotificationResponseReceivedListener((response) => {
        open(response);
      });
      void notifications.getLastNotificationResponseAsync().then((response) => {
        if (!response || removed) return;
        open(response);
        void notifications.clearLastNotificationResponseAsync();
      });
    });

    return () => {
      removed = true;
      subscription?.remove();
    };
  }, [router]);

  return null;
}
