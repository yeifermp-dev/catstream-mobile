import type { WebPushPublicKey } from '../src/api/types';
import {
  decodeVapidPublicKey,
  disableWebPush,
  enableWebPush,
  EVENTS_PATH,
  inspectWebPushEnvironment,
  isSafeAppPath,
  subscriptionRecord,
  webPushOpenPath,
  webPushSupported,
  type WebPushBrowser,
  type WebPushRegistration,
  type WebPushSubscriptionHandle,
} from '../src/notifications/webPush';

function publicKey(): string {
  return base64url(publicKeyBytes());
}

function publicKeyBytes(): Uint8Array {
  const bytes = new Uint8Array(65);
  bytes[0] = 4;
  bytes[64] = 9;
  return bytes;
}

function base64url(bytes: Uint8Array): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 6) {
      bits -= 6;
      output += alphabet[(value >> bits) & 63];
    }
  }
  if (bits > 0) output += alphabet[(value << (6 - bits)) & 63];
  return output;
}

function subscription(endpoint = 'https://api.example.com/push/subscription'): WebPushSubscriptionHandle {
  return {
    endpoint,
    toJSON: () => ({
      endpoint,
      expirationTime: null,
      keys: { p256dh: 'p256dh-key', auth: 'auth-key' },
    }),
    unsubscribe: jest.fn(async () => true),
  };
}

function registration(current: WebPushSubscriptionHandle | null = null): WebPushRegistration & {
  subscribe: jest.Mock;
} {
  const created = subscription();
  const subscribe = jest.fn(async () => created);
  return {
    subscribe,
    pushManager: {
      subscribe,
      getSubscription: jest.fn(async () => current),
    },
  };
}

function browser(overrides: Partial<WebPushBrowser> = {}): WebPushBrowser {
  const registered = registration();
  return {
    requestPermission: jest.fn(async () => 'granted'),
    registerServiceWorker: jest.fn(async () => registered),
    getRegistration: jest.fn(async () => registered),
    getPublicKey: jest.fn(async () => ({ enabled: true as const, publicKey: publicKey() })),
    saveSubscription: jest.fn(async () => undefined),
    deleteSubscription: jest.fn(async () => undefined),
    readSubscribed: jest.fn(async () => false),
    ...overrides,
  };
}

describe('web push feature detection', () => {
  it('requires serviceWorker on navigator and PushManager on window', () => {
    expect(
      webPushSupported({
        navigator: { serviceWorker: undefined },
        window: { PushManager: undefined },
      }),
    ).toBe(true);
    expect(webPushSupported({ navigator: {}, window: { PushManager: function PushManager() {} } })).toBe(
      false,
    );
    expect(webPushSupported({ navigator: { serviceWorker: {} }, window: {} })).toBe(false);
  });

  it('asks for the Home Screen on iOS outside standalone mode', () => {
    const iphone = inspectWebPushEnvironment({
      navigator: {
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_4 like Mac OS X)',
        serviceWorker: {},
      },
      window: {},
    });
    expect(iphone.ios).toBe(true);
    expect(iphone.standalone).toBe(false);
    expect(iphone.showHomeScreenHint).toBe(true);
    expect(iphone.supported).toBe(false);

    const ipadDesktop = inspectWebPushEnvironment({
      navigator: {
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)',
        platform: 'MacIntel',
        maxTouchPoints: 5,
      },
      window: { matchMedia: () => ({ matches: false }) },
    });
    expect(ipadDesktop.showHomeScreenHint).toBe(true);

    const installed = inspectWebPushEnvironment({
      navigator: {
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_4 like Mac OS X)',
        standalone: true,
        serviceWorker: {},
      },
      window: {
        PushManager: function PushManager() {},
        matchMedia: () => ({ matches: false }),
      },
    });
    expect(installed.showHomeScreenHint).toBe(false);
    expect(installed.supported).toBe(true);
    expect(installed.standalone).toBe(true);
  });

  it('shows the control on a browser with push and no Home Screen hint', () => {
    const firefoxAndroid = inspectWebPushEnvironment({
      navigator: {
        userAgent: 'Mozilla/5.0 (Android 14; Mobile; rv:128.0) Gecko/128.0 Firefox/128.0',
        serviceWorker: {},
      },
      window: { PushManager: function PushManager() {} },
    });
    expect(firefoxAndroid.ios).toBe(false);
    expect(firefoxAndroid.showHomeScreenHint).toBe(false);
    expect(firefoxAndroid.supported).toBe(true);
  });
});

