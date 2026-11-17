import { ApiError } from '../src/api/apiError';
import { nativePushPlatform } from '../src/features/settings/nativePlatform';
import { webPushErrorMessage } from '../src/notifications/webPush';

describe('native push platform', () => {
  it('maps ios and treats every other os as android', () => {
    expect(nativePushPlatform('ios')).toBe('ios');
    expect(nativePushPlatform('android')).toBe('android');
    expect(nativePushPlatform('web')).toBe('android');
  });
});

describe('web push errors', () => {
  it('includes the status for an API error and keeps other messages', () => {
    expect(webPushErrorMessage(new ApiError(404, '/api/push/web/subscriptions', 'POST'))).toBe(
      'Web push request failed (404)',
    );
    expect(webPushErrorMessage(new Error('Notification permission was not granted'))).toBe(
      'Notification permission was not granted',
    );
    expect(webPushErrorMessage(new Error(''))).toBe('Could not update notifications');
    expect(webPushErrorMessage(null)).toBe('Could not update notifications');
  });
});
