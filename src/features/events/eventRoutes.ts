/** Detail href for an opaque event id. The id is one path segment and is not parsed. */
export function eventDetailHref(eventId: string): string {
  return `/events/${encodeURIComponent(eventId)}`;
}

/**
 * Route and query values are strings. A numeric param is not turned into an id.
 * Returns '' when the value is missing or not a string.
 */
export function eventIdFromRouteParam(value: unknown): string {
  const raw = firstSearchParam(value);
  if (typeof raw !== 'string' || raw.length === 0) return '';
  return raw;
}

/** First value when Expo gives a string or a string list. */
export function firstSearchParam(value: unknown): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return typeof raw === 'string' ? raw : undefined;
}
