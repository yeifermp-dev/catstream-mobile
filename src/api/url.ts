export class VideoUrlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'VideoUrlError';
  }
}

type Query = Record<string, string | number | undefined>;

export function buildApiUrl(baseUrl: string, path: string, query?: Query): string {
  const root = baseUrl.replace(/\/$/, '');
  if (!/^https?:\/\//i.test(root)) {
    throw new Error('API base URL must be an absolute http(s) URL.');
  }
  const suffix = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${root}${suffix}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

/** Resolve an HLS playlist URL. It must stay on this API's /api/video proxy. */
export function resolveVideoUrl(baseUrl: string, hlsUrl: string): string {
  if (hlsUrl.startsWith('/')) {
    const resolved = buildApiUrl(baseUrl, hlsUrl);
    assertProxyUrl(baseUrl, resolved);
    return resolved;
  }

  let parsed: URL;
  try {
    parsed = new URL(hlsUrl);
  } catch {
    throw new VideoUrlError('Video URL must be a relative API path.');
  }
  assertProxyUrl(baseUrl, parsed.toString());
  return parsed.toString();
}

function assertProxyUrl(baseUrl: string, candidate: string): void {
  const base = new URL(baseUrl);
  const video = new URL(candidate);
  if (video.origin !== base.origin || !video.pathname.startsWith('/api/video/')) {
    throw new VideoUrlError('Video URL must use the API HLS proxy.');
  }
}
