export const EVENTS_PAGE_SIZE = 50;

export interface EventHide {
  data: unknown;
  ids: ReadonlySet<string>;
  cleared: boolean;
}

export function visibleEvents<T extends { id: string }>(
  loaded: readonly T[],
  hide: EventHide,
  currentData: unknown,
): T[] {
  const hidden = hide.data === currentData ? hide.ids : new Set<string>();
  const cleared = hide.data === currentData && hide.cleared;
  if (cleared) return [];
  return loaded.filter((event) => !hidden.has(event.id));
}

/** A full page can hide older events, so the count is only known for a short page. */
export function knownEventCount(loadedLength: number, visibleLength: number, hasData: boolean): number | null {
  if (!hasData || loadedLength >= EVENTS_PAGE_SIZE) return null;
  return visibleLength;
}

export function deleteAllMessage(count: number | null): string {
  if (count == null) return "Delete all events? This can't be undone.";
  return `Delete all ${count} events? This can't be undone.`;
}

export function nextHide(hide: EventHide, currentData: unknown, id: string): EventHide {
  const cleared = hide.data === currentData && hide.cleared;
  const next = new Set(hide.data === currentData ? hide.ids : []);
  next.add(id);
  return { data: currentData, ids: next, cleared };
}
