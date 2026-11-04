import * as Notifications from 'expo-notifications';

import { acquireDevicePushToken } from '../src/notifications/devicePush';

jest.mock('expo-device', () => ({ isDevice: true }));

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 5 },
  getPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  requestPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  setNotificationChannelAsync: jest.fn(async () => null),
  getExpoPushTokenAsync: jest.fn(async () => ({ data: 'ExponentPushToken[device]' })),
}));

describe('device push token', () => {
  const previous = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;

  afterEach(() => {
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID = previous;
  });

  it('requests the Expo token with the configured project id', async () => {
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID = 'project-id-placeholder';

    await expect(acquireDevicePushToken()).resolves.toBe('ExponentPushToken[device]');
    expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({
      projectId: 'project-id-placeholder',
    });
  });
});