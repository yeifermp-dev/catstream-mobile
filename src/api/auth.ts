/**
 * Single header source for JSON requests and video requests.
 * Returns an empty object until a login flow stores a token in memory.
 * Callers must not mutate the returned object.
 */
const NO_AUTH_HEADERS: Record<string, string> = {};

export function getAuthHeaders(): Record<string, string> {
  return NO_AUTH_HEADERS;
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
