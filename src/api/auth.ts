import type { AccessSession } from './accessFlow';

/**
 * Single header source for JSON requests and video requests.
 * Callers must not mutate the returned object.
 * Web stays empty and uses the Access cookie. Native sends the Managed OAuth
 * access token as a bearer token after sign-in.
 */
const NO_AUTH_HEADERS: Record<string, string> = {};

let session: AccessSession | null = null;

export function rememberAccessSession(next: AccessSession | null): void {
  session = next;
}

export function currentAccessSession(): AccessSession | null {
  return session;
}

export function getAuthHeaders(): Record<string, string> {
  if (!session?.accessToken) return NO_AUTH_HEADERS;
  return { Authorization: `Bearer ${session.accessToken}` };
}

export type HeaderSink = {
  setRequestHeader: (name: string, value: string) => void;
};

/** Used by the web HLS loader (hls.js xhrSetup) so video requests share getAuthHeaders(). */
export function applyAuthHeaders(
  sink: HeaderSink,
  headers: Record<string, string> = getAuthHeaders(),
): void {
  for (const [name, value] of Object.entries(headers)) {
    sink.setRequestHeader(name, value);
  }
}
