import { buildApiUrl, resolveVideoUrl, VideoUrlError } from '../src/api/url';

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
