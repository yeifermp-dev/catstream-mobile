import {
  deleteAllMessage,
  EVENTS_PAGE_SIZE,
  knownEventCount,
  nextHide,
  visibleEvents,
  type EventHide,
} from '../src/features/events/eventList';
import { eventDetailHref, eventIdFromRouteParam, firstSearchParam } from '../src/features/events/eventRoutes';
import { labelNames } from '../src/features/events/labels';

const events = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
const page = { events };
const emptyHide: EventHide = { data: null, ids: new Set(), cleared: false };

describe('event list rules', () => {
  it('shows the loaded page until a hide belongs to that page', () => {
    expect(visibleEvents(events, emptyHide, page)).toEqual(events);
    const hidden = nextHide(emptyHide, page, 'b');
    expect(visibleEvents(events, hidden, page).map((event) => event.id)).toEqual(['a', 'c']);
    expect(visibleEvents(events, hidden, { events })).toEqual(events);
  });

  it('clears the visible page without applying an older hide', () => {
    const cleared: EventHide = { data: page, ids: new Set(['a']), cleared: true };
    expect(visibleEvents(events, cleared, page)).toEqual([]);
  });

  it('reports a count only when the loaded page is shorter than the page size', () => {
    expect(knownEventCount(2, 1, true)).toBe(1);
    expect(knownEventCount(EVENTS_PAGE_SIZE, 10, true)).toBeNull();
    expect(knownEventCount(0, 0, false)).toBeNull();
    expect(deleteAllMessage(null)).toBe("Delete all events? This can't be undone.");
    expect(deleteAllMessage(3)).toBe("Delete all 3 events? This can't be undone.");
  });

  it('keeps event ids opaque in routes', () => {
    expect(eventDetailHref('a/b')).toBe('/events/a%2Fb');
    expect(eventIdFromRouteParam(['a/b'])).toBe('a/b');
    expect(eventIdFromRouteParam(undefined)).toBe('');
    expect(firstSearchParam(['cam1'])).toBe('cam1');
    expect(firstSearchParam(undefined)).toBeUndefined();
  });

  it('rejects a labels payload that is not a list of names', () => {
    expect(labelNames({ labels: ['label-a'] })).toEqual(['label-a']);
    expect(() => labelNames(null)).toThrow('Labels response was invalid.');
    expect(() => labelNames({ labels: [''] })).toThrow('Labels response was invalid.');
  });
});