describe('web push subscribe', () => {
  it('requests permission before subscribing and posts the subscription', async () => {
    const order: string[] = [];
    const registered = registration();
    let release: (value: string) => void = () => undefined;
    const actions = browser({
      requestPermission: jest.fn(
        () =>
          new Promise<string>((resolve) => {
            order.push('permission');
            release = resolve;
          }),
      ),
      registerServiceWorker: jest.fn(async () => {
        order.push('register');
        return registered;
      }),
      getPublicKey: jest.fn(async () => {
        order.push('key');
        return { enabled: true, publicKey: publicKey() };
      }),
      saveSubscription: jest.fn(async () => {
        order.push('save');
      }),
    });

    const pending = enableWebPush(actions);
    expect(order).toEqual(['permission']);
    expect(actions.registerServiceWorker).not.toHaveBeenCalled();
    release('granted');
    const saved = await pending;
    expect(order).toEqual(['permission', 'register', 'key', 'save']);
    expect(saved.endpoint).toBe('https://api.example.com/push/subscription');
    expect(registered.pushManager.subscribe).toHaveBeenCalledWith({
      userVisibleOnly: true,
      applicationServerKey: decodeVapidPublicKey(publicKey()),
    });
    expect(actions.saveSubscription).toHaveBeenCalledWith({
      endpoint: 'https://api.example.com/push/subscription',
      expirationTime: null,
      keys: { p256dh: 'p256dh-key', auth: 'auth-key' },
    });
  });

  it('stops when permission is denied or the API has web push disabled', async () => {
    const denied = browser({ requestPermission: jest.fn(async () => 'denied') });
    await expect(enableWebPush(denied)).rejects.toThrow(/permission/i);
    expect(denied.registerServiceWorker).not.toHaveBeenCalled();

    const disabled = browser({
      getPublicKey: jest.fn(async (): Promise<WebPushPublicKey> => ({ enabled: false })),
    });
    await expect(enableWebPush(disabled)).rejects.toThrow(/not enabled/);
    expect(disabled.saveSubscription).not.toHaveBeenCalled();
  });

  it('unsubscribes locally when the server rejects the subscription', async () => {
    const created = subscription();
    const registered = registration();
    registered.pushManager.subscribe = jest.fn(async () => created);
    const actions = browser({
      registerServiceWorker: jest.fn(async () => registered),
      saveSubscription: jest.fn(async () => {
        throw new Error('Web push request failed (500)');
      }),
    });

    await expect(enableWebPush(actions)).rejects.toThrow(/500/);
    expect(created.unsubscribe).toHaveBeenCalled();
  });

  it('rejects an http endpoint and a public key that is not 65 bytes', () => {
    expect(() =>
      subscriptionRecord({
        endpoint: 'http://api.example.com/push',
        keys: { p256dh: 'p256dh-key', auth: 'auth-key' },
      }),
    ).toThrow(/https/);
    expect(decodeVapidPublicKey(publicKey())[0]).toBe(4);
    expect(() => decodeVapidPublicKey(base64url(new Uint8Array([1, 2, 3])))).toThrow(/invalid/);
    expect(Array.from(decodeVapidPublicKey(publicKey()))).toEqual(Array.from(publicKeyBytes()));
  });
});

describe('web push unsubscribe', () => {
  it('unsubscribes and deletes the caller subscription', async () => {
    const order: string[] = [];
    const current = subscription();
    current.unsubscribe = jest.fn(async () => {
      order.push('unsubscribe');
      return true;
    });
    const registered = registration(current);
    const actions = browser({
      getRegistration: jest.fn(async () => registered),
      deleteSubscription: jest.fn(async (endpoint: string) => {
        order.push(`delete:${endpoint}`);
      }),
    });

    await disableWebPush(actions);
    expect(order).toEqual([
      'unsubscribe',
      'delete:https://api.example.com/push/subscription',
    ]);
  });

  it('does nothing when the browser has no subscription', async () => {
    const actions = browser({
      getRegistration: jest.fn(async () => null),
    });
    await disableWebPush(actions);
    expect(actions.deleteSubscription).not.toHaveBeenCalled();
  });
});

describe('web push navigation messages', () => {
  it('accepts a same-origin path and ignores anything else', () => {
    expect(isSafeAppPath(EVENTS_PATH)).toBe(true);
    expect(isSafeAppPath('/events?eventId=evt-1')).toBe(true);
    expect(isSafeAppPath('https://api.example.com/events')).toBe(false);
    expect(isSafeAppPath('//api.example.com/events')).toBe(false);
    expect(webPushOpenPath({ type: 'web-push-open', url: '/events' })).toBe('/events');
    expect(webPushOpenPath({ type: 'web-push-open', url: 'https://api.example.com/events' })).toBeNull();
    expect(webPushOpenPath({ type: 'other', url: '/events' })).toBeNull();
  });
});
