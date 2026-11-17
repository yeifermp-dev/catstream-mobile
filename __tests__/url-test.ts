import { MISSING_API_BASE_URL } from '../src/config/apiBase';
import { appendAccessToken, buildApiUrl, buildRequestTarget, resolveVideoUrl, VideoUrlError } from '../src/api/url';

const base = 'https://api.example.com';

describe('API urls', () => {
  it('joins the base URL and a root path', () => {
    expect(buildApiUrl(`${base}/`, '/health')).toBe(`${base}/health`);
  });

  it('omits empty query values', () => {
    const url = new URL(buildApiUrl(base, '/api/events', { limit: 50, before: undefined, cameraId: '' }));
    expect(url.searchParams.get('limit')).toBe('50');
    expect(url.searchParams.has('before')).toBe(false);
    expect(url.searchParams.has('cameraId')).toBe(false);
  });

  it('appends an access token for players that cannot set headers', () => {
    const playlist = '/api/video/cam1/index.m3u8';
    expect(appendAccessToken(playlist, null)).toBe(playlist);
    expect(appendAccessToken(playlist, 'token a')).toBe(`${playlist}?access_token=token%20a`);
    expect(appendAccessToken(`${playlist}?x=1`, 'tok')).toBe(`${playlist}?x=1&access_token=tok`);
  });

  it('resolves a relative HLS proxy path against the API', () => {
    expect(resolveVideoUrl(base, '/api/video/cam1/index.m3u8')).toBe(
      `${base}/api/video/cam1/index.m3u8`,
    );
  });

  it('accepts an absolute URL that already points at the API proxy', () => {
    expect(resolveVideoUrl(base, `${base}/api/video/cam1/index.m3u8`)).toBe(
      `${base}/api/video/cam1/index.m3u8`,
    );
  });

  it('rejects a media server URL', () => {
    expect(() => resolveVideoUrl(base, 'https://media.example.com/live.m3u8')).toThrow(VideoUrlError);
  });

  it('rejects an API URL outside the video proxy', () => {
    expect(() => resolveVideoUrl(base, `${base}/other/index.m3u8`)).toThrow(VideoUrlError);
  });
});

describe('same-origin base URL', () => {
  const pageOrigin = 'https://example.com';

  it('keeps JSON calls on relative paths with same-origin credentials', () => {
    expect(buildRequestTarget('', '/health', undefined, 'web')).toEqual({
      url: '/health',
      credentials: 'same-origin',
    });
    expect(buildRequestTarget('', '/api/cameras', undefined, 'web').url).toBe('/api/cameras');
    const events = buildRequestTarget('', '/api/events', { limit: 50, before: undefined }, 'web');
    expect(events.url).toBe('/api/events?limit=50');
    expect(events.credentials).toBe('same-origin');
    expect(events.url).not.toContain('api.example.com');
  });

  it('keeps a relative HLS playlist on the page origin', () => {
    const playlist = resolveVideoUrl('', '/api/video/cam1/index.m3u8', {
      platform: 'web',
      pageOrigin,
    });
    expect(playlist).toBe('/api/video/cam1/index.m3u8');
    expect(playlist).not.toContain('api.example.com');
  });

  it('accepts an absolute playlist that matches the page origin and returns a relative path', () => {
    expect(
      resolveVideoUrl('', `${pageOrigin}/api/video/cam1/index.m3u8?token=1`, {
        platform: 'web',
        pageOrigin,
      }),
    ).toBe('/api/video/cam1/index.m3u8?token=1');
  });

  it('rejects a playlist on another host when the base URL is empty', () => {
    expect(() =>
      resolveVideoUrl('', 'https://media.example.com/api/video/cam1/index.m3u8', {
        platform: 'web',
        pageOrigin,
      }),
    ).toThrow(VideoUrlError);
  });

  it('does not turn an empty base URL into the example placeholder', () => {
    expect(buildApiUrl('', '/health')).toBe('/health');
    expect(buildApiUrl('', '/api/video/cam1/index.m3u8')).not.toContain('api.example.com');
  });

  it('reports a missing base URL on native', () => {
    expect(() => buildRequestTarget('', '/health', undefined, 'ios')).toThrow(MISSING_API_BASE_URL);
    expect(() =>
      resolveVideoUrl('', '/api/video/cam1/index.m3u8', { platform: 'android' }),
    ).toThrow(MISSING_API_BASE_URL);
  });
});
