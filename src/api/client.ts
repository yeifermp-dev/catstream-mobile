import { getAuthHeaders } from './auth';
import { fixturesEnabled, getApiBaseUrl } from './config';
import { createFixtureApi } from './fixtures';
import type { Api, DailyQuery, EventsQuery } from './types';
import { buildApiUrl } from './url';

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
  baseUrl?: string;
  getAuthHeaders?: () => Record<string, string>;
}

export function createHttpApi(options: HttpApiOptions = {}): Api {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl ?? getApiBaseUrl();
  const authHeaders = options.getAuthHeaders ?? getAuthHeaders;

  async function request<T>(path: string, query?: Query): Promise<T> {
    const response = await fetchImpl(buildApiUrl(baseUrl, path, query), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        ...authHeaders(),
      },
      credentials: 'include',
    });
    if (!response.ok) {
      throw new ApiError(response.status, path);
    }
    return (await response.json()) as T;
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
