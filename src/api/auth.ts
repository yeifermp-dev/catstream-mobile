/**
 * Header source for API and video requests.
 * Callers must not mutate the returned object.
 * The only sign-in token is the Microsoft Entra access token on web.
 */
const NO_AUTH_HEADERS: Record<string, string> = {};

let entraAccessToken: string | null = null;

/** Latest Entra access token for sync callers such as the video player. */
export function rememberEntraAccessToken(token: string | null): void {
  entraAccessToken = token && token.length > 0 ? token : null;
}

export function getAuthHeaders(): Record<string, string> {
  if (!entraAccessToken) return NO_AUTH_HEADERS;
  return { Authorization: `Bearer ${entraAccessToken}` };
}

export function bearerToken(headers: Record<string, string>): string | null {
  const value = headers.Authorization ?? headers.authorization;
  if (!value) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(value.trim());
  return match?.[1] ?? null;
}

export type HeaderSink = {
  setRequestHeader: (name: string, value: string) => void;
};

/** Used by the web HLS loader so video requests share getAuthHeaders(). */
export function applyAuthHeaders(
  sink: HeaderSink,
  headers: Record<string, string> = getAuthHeaders(),
): void {
  for (const [name, value] of Object.entries(headers)) {
    sink.setRequestHeader(name, value);
  }
}
