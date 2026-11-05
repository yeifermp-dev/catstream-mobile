import * as Notifications from 'expo-notifications';

import { EAS_PROJECT_ID } from '../src/notifications/easProjectId';
import { acquireDevicePushToken, readEasProjectId } from '../src/notifications/devicePush';

jest.mock('expo-constants', () => {
  const state = {
    extraProjectId: '',
    easProjectId: '',
  };
  return {
    __esModule: true,
    __state: state,
    default: {
      get expoConfig() {
        return { extra: { eas: { projectId: state.extraProjectId } } };
      },
      get easConfig() {
        return state.easProjectId ? { projectId: state.easProjectId } : null;
      },
    },
  };
});

const easState = (
  jest.requireMock('expo-constants') as {
    __state: { extraProjectId: string; easProjectId: string };
  }
).__state;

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

  beforeEach(() => {
    easState.extraProjectId = '';
    easState.easProjectId = '';
  });

  afterEach(() => {
    if (previous === undefined) {
      delete process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
    } else {
      process.env.EXPO_PUBLIC_EAS_PROJECT_ID = previous;
    }
  });

  it('requests the Expo token with extra.eas.projectId', async () => {
    easState.extraProjectId = 'project-id-placeholder';
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID = 'env-should-not-win';

    await expect(acquireDevicePushToken()).resolves.toBe('ExponentPushToken[device]');
    expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({
      projectId: 'project-id-placeholder',
    });
  });

  it('uses the env project id when extra is empty', () => {
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID = ' project-id-placeholder ';
    expect(readEasProjectId()).toBe('project-id-placeholder');
  });

  it('uses easConfig when extra is empty', () => {
    delete process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
    easState.easProjectId = 'eas-config-id';
    expect(readEasProjectId()).toBe('eas-config-id');
  });

  it('falls back to the committed project id', () => {
    delete process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
    expect(readEasProjectId()).toBe(EAS_PROJECT_ID);
  });
});
