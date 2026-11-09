/** JSON contract for catstream-api. Names match the camelCase response fields. */

export type HealthStatus = 'ok' | 'degraded';
export type DatabaseStatus = 'ok' | 'error';

export interface HealthResponse {
  status: HealthStatus;
  database: DatabaseStatus;
}

/** Known values are food, water, and room. Other strings are still rendered. */
export type CameraKind = 'food' | 'water' | 'room';
export type CameraStatus = 'online' | 'offline' | 'unknown';

export interface Camera {
  id: string;
  name: string;
  kind: CameraKind | (string & {});
  status: CameraStatus;
  lastSeenAt: string | null;
  /** Relative to the API base URL. Playlist and segments stay on the HLS proxy. */
  hlsUrl: string;
}

export type Activity = 'eating' | 'drinking' | 'present' | 'human' | 'empty';

export interface EventRecord {
  id: string;
  cameraId: string;
  label: string;
  cat: string | null;
  activity: Activity;
  /** Fraction from 0 to 1, or null when the model did not score the event. */
  confidence: number | null;
  startedAt: string;
  endedAt: string | null;
}

export interface EventsQuery {
  limit?: number;
  /** Exclusive upper bound on startedAt. Events are newest first. */
  before?: string;
  cameraId?: string;
}

export interface DailyCatStats {
  cat: string;
  eating: number;
  drinking: number;
}

export interface DailyStats {
  date: string;
  timezone: string;
  cats: DailyCatStats[];
}

export interface DailyQuery {
  date: string;
  tz: string;
}

export type PushPlatform = 'ios' | 'android';

export interface PushTokenRegistration {
  token: string;
  platform: PushPlatform;
}

export type WebPushPublicKey =
  | { enabled: true; publicKey: string }
  | { enabled: false };

/** PushSubscription.toJSON() fields the web push API stores. */
export interface WebPushSubscription {
  endpoint: string;
  expirationTime: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface Api {
  getHealth(): Promise<HealthResponse>;
  getCameras(): Promise<Camera[]>;
  getEvents(query?: EventsQuery): Promise<EventRecord[]>;
  getDailyStats(query: DailyQuery): Promise<DailyStats>;
  registerPushToken(body: PushTokenRegistration): Promise<void>;
  deletePushToken(token: string): Promise<void>;
  getWebPushPublicKey(): Promise<WebPushPublicKey>;
  registerWebPushSubscription(body: WebPushSubscription): Promise<void>;
  deleteWebPushSubscription(endpoint: string): Promise<void>;
}
