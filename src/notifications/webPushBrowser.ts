import type { WebPushPublicKey, WebPushSubscription } from '../api/types';
import {
  WEB_PUSH_SCOPE,
  WEB_PUSH_SCRIPT,
  type WebPushBrowser,
  type WebPushRegistration,
  webPushOpenPath,
} from './webPush';

type ServiceWorkerContainerLike = {
  register(
    script: string,
    options: { scope: string; updateViaCache: 'none' },
  ): Promise<WebPushRegistration>;
  getRegistration(scope?: string): Promise<WebPushRegistration | undefined>;
  addEventListener(type: 'message', listener: (event: Event) => void): void;
  removeEventListener(type: 'message', listener: (event: Event) => void): void;
};

type NotificationLike = {
  requestPermission: () => Promise<string>;
};

function serviceWorkerContainer(): ServiceWorkerContainerLike | null {
  const nav = (globalThis as { navigator?: { serviceWorker?: ServiceWorkerContainerLike } }).navigator;
  return nav?.serviceWorker ?? null;
}

export function requestBrowserNotificationPermission(): Promise<string> {
  const notification = (globalThis as { Notification?: NotificationLike }).Notification;
  if (!notification?.requestPermission) return Promise.resolve('denied');
  return notification.requestPermission();
}

export function registerBrowserServiceWorker(): Promise<WebPushRegistration> {
  const container = serviceWorkerContainer();
  if (!container) return Promise.reject(new Error('Service workers are not available'));
  return container.register(WEB_PUSH_SCRIPT, { scope: WEB_PUSH_SCOPE, updateViaCache: 'none' });
}

export async function browserRegistration(): Promise<WebPushRegistration | null> {
  const container = serviceWorkerContainer();
  if (!container) return null;
  return (await container.getRegistration(WEB_PUSH_SCOPE)) ?? null;
}

export function createWebPushBrowser(api: {
  getWebPushPublicKey(): Promise<WebPushPublicKey>;
  registerWebPushSubscription(body: WebPushSubscription): Promise<void>;
  deleteWebPushSubscription(endpoint: string): Promise<void>;
}): WebPushBrowser {
  return {
    requestPermission: requestBrowserNotificationPermission,
    registerServiceWorker: registerBrowserServiceWorker,
    getRegistration: browserRegistration,
    getPublicKey: () => api.getWebPushPublicKey(),
    saveSubscription: (body) => api.registerWebPushSubscription(body),
    deleteSubscription: (endpoint) => api.deleteWebPushSubscription(endpoint),
    readSubscribed: async () => {
      const registration = await browserRegistration();
      if (!registration) return false;
      const subscription = await registration.pushManager.getSubscription();
      return subscription != null;
    },
  };
}

export function listenForWebPushOpen(navigate: (path: string) => void): () => void {
  const container = serviceWorkerContainer();
  if (!container) return () => undefined;
  const onMessage = (event: Event) => {
    const path = webPushOpenPath((event as MessageEvent).data);
    if (path) navigate(path);
  };
  container.addEventListener('message', onMessage);
  return () => container.removeEventListener('message', onMessage);
}
