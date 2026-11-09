import { acquireExpoPushToken, EVENT_CHANNEL_ID, notificationTarget, openNotificationTarget, syncPushRegistration } from '../src/notifications/push';
import type { NotificationModule } from '../src/notifications/push';

function notifications(overrides: Partial<NotificationModule> = {}): NotificationModule {
  return {
    getPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
    requestPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
    setNotificationChannelAsync: jest.fn(async () => null),
    getExpoPushTokenAsync: jest.fn(async () => ({ data: 'ExponentPushToken[test-token]' })),
    ...overrides,
  };
}

describe('push registration', () => {
  it('creates the Android channel before requesting the Expo token', async () => {
    const order: string[] = [];
    const module = notifications({
      setNotificationChannelAsync: jest.fn(async () => {
        order.push('channel');
        return null;
      }),
      getExpoPushTokenAsync: jest.fn(async (options) => {
        order.push(`token:${options.projectId}`);
        return { data: 'ExponentPushToken[test-token]' };
      }),
    });

    const token = await acquireExpoPushToken({
      platform: 'android',
      isDevice: true,
      projectId: 'project-id-placeholder',
      channelImportance: 5,
      notifications: module,
    });

    expect(token).toBe('ExponentPushToken[test-token]');
    expect(order).toEqual(['channel', 'token:project-id-placeholder']);
    expect(module.setNotificationChannelAsync).toHaveBeenCalledWith(EVENT_CHANNEL_ID, {
      name: 'Events',
      importance: 5,
    });
  });

  it('asks for permission when it has not been granted', async () => {
    const module = notifications({
      getPermissionsAsync: jest.fn(async () => ({ status: 'undetermined' })),
      requestPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
    });

    await acquireExpoPushToken({
      platform: 'ios',
      isDevice: true,
      projectId: 'project-id-placeholder',
      channelImportance: 5,
      notifications: module,
    });

    expect(module.requestPermissionsAsync).toHaveBeenCalled();
    expect(module.setNotificationChannelAsync).not.toHaveBeenCalled();
  });

  it('does not register on web, a simulator, or without a project id', async () => {
    const module = notifications();
    await expect(
      acquireExpoPushToken({
        platform: 'web',
        isDevice: true,
        projectId: 'project-id-placeholder',
        channelImportance: 5,
        notifications: module,
      }),
    ).rejects.toThrow(/web/);
    await expect(
      acquireExpoPushToken({
        platform: 'ios',
        isDevice: false,
        projectId: 'project-id-placeholder',
        channelImportance: 5,
        notifications: module,
      }),
    ).rejects.toThrow(/physical device/);
    await expect(
      acquireExpoPushToken({
        platform: 'ios',
        isDevice: true,
        projectId: '',
        channelImportance: 5,
        notifications: module,
      }),
    ).rejects.toThrow(/project id/i);
    expect(module.getExpoPushTokenAsync).not.toHaveBeenCalled();
  });

  it('posts a new token and deletes the previous one when it changes', async () => {
    const api = {
      registerPushToken: jest.fn(async () => undefined),
      deletePushToken: jest.fn(async () => undefined),
    };

    const registered = await syncPushRegistration({
      enabled: true,
      previousToken: 'ExponentPushToken[old]',
      nextToken: 'ExponentPushToken[new]',
      platform: 'android',
      api,
    });

    expect(registered).toBe('ExponentPushToken[new]');
    expect(api.deletePushToken).toHaveBeenCalledWith('ExponentPushToken[old]');
    expect(api.registerPushToken).toHaveBeenCalledWith({
      token: 'ExponentPushToken[new]',
      platform: 'android',
    });
  });

  it('does not post again when the token is unchanged', async () => {
    const api = {
      registerPushToken: jest.fn(async () => undefined),
      deletePushToken: jest.fn(async () => undefined),
    };

    await syncPushRegistration({
      enabled: true,
      previousToken: 'ExponentPushToken[same]',
      nextToken: 'ExponentPushToken[same]',
      platform: 'ios',
      api,
    });

    expect(api.registerPushToken).not.toHaveBeenCalled();
    expect(api.deletePushToken).not.toHaveBeenCalled();
  });

  it('deletes the token when notifications are disabled', async () => {
    const api = {
      registerPushToken: jest.fn(async () => undefined),
      deletePushToken: jest.fn(async () => undefined),
    };

    const registered = await syncPushRegistration({
      enabled: false,
      previousToken: 'ExponentPushToken[test-token]',
      nextToken: 'ExponentPushToken[test-token]',
      platform: 'ios',
      api,
    });

    expect(registered).toBeNull();
    expect(api.deletePushToken).toHaveBeenCalledWith('ExponentPushToken[test-token]');
    expect(api.registerPushToken).not.toHaveBeenCalled();
  });

  it('opens the events tab from notification data', () => {
    const eventId = '11111111-2222-4333-8444-555555555555';
    const navigate = jest.fn();
    expect(notificationTarget({ eventId, cameraId: 'cam1' })).toEqual({
      eventId,
      cameraId: 'cam1',
    });
    expect(notificationTarget({ eventId: 12, cameraId: 'cam1' })).toBeNull();
    expect(openNotificationTarget({ eventId, cameraId: 'cam1' }, navigate)).toBe(true);
    expect(navigate).toHaveBeenCalledWith(`/events?eventId=${eventId}&cameraId=cam1`);
    expect(openNotificationTarget({}, navigate)).toBe(false);
  });
});
