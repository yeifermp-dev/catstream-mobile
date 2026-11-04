import { Platform } from 'react-native';

import { ensureFreshAccessToken } from './accessStore';
import { getAuthHeaders } from './auth';
import { fixturesEnabled, getConfiguredApiBaseUrl } from './config';
import { createFixtureApi } from './fixtures';
import type { Api, DailyQuery, EventsQuery } from './types';
import { buildRequestTarget } from './url';

export class ApiError extends Error {
  readonly status: number;
  readonly path: string;

  constructor(status: number, path: string) {
    super(`GET ${path} failed (${status})`);
    this.name = 'ApiError';
    this.status = status;
    this.path = path;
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
      throw new ApiError(response.status, path);
    }
    const text = await response.text();
    if (!text) return undefined as T;
    return JSON.parse(text) as T;
  }

  return {
    getHealth: () => request('/health'),
    getCameras: () => request('/api/cameras'),
    getEvents: (query?: EventsQuery) =>
      request('/api/events', {
        limit: query?.limit,
        before: query?.before,
        cameraId: query?.cameraId,
      }),
    getDailyStats: (query: DailyQuery) =>
      request('/api/stats/daily', {
        date: query.date,
        tz: query.tz,
      }),
    registerPushToken: (body) => request('/api/push/tokens', undefined, { method: 'POST', body }),
    deletePushToken: (token) =>
      request(`/api/push/tokens/${encodeURIComponent(token)}`, undefined, { method: 'DELETE' }),
  };
}

export function createApi(): Api {
  return fixturesEnabled() ? createFixtureApi() : createHttpApi();
}

let singleton: Api | null = null;

export function getApi(): Api {
  if (!singleton) singleton = createApi();
  return singleton;
}
