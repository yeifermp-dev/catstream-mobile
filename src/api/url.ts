import { MISSING_API_BASE_URL } from '../config/apiBase';

export class VideoUrlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'VideoUrlError';
  }
}

type Query = Record<string, string | number | undefined>;

export interface VideoResolveOptions {
  platform?: string;
  pageOrigin?: string | null;
}

export interface RequestTarget {
  url: string;
  credentials: 'omit' | 'same-origin';
}

export function buildApiUrl(baseUrl: string, path: string, query?: Query): string {
  const suffix = path.startsWith('/') ? path : `/${path}`;
  const root = baseUrl.trim().replace(/\/$/, '');
  if (!root) {
    return withQuery(suffix, query);
  }
  if (!/^https?:\/\//i.test(root)) {
    throw new Error('API base URL must be an absolute http(s) URL.');
  }
  const url = new URL(`${root}${suffix}`);
  appendQuery(url, query);
  return url.toString();
}

/** JSON request URL. An empty base is same-origin on web and a hard error on native. */
export function buildRequestTarget(
  baseUrl: string,
  path: string,
  query: Query | undefined,
  platform: string,
): RequestTarget {
  const root = baseUrl.trim().replace(/\/$/, '');
  if (!root) {
    if (platform !== 'web') {
      throw new Error(MISSING_API_BASE_URL);
    }
    return { url: buildApiUrl('', path, query), credentials: 'same-origin' };
  }
  return { url: buildApiUrl(root, path, query), credentials: 'omit' };
}

/**
 * Resolve an HLS playlist URL. It must stay on the API /api/video proxy.
 * An empty base on web keeps a same-origin relative URL so the player and
 * any relative segment URLs use the page origin.
 */
export function resolveVideoUrl(
  baseUrl: string,
  hlsUrl: string,
  options?: VideoResolveOptions,
): string {
  const root = baseUrl.trim().replace(/\/$/, '');
  if (!root) {
    return resolveSameOriginVideo(hlsUrl, options);
  }
  if (hlsUrl.startsWith('/')) {
    const resolved = buildApiUrl(root, hlsUrl);
    assertProxyUrl(root, resolved);
    return resolved;
  }

  let parsed: URL;
  try {
    parsed = new URL(hlsUrl);
  } catch {
    throw new VideoUrlError('Video URL must be a relative API path.');
  }
  assertProxyUrl(root, parsed.toString());
  return parsed.toString();
}

function resolveSameOriginVideo(hlsUrl: string, options?: VideoResolveOptions): string {
  const platform = options?.platform ?? 'native';
  if (platform !== 'web') {
    throw new VideoUrlError(MISSING_API_BASE_URL);
  }
  if (hlsUrl.startsWith('/')) {
    if (!pathOnly(hlsUrl).startsWith('/api/video/')) {
      throw new VideoUrlError('Video URL must use the API HLS proxy.');
    }
    return hlsUrl;
  }

  let parsed: URL;
  try {
    parsed = new URL(hlsUrl);
  } catch {
    throw new VideoUrlError('Video URL must be a relative API path.');
  }
  const origin = options?.pageOrigin?.trim().replace(/\/$/, '') ?? '';
  if (!origin) {
    throw new VideoUrlError(MISSING_API_BASE_URL);
  }
  let page: URL;
  try {
    page = new URL(origin);
  } catch {
    throw new VideoUrlError(MISSING_API_BASE_URL);
  }
  if (parsed.origin !== page.origin || !parsed.pathname.startsWith('/api/video/')) {
    throw new VideoUrlError('Video URL must use the API HLS proxy.');
  }
  return `${parsed.pathname}${parsed.search}`;
}

function assertProxyUrl(baseUrl: string, candidate: string): void {
  const base = new URL(baseUrl);
  const video = new URL(candidate);
  if (video.origin !== base.origin || !video.pathname.startsWith('/api/video/')) {
    throw new VideoUrlError('Video URL must use the API HLS proxy.');
  }
}

function pathOnly(value: string): string {
  const query = value.indexOf('?');
  return query === -1 ? value : value.slice(0, query);
}

/**
 * Safari's native HLS element cannot set Authorization. The API accepts
 * access_token on /api/video/* for that case. hls.js should keep using headers.
 */
export function appendAccessToken(url: string, token: string | null): string {
  if (!token) return url;
  const hashAt = url.indexOf('#');
  const hash = hashAt === -1 ? '' : url.slice(hashAt);
  const withoutHash = hashAt === -1 ? url : url.slice(0, hashAt);
  const joiner = withoutHash.includes('?') ? '&' : '?';
  return `${withoutHash}${joiner}access_token=${encodeURIComponent(token)}${hash}`;
}

function withQuery(path: string, query?: Query): string {
  const params = new URLSearchParams();
  appendQuery(params, query);
  const encoded = params.toString();
  return encoded ? `${path}?${encoded}` : path;
}

function appendQuery(target: { searchParams: URLSearchParams } | URLSearchParams, query?: Query): void {
  if (!query) return;
  const params = target instanceof URLSearchParams ? target : target.searchParams;
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  }
}
