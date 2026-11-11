import { ApiError } from './apiError';
import type {
  Api,
  Camera,
  CorrectionSubmission,
  DailyStats,
  EventCorrection,
  EventRecord,
  EventsQuery,
  HealthResponse,
} from './types';

/** Generic sample labels. The model list comes from GET /api/labels, not from here. */
export const fixtureLabels = ['label-a', 'label-b', 'label-c'];

const FIXTURE_SNAPSHOT_JPEG =
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAUDBAQEAwUEBAQFBQUGBwwIBwcHBw8LCwkMEQ8SEhEPERETFhwXExQaFRERGCEYGh0dHx8fExciJCIeJBweHx7/2wBDAQUFBQcGBw4ICA4eFBEUHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh7/wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDzeiiiv0U+NP/Z';

export const fixtureHealth: HealthResponse = {
  status: 'ok',
  database: 'ok',
};

export const fixtureCameras: Camera[] = [
  {
    id: 'cam0',
    name: 'Room view',
    kind: 'room',
    status: 'unknown',
    lastSeenAt: null,
    hlsUrl: '/api/video/cam0/index.m3u8',
  },
  {
    id: 'cam1',
    name: 'Food bowl',
    kind: 'food',
    status: 'online',
    lastSeenAt: '2026-11-04T15:04:00.000Z',
    hlsUrl: '/api/video/cam1/index.m3u8',
  },
  {
    id: 'cam2',
    name: 'Water bowl',
    kind: 'water',
    status: 'offline',
    lastSeenAt: '2026-11-04T12:40:00.000Z',
    hlsUrl: '/api/video/cam2/index.m3u8',
  },
];

export const fixtureEvents: EventRecord[] = [
  {
    id: '11111111-2222-4333-8444-555555555551',
    cameraId: 'cam0',
    label: 'present',
    cat: 'cat-a',
    activity: 'present',
    confidence: 0.7,
    startedAt: '2026-11-04T16:00:00.000Z',
    endedAt: null,
    predictedLabel: 'label-a',
    snapshotConfidence: 0.7,
    hasSnapshot: true,
    correction: null,
  },
  {
    id: '11111111-2222-4333-8444-555555555552',
    cameraId: 'cam1',
    label: 'eat',
    cat: 'cat-a',
    activity: 'eating',
    confidence: 0.92,
    startedAt: '2026-11-04T15:10:00.000Z',
    endedAt: '2026-11-04T15:12:00.000Z',
    predictedLabel: 'label-b',
    snapshotConfidence: 0.92,
    hasSnapshot: true,
    correction: {
      label: 'label-a',
      status: 'labeled',
      updatedAt: '2026-11-04T15:20:00.000Z',
    },
  },
  {
    id: '11111111-2222-4333-8444-555555555553',
    cameraId: 'cam2',
    label: 'drink',
    cat: 'cat-b',
    activity: 'drinking',
    confidence: 0.81,
    startedAt: '2026-11-04T14:02:00.000Z',
    endedAt: '2026-11-04T14:03:00.000Z',
    predictedLabel: 'label-a',
    snapshotConfidence: 0.81,
    hasSnapshot: true,
    correction: null,
  },
  {
    id: '11111111-2222-4333-8444-555555555554',
    cameraId: 'cam1',
    label: 'empty',
    cat: null,
    activity: 'empty',
    confidence: null,
    startedAt: '2026-11-04T13:15:00.000Z',
    endedAt: null,
    predictedLabel: null,
    snapshotConfidence: null,
    hasSnapshot: false,
    correction: null,
  },
  {
    id: '11111111-2222-4333-8444-555555555555',
    cameraId: 'cam2',
    label: 'human',
    cat: null,
    activity: 'human',
    confidence: 0.64,
    startedAt: '2026-11-04T11:48:00.000Z',
    endedAt: '2026-11-04T11:48:30.000Z',
    predictedLabel: 'label-c',
    snapshotConfidence: 0.64,
    hasSnapshot: true,
    correction: {
      label: null,
      status: 'unclear',
      updatedAt: '2026-11-04T12:00:00.000Z',
    },
  },
];

export const fixtureDailyStats: DailyStats = {
  date: '2026-11-04',
  timezone: 'UTC',
  cats: [
    { cat: 'cat-a', eating: 4, drinking: 2 },
    { cat: 'cat-b', eating: 1, drinking: 3 },
  ],
};

export function filterEvents(events: EventRecord[], query: EventsQuery = {}): EventRecord[] {
  const limit = query.limit ?? 50;
  let rows = [...events].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  if (query.cameraId) {
    rows = rows.filter((event) => event.cameraId === query.cameraId);
  }
  if (query.before) {
    rows = rows.filter((event) => event.startedAt < query.before!);
  }
  return rows.slice(0, limit);
}

function missingEvent(method: string, id: string): ApiError {
  return new ApiError(404, `/api/events/${encodeURIComponent(id)}`, method);
}

function correctionFromSubmission(body: CorrectionSubmission): EventCorrection {
  if ('label' in body) {
    return {
      label: body.label,
      status: 'labeled',
      updatedAt: '2026-11-04T18:00:00.000Z',
    };
  }
  return {
    label: null,
    status: body.status,
    updatedAt: '2026-11-04T18:00:00.000Z',
  };
}

export function createFixtureApi(): Api {
  const corrections = new Map<string, EventCorrection>();
  let events = fixtureEvents.map((event) => ({ ...event }));

  function findEvent(id: string, method: string): EventRecord {
    const event = events.find((item) => item.id === id);
    if (!event) throw missingEvent(method, id);
    return event;
  }

  function saved(event: EventRecord): EventRecord {
    const correction = corrections.get(event.id);
    return correction ? { ...event, correction } : event;
  }

  return {
    async getHealth() {
      return fixtureHealth;
    },
    async getCameras() {
      return fixtureCameras;
    },
    async getEvents(query) {
      return filterEvents(events, query).map(saved);
    },
    async getEvent(id) {
      return saved(findEvent(id, 'GET'));
    },
    async getLabels() {
      return { labels: [...fixtureLabels] };
    },
    async getEventSnapshot(id) {
      const event = findEvent(id, 'GET');
      if (!event.hasSnapshot) {
        throw new ApiError(404, `/api/events/${encodeURIComponent(id)}/snapshot`, 'GET');
      }
      return `data:image/jpeg;base64,${FIXTURE_SNAPSHOT_JPEG}`;
    },
    async putEventCorrection(id, body) {
      findEvent(id, 'PUT');
      const correction = correctionFromSubmission(body);
      corrections.set(id, correction);
      return correction;
    },
    async deleteEvent(id) {
      findEvent(id, 'DELETE');
      events = events.filter((event) => event.id !== id);
      corrections.delete(id);
    },
    async deleteAllEvents() {
      const deleted = events.length;
      events = [];
      corrections.clear();
      return { deleted };
    },
    async getDailyStats(query) {
      return {
        date: query.date,
        timezone: query.tz,
        cats: fixtureDailyStats.cats,
      };
    },
    async registerPushToken() {},
    async deletePushToken() {},
    async getWebPushPublicKey() {
      return { enabled: false };
    },
    async registerWebPushSubscription() {},
    async deleteWebPushSubscription() {},
  };
}
