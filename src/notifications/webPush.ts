import { ApiError } from '../api/apiError';
import type { WebPushPublicKey, WebPushSubscription } from '../api/types';

export const WEB_PUSH_SCRIPT = '/sw.js';
export const WEB_PUSH_SCOPE = '/';
export const EVENTS_PATH = '/events';

const VAPID_PUBLIC_KEY_LENGTH = 65;

export interface WebPushEnvironmentSource {
  navigator: {
    userAgent?: string;
    platform?: string;
    maxTouchPoints?: number;
    standalone?: boolean;
    [extra: string]: unknown;
  };
  window: {
    matchMedia?: (query: string) => { matches: boolean };
    [extra: string]: unknown;
  };
}

export interface WebPushEnvironment {
  supported: boolean;
  ios: boolean;
  standalone: boolean;
  showHomeScreenHint: boolean;
}

export interface WebPushSubscriptionHandle {
  endpoint: string;
  toJSON(): {
    endpoint?: string;
    expirationTime?: number | null;
    keys?: { p256dh?: string; auth?: string };
  };
  unsubscribe(): Promise<boolean>;
}

export interface WebPushRegistration {
  pushManager: {
    subscribe(options: {
      userVisibleOnly: boolean;
      applicationServerKey: Uint8Array;
    }): Promise<WebPushSubscriptionHandle>;
    getSubscription(): Promise<WebPushSubscriptionHandle | null>;
  };
}

export interface WebPushBrowser {
  requestPermission: () => Promise<string>;
  registerServiceWorker: () => Promise<WebPushRegistration>;
  getRegistration: () => Promise<WebPushRegistration | null>;
  getPublicKey: () => Promise<WebPushPublicKey>;
  saveSubscription: (body: WebPushSubscription) => Promise<void>;
  deleteSubscription: (endpoint: string) => Promise<void>;
  readSubscribed: () => Promise<boolean>;
}

/** `'serviceWorker' in navigator && 'PushManager' in window`. */
export function webPushSupported(source: { navigator: object; window: object }): boolean {
  return 'serviceWorker' in source.navigator && 'PushManager' in source.window;
}

export function isIosWeb(nav: {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
}): boolean {
  const userAgent = nav.userAgent ?? '';
  if (/iPad|iPhone|iPod/.test(userAgent)) return true;
  return nav.platform === 'MacIntel' && (nav.maxTouchPoints ?? 0) > 1;
}

export function isStandaloneWeb(source: WebPushEnvironmentSource): boolean {
  if (source.navigator.standalone === true) return true;
  return source.window.matchMedia?.('(display-mode: standalone)')?.matches === true;
}

export function inspectWebPushEnvironment(source: WebPushEnvironmentSource): WebPushEnvironment {
  const ios = isIosWeb(source.navigator);
  const standalone = isStandaloneWeb(source);
  return {
    supported: webPushSupported(source),
    ios,
    standalone,
    showHomeScreenHint: ios && !standalone,
  };
}

export function currentWebPushEnvironment(): WebPushEnvironment {
  const nav = (globalThis.navigator ?? {}) as unknown as WebPushEnvironmentSource['navigator'];
  return inspectWebPushEnvironment({
    navigator: nav,
    window: globalThis as unknown as WebPushEnvironmentSource['window'],
  });
}

/** Same-origin path. Protocol-relative and absolute URLs are rejected. */
export function isSafeAppPath(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.charAt(0) === '/' &&
    value.charAt(1) !== '/' &&
    value.charAt(1) !== '\\' &&
    !value.includes('://')
  );
}

export function webPushOpenPath(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const record = data as { type?: unknown; url?: unknown };
  if (record.type !== 'web-push-open' || !isSafeAppPath(record.url)) return null;
  return record.url;
}

export function decodeVapidPublicKey(base64url: string): Uint8Array {
  const trimmed = base64url.trim();
  if (!trimmed) throw new Error('Web push public key is missing');
  const padding = '='.repeat((4 - (trimmed.length % 4)) % 4);
  const base64 = `${trimmed}${padding}`.replace(/-/g, '+').replace(/_/g, '/');
  let raw: string;
  try {
    raw = globalThis.atob(base64);
  } catch {
    throw new Error('Web push public key is invalid');
  }
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  if (bytes.length !== VAPID_PUBLIC_KEY_LENGTH) {
    throw new Error('Web push public key is invalid');
  }
  return bytes;
}

export function subscriptionRecord(json: {
  endpoint?: string;
  expirationTime?: number | null;
  keys?: { p256dh?: string; auth?: string };
}): WebPushSubscription {
  const endpoint = json.endpoint?.trim() ?? '';
  const p256dh = json.keys?.p256dh?.trim() ?? '';
  const auth = json.keys?.auth?.trim() ?? '';
  if (!/^https:\/\//i.test(endpoint)) {
    throw new Error('Push subscription endpoint must use https');
  }
  if (!p256dh || !auth) {
    throw new Error('Push subscription is missing keys');
  }
  return {
    endpoint,
    expirationTime: json.expirationTime ?? null,
    keys: { p256dh, auth },
  };
}

/**
 * Asks for permission before any other await so iOS keeps the call inside the tap.
 */
export async function enableWebPush(input: WebPushBrowser): Promise<WebPushSubscription> {
  const permission = await input.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Notification permission was not granted');
  }
  const registration = await input.registerServiceWorker();
  const key = await input.getPublicKey();
  if (!key.enabled) {
    throw new Error('Web push is not enabled');
  }
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: decodeVapidPublicKey(key.publicKey),
  });
  const body = subscriptionRecord(subscription.toJSON());
  try {
    await input.saveSubscription(body);
  } catch (error) {
    await subscription.unsubscribe().catch(() => undefined);
    throw error;
  }
  return body;
}

export function webPushErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return `Web push request failed (${error.status})`;
  if (error instanceof Error && error.message) return error.message;
  return 'Could not update notifications';
}

export async function disableWebPush(input: WebPushBrowser): Promise<void> {
  const registration = await input.getRegistration();
  const subscription = registration ? await registration.pushManager.getSubscription() : null;
  if (!subscription) return;
  const endpoint = subscription.endpoint;
  await subscription.unsubscribe();
  await input.deleteSubscription(endpoint);
}
