import type {
  Api,
  Camera,
  DailyStats,
  EventRecord,
  EventsQuery,
  HealthResponse,
} from './types';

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
    id: 'evt-5',
    cameraId: 'cam0',
    label: 'present',
    cat: 'cat-a',
    activity: 'present',
    confidence: 0.7,
    startedAt: '2026-11-04T16:00:00.000Z',
    endedAt: null,
  },
  {
    id: 'evt-1',
    cameraId: 'cam1',
    label: 'eat',
    cat: 'cat-a',
    activity: 'eating',
    confidence: 0.92,
    startedAt: '2026-11-04T15:10:00.000Z',
    endedAt: '2026-11-04T15:12:00.000Z',
  },
  {
    id: 'evt-2',
    cameraId: 'cam2',
    label: 'drink',
    cat: 'cat-b',
    activity: 'drinking',
    confidence: 0.81,
    startedAt: '2026-11-04T14:02:00.000Z',
    endedAt: '2026-11-04T14:03:00.000Z',
  },
  {
    id: 'evt-3',
    cameraId: 'cam1',
    label: 'empty',
    cat: null,
    activity: 'empty',
    confidence: null,
    startedAt: '2026-11-04T13:15:00.000Z',
    endedAt: null,
  },
  {
    id: 'evt-4',
    cameraId: 'cam2',
    label: 'human',
    cat: null,
    activity: 'human',
    confidence: 0.64,
    startedAt: '2026-11-04T11:48:00.000Z',
    endedAt: '2026-11-04T11:48:30.000Z',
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

export function createFixtureApi(): Api {
  return {
    async getHealth() {
      return fixtureHealth;
    },
    async getCameras() {
      return fixtureCameras;
    },
    async getEvents(query) {
      return filterEvents(fixtureEvents, query);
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
