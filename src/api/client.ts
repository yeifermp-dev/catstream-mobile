import { Platform } from 'react-native';

import { ensureFreshAccessToken } from './accessStore';
import { getAuthHeaders } from './auth';
import { encodeBase64 } from './bytes';
import { fixturesEnabled, getConfiguredApiBaseUrl } from './config';
import { readCorrection, readEvent, readEvents, readLabels } from './eventJson';
import { createFixtureApi } from './fixtures';
import type { Api, DailyQuery, EventsQuery, WebPushPublicKey } from './types';
import { buildRequestTarget } from './url';

export class ApiError extends Error {
  readonly status: number;
  readonly path: string;
  readonly method: string;

  constructor(status: number, path: string, method = 'GET') {
    super(`${method} ${path} failed (${status})`);
    this.name = 'ApiError';
    this.status = status;
    this.path = path;
    this.method = method;
  }
}

type Query = Record<string, string | number | undefined>;

export interface HttpApiOptions {
  fetchImpl?: typeof fetch;
  /** Pass '' for an empty configuration. Omit to read the app config. */
  baseUrl?: string;
  platform?: string;
  getAuthHeaders?: () => Record<string, string>;
}

export function createHttpApi(options: HttpApiOptions = {}): Api {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl !== undefined ? options.baseUrl : getConfiguredApiBaseUrl();
  const platform = options.platform ?? Platform.OS;
  const authHeaders = options.getAuthHeaders ?? getAuthHeaders;

  async function request<T>(
    path: string,
    query?: Query,
    init?: { method?: string; body?: unknown },
  ): Promise<T> {
    await ensureFreshAccessToken(fetchImpl);
    const target = buildRequestTarget(baseUrl, path, query, platform);
    const response = await fetchImpl(target.url, {
      method: init?.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(init?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...authHeaders(),
      },
      credentials: target.credentials,
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
    if (!response.ok) {
      throw new ApiError(response.status, path, init?.method ?? 'GET');
    }
    const text = await response.text();
    if (!text) return undefined as T;
    return JSON.parse(text) as T;
  }

  async function requestBytes(path: string): Promise<Uint8Array> {
    await ensureFreshAccessToken(fetchImpl);
    const target = buildRequestTarget(baseUrl, path, undefined, platform);
    const response = await fetchImpl(target.url, {
      method: 'GET',
      headers: {
        Accept: 'image/jpeg',
        ...authHeaders(),
      },
      credentials: target.credentials,
    });
    if (!response.ok) {
      throw new ApiError(response.status, path, 'GET');
    }
    if (typeof response.arrayBuffer !== 'function') {
      throw new Error('Snapshot response could not be read.');
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength === 0) {
      throw new Error('Snapshot was empty.');
    }
    return bytes;
  }

  return {
    getHealth: () => request('/health'),
    getCameras: () => request('/api/cameras'),
    getEvents: async (query?: EventsQuery) =>
      readEvents(
        await request('/api/events', {
          limit: query?.limit,
          before: query?.before,
          cameraId: query?.cameraId,
        }),
      ),
    getEvent: async (id: string) => readEvent(await request(eventPath(id))),
    getLabels: async () => readLabels(await request('/api/labels')),
    getEventSnapshot: async (id: string) => {
      const bytes = await requestBytes(snapshotPath(id));
      return `data:image/jpeg;base64,${encodeBase64(bytes)}`;
    },
    putEventCorrection: async (id, body) =>
      readCorrection(
        await request(correctionPath(id), undefined, {
          method: 'PUT',
          body,
        }),
      ),
    getDailyStats: (query: DailyQuery) =>
      request('/api/stats/daily', {
        date: query.date,
        tz: query.tz,
      }),
    registerPushToken: (body) => request('/api/push/tokens', undefined, { method: 'POST', body }),
    deletePushToken: (token) =>
      request(`/api/push/tokens/${encodeURIComponent(token)}`, undefined, { method: 'DELETE' }),
    getWebPushPublicKey: async () => {
      try {
        return parseWebPushPublicKey(await request<unknown>('/api/push/web/vapid-public-key'));
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return { enabled: false };
        throw error;
      }
    },
    registerWebPushSubscription: (body) =>
      request('/api/push/web/subscriptions', undefined, { method: 'POST', body }),
    deleteWebPushSubscription: (endpoint) =>
      request('/api/push/web/subscriptions', undefined, { method: 'DELETE', body: { endpoint } }),
  };
}

export function parseWebPushPublicKey(body: unknown): WebPushPublicKey {
  if (!body || typeof body !== 'object') {
    throw new Error('Web push public key is missing');
  }
  const record = body as { enabled?: unknown; publicKey?: unknown };
  if (record.enabled === false) return { enabled: false };
  if (typeof record.publicKey === 'string' && record.publicKey.trim()) {
    return { enabled: true, publicKey: record.publicKey.trim() };
  }
  throw new Error('Web push public key is missing');
}

function eventPath(id: string): string {
  return `/api/events/${encodeURIComponent(id)}`;
}

function correctionPath(id: string): string {
  return `${eventPath(id)}/correction`;
}

function snapshotPath(id: string): string {
  return `${eventPath(id)}/snapshot`;
}

export function createApi(): Api {
  return fixturesEnabled() ? createFixtureApi() : createHttpApi();
}

let singleton: Api | null = null;

export function getApi(): Api {
  if (!singleton) singleton = createApi();
  return singleton;
}
