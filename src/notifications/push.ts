import type { PushPlatform, PushTokenRegistration } from '../api/types';

export const EVENT_CHANNEL_ID = 'events';

export interface NotificationTarget {
  eventId: string;
  cameraId: string;
}

export interface PushApi {
  registerPushToken(body: PushTokenRegistration): Promise<void>;
  deletePushToken(token: string): Promise<void>;
}

export interface NotificationModule {
  getPermissionsAsync(): Promise<{ status: string }>;
  requestPermissionsAsync(): Promise<{ status: string }>;
  setNotificationChannelAsync(
    channelId: string,
    channel: { name: string; importance: number },
  ): Promise<unknown>;
  getExpoPushTokenAsync(options: { projectId: string }): Promise<{ data: string }>;
}

export function notificationTarget(data: unknown): NotificationTarget | null {
  if (!data || typeof data !== 'object') return null;
  const record = data as Record<string, unknown>;
  if (typeof record.eventId !== 'string' || record.eventId.length === 0) return null;
  if (typeof record.cameraId !== 'string' || record.cameraId.length === 0) return null;
  return { eventId: record.eventId, cameraId: record.cameraId };
}

export function notificationHref(target: NotificationTarget): string {
  const params = new URLSearchParams({
    eventId: target.eventId,
    cameraId: target.cameraId,
  });
  return `/events?${params.toString()}`;
}

export function openNotificationTarget(
  data: unknown,
  navigate: (href: string) => void,
): boolean {
  const target = notificationTarget(data);
  if (!target) return false;
  navigate(notificationHref(target));
  return true;
}

export async function acquireExpoPushToken(input: {
  platform: string;
  isDevice: boolean;
  projectId: string;
  notifications: NotificationModule;
  channelImportance: number;
}): Promise<string> {
  if (input.platform === 'web') {
    throw new Error('Push notifications are not available on web');
  }
  if (!input.isDevice) {
    throw new Error('Push notifications require a physical device');
  }
  if (!input.projectId) {
    throw new Error('EAS project id is not configured');
  }
  if (input.platform === 'android') {
    await input.notifications.setNotificationChannelAsync(EVENT_CHANNEL_ID, {
      name: 'Events',
      importance: input.channelImportance,
    });
  }
  let permission = await input.notifications.getPermissionsAsync();
  if (permission.status !== 'granted') {
    permission = await input.notifications.requestPermissionsAsync();
  }
  if (permission.status !== 'granted') {
    throw new Error('Notification permission was not granted');
  }
  const token = await input.notifications.getExpoPushTokenAsync({ projectId: input.projectId });
  return token.data;
}

export async function syncPushRegistration(input: {
  enabled: boolean;
  previousToken: string | null;
  nextToken: string | null;
  platform: PushPlatform;
  api: PushApi;
}): Promise<string | null> {
  if (!input.enabled) {
    if (input.previousToken) {
      await input.api.deletePushToken(input.previousToken);
    }
    return null;
  }
  if (!input.nextToken) {
    throw new Error('Push token is unavailable');
  }
  if (input.previousToken === input.nextToken) {
    return input.nextToken;
  }
  if (input.previousToken) {
    await input.api.deletePushToken(input.previousToken);
  }
  await input.api.registerPushToken({ token: input.nextToken, platform: input.platform });
  return input.nextToken;
}
