import { encodeBase64 } from '../src/api/bytes';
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

  it('throws when the API responds with an error status', async () => {
    const fetchImpl = jest.fn(async () => jsonResponse({ error: 'nope' }, 401));
    const api = createHttpApi({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      baseUrl,
    });

    await expect(api.getCameras()).rejects.toBeInstanceOf(ApiError);
  });

  it('loads labels in order and one event', async () => {
    const fetchImpl = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/labels')) {
        return jsonResponse({ labels: ['beta', 'alpha'] });
      }
      return jsonResponse({
        id: '11111111-2222-4333-8444-555555555555',
        cameraId: 'cam1',
        label: 'visit',
        cat: 'cat-a',
        activity: 'eating',
        confidence: 0.4,
        startedAt: '2026-11-04T15:10:00.000Z',
        endedAt: null,
        predicted_label: 'beta',
        snapshot_confidence: 0.4,
        has_snapshot: true,
        correction: null,
      });
    });
    const api = createHttpApi({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      baseUrl,
    });

    await expect(api.getLabels()).resolves.toEqual({ labels: ['beta', 'alpha'] });
    await expect(api.getEvent('11111111-2222-4333-8444-555555555555')).resolves.toMatchObject({
      predictedLabel: 'beta',
      snapshotConfidence: 0.4,
      hasSnapshot: true,
      correction: null,
    });
    expect(String(fetchImpl.mock.calls[1]?.[0])).toBe(`${baseUrl}/api/events/11111111-2222-4333-8444-555555555555`);
  });

  it('puts a label, skip, or unclear correction and nothing else', async () => {
    const bodies: string[] = [];
    const fetchImpl = jest.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      bodies.push(String(init?.body));
      const sent = JSON.parse(String(init?.body)) as { label?: string; status?: string };
      if (sent.label) {
        return jsonResponse({
          label: sent.label,
          status: 'labeled',
          updatedAt: '2026-11-04T18:00:00.000Z',
        });
      }
      return jsonResponse({
        label: null,
        status: sent.status,
        updated_at: '2026-11-04T18:00:00.000Z',
      });
    });
    const api = createHttpApi({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      baseUrl,
      getAuthHeaders: () => ({ Authorization: 'Bearer test-token' }),
    });

    await expect(api.putEventCorrection('11111111-2222-4333-8444-555555555555', { label: 'label-a' })).resolves.toEqual({
      label: 'label-a',
      status: 'labeled',
      updatedAt: '2026-11-04T18:00:00.000Z',
    });
    await expect(api.putEventCorrection('11111111-2222-4333-8444-555555555555', { status: 'skip' })).resolves.toMatchObject({
      label: null,
      status: 'skip',
    });
    await expect(api.putEventCorrection('11111111-2222-4333-8444-555555555555', { status: 'unclear' })).resolves.toMatchObject({
      status: 'unclear',
      updatedAt: '2026-11-04T18:00:00.000Z',
    });

    expect(bodies).toEqual([
      JSON.stringify({ label: 'label-a' }),
      JSON.stringify({ status: 'skip' }),
      JSON.stringify({ status: 'unclear' }),
    ]);
    const init = fetchImpl.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe('PUT');
    expect(init.credentials).toBe('include');
    expect(init.headers).toEqual({
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: 'Bearer test-token',
    });
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe(`${baseUrl}/api/events/11111111-2222-4333-8444-555555555555/correction`);
  });

  it('loads a snapshot with bearer auth on native and same-origin cookies on web', async () => {
    const bytes = Uint8Array.from([1, 2, 3, 4]);
    const fetchImpl = jest.fn(async () => ({
      ok: true,
      status: 200,
      arrayBuffer: async () => bytes.buffer,
    }) as Response);

    const native = createHttpApi({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      baseUrl,
      platform: 'ios',
      getAuthHeaders: () => ({ Authorization: 'Bearer test-token' }),
    });
    await expect(native.getEventSnapshot('11111111-2222-4333-8444-555555555555')).resolves.toBe(
      `data:image/jpeg;base64,${encodeBase64(bytes)}`,
    );
    expect(fetchImpl).toHaveBeenCalledWith(`${baseUrl}/api/events/11111111-2222-4333-8444-555555555555/snapshot`, {
      method: 'GET',
      headers: {
        Accept: 'image/jpeg',
        Authorization: 'Bearer test-token',
      },
      credentials: 'include',
    });

    fetchImpl.mockClear();
    const web = createHttpApi({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      baseUrl: '',
      platform: 'web',
      getAuthHeaders: () => ({}),
    });
    await web.getEventSnapshot('a/b');
    expect(fetchImpl).toHaveBeenCalledWith('/api/events/a%2Fb/snapshot', {
      method: 'GET',
      headers: { Accept: 'image/jpeg' },
      credentials: 'same-origin',
    });
  });

  it('rejects a failed correction and an empty snapshot', async () => {
    const fetchImpl = jest.fn(async (input: RequestInfo | URL) => {
      if (String(input).endsWith('/snapshot')) {
        return {
          ok: true,
          status: 200,
          arrayBuffer: async () => new ArrayBuffer(0),
        } as Response;
      }
      return jsonResponse({ error: 'unknown label' }, 400);
    });
    const api = createHttpApi({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      baseUrl,
    });

    await expect(api.putEventCorrection('missing', { status: 'skip' })).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      method: 'PUT',
    });
    await expect(api.getEventSnapshot('11111111-2222-4333-8444-555555555555')).rejects.toThrow('Snapshot was empty.');
  });
});
