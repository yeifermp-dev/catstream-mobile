import { ApiError, createHttpApi } from '../src/api/client';
import type { HealthResponse } from '../src/api/types';

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
    json: async () => body,
  } as Response;
}

describe('http client', () => {
  const baseUrl = 'https://api.example.com';

  it('sends auth headers and browser credentials', async () => {
    const fetchImpl = jest.fn(async () => jsonResponse({ status: 'ok', database: 'ok' } satisfies HealthResponse));
    const api = createHttpApi({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      baseUrl,
      getAuthHeaders: () => ({ 'cf-access-token': 'test-token' }),
    });

    await api.getHealth();

    expect(fetchImpl).toHaveBeenCalledWith(`${baseUrl}/health`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'cf-access-token': 'test-token',
      },
      credentials: 'include',
    });
  });

  it('requests events with limit, before, and cameraId', async () => {
    let requested = '';
    const fetchImpl = jest.fn(async (input: RequestInfo | URL) => {
      requested = String(input);
      return jsonResponse([]);
    });
    const api = createHttpApi({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      baseUrl,
    });

    await api.getEvents({
      limit: 50,
      before: '2026-11-04T00:00:00.000Z',
      cameraId: 'cam1',
    });

    const url = new URL(requested);
    expect(`${url.origin}${url.pathname}`).toBe(`${baseUrl}/api/events`);
    expect(url.searchParams.get('limit')).toBe('50');
    expect(url.searchParams.get('before')).toBe('2026-11-04T00:00:00.000Z');
    expect(url.searchParams.get('cameraId')).toBe('cam1');
  });

  it('requests daily stats with date and time zone', async () => {
    let requested = '';
    const fetchImpl = jest.fn(async (input: RequestInfo | URL) => {
      requested = String(input);
      return jsonResponse({ date: '2026-11-04', timezone: 'UTC', cats: [] });
    });
    const api = createHttpApi({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      baseUrl,
    });

    await api.getDailyStats({ date: '2026-11-04', tz: 'UTC' });

    const url = new URL(requested);
    expect(`${url.origin}${url.pathname}`).toBe(`${baseUrl}/api/stats/daily`);
    expect(url.searchParams.get('date')).toBe('2026-11-04');
    expect(url.searchParams.get('tz')).toBe('UTC');
  });

  it('uses a relative URL and same-origin cookies when the web base URL is empty', async () => {
    const fetchImpl = jest.fn(async () => jsonResponse({ status: 'ok', database: 'ok' } satisfies HealthResponse));
    const api = createHttpApi({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      baseUrl: '',
      platform: 'web',
    });

    await api.getHealth();

    expect(fetchImpl).toHaveBeenCalledWith('/health', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'same-origin',
    });
  });

  it('does not call the network on native when the base URL is empty', async () => {
    const fetchImpl = jest.fn();
    const api = createHttpApi({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      baseUrl: '',
      platform: 'ios',
    });

    await expect(api.getCameras()).rejects.toThrow('API base URL not configured');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('reads the web push public key and posts or deletes a subscription', async () => {
    const subscription = {
      endpoint: 'https://api.example.com/push/subscription',
      expirationTime: null,
      keys: { p256dh: 'p256dh-key', auth: 'auth-key' },
    };
    const fetchImpl = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/vapid-public-key')) return jsonResponse({ publicKey: 'public-key' });
      return jsonResponse(undefined, 204);
    });
    const api = createHttpApi({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      baseUrl,
    });

    await expect(api.getWebPushPublicKey()).resolves.toEqual({
      enabled: true,
      publicKey: 'public-key',
    });
    await api.registerWebPushSubscription(subscription);
    await api.deleteWebPushSubscription(subscription.endpoint);

    expect(fetchImpl).toHaveBeenNthCalledWith(1, `${baseUrl}/api/push/web/vapid-public-key`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    });
    expect(fetchImpl).toHaveBeenNthCalledWith(2, `${baseUrl}/api/push/web/subscriptions`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(subscription),
    });
    expect(fetchImpl).toHaveBeenNthCalledWith(3, `${baseUrl}/api/push/web/subscriptions`, {
      method: 'DELETE',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ endpoint: subscription.endpoint }),
    });
  });

  it('treats a disabled or missing web push key as off', async () => {
    const disabledFetch = jest.fn(async () => jsonResponse({ enabled: false }));
    const disabled = createHttpApi({
      fetchImpl: disabledFetch as unknown as typeof fetch,
      baseUrl,
    });
    await expect(disabled.getWebPushPublicKey()).resolves.toEqual({ enabled: false });

    const missingFetch = jest.fn(async () => jsonResponse(undefined, 404));
    const missing = createHttpApi({
      fetchImpl: missingFetch as unknown as typeof fetch,
      baseUrl: '',
      platform: 'web',
    });
    await expect(missing.getWebPushPublicKey()).resolves.toEqual({ enabled: false });
    expect(missingFetch).toHaveBeenCalledWith('/api/push/web/vapid-public-key', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'same-origin',
    });
  });

  it('sends the web push key request with same-origin cookies', async () => {
    const fetchImpl = jest.fn(async () => jsonResponse({ publicKey: 'public-key' }));
    const api = createHttpApi({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      baseUrl: '',
      platform: 'web',
    });

    await api.getWebPushPublicKey();

    expect(fetchImpl).toHaveBeenCalledWith('/api/push/web/vapid-public-key', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'same-origin',
    });
  });

  it('throws when the API responds with an error status', async () => {
    const fetchImpl = jest.fn(async () => jsonResponse({ error: 'nope' }, 401));
    const api = createHttpApi({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      baseUrl,
    });

    await expect(api.getCameras()).rejects.toBeInstanceOf(ApiError);
  });
});
