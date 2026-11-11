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

/**
 * Event id from the API. It is an opaque UUID string.
 * Do not parse it with Number, parseInt, or BigInt.
 */
export type EventId = string;

export type CorrectionStatus = 'labeled' | 'skip' | 'unclear';

export interface EventCorrection {
  /** Set when status is labeled. Null for skip and unclear. */
  label: string | null;
  status: CorrectionStatus;
  updatedAt: string;
}

export interface EventRecord {
  id: EventId;
  cameraId: string;
  label: string;
  cat: string | null;
  activity: Activity;
  /** Fraction from 0 to 1, or null when the model did not score the event. */
  confidence: number | null;
  startedAt: string;
  endedAt: string | null;
  /** Raw model label for the saved frame, or null when the event has none. */
  predictedLabel: string | null;
  /** Confidence of the saved frame, from 0 to 1, or null. */
  snapshotConfidence: number | null;
  hasSnapshot: boolean;
  correction: EventCorrection | null;
}

export interface LabelsResponse {
  labels: string[];
}

/** PUT /api/events/{id}/correction. Exactly one of these shapes. */
export type CorrectionSubmission = { label: string } | { status: 'skip' | 'unclear' };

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
  getEvent(id: EventId): Promise<EventRecord>;
  getLabels(): Promise<LabelsResponse>;
  /**
   * JPEG for the saved frame, fetched with the same auth as other API calls.
   * Resolves to a data URI so the image view does not issue its own request.
   */
  getEventSnapshot(id: EventId): Promise<string>;
  putEventCorrection(id: EventId, body: CorrectionSubmission): Promise<EventCorrection>;
  /** DELETE /api/events/{id}. 204 on success. 404 when the event is already gone. */
  deleteEvent(id: EventId): Promise<void>;
  /** DELETE /api/events?confirm=all. Returns how many events were removed. */
  deleteAllEvents(): Promise<{ deleted: number }>;
  getDailyStats(query: DailyQuery): Promise<DailyStats>;
  registerPushToken(body: PushTokenRegistration): Promise<void>;
  deletePushToken(token: string): Promise<void>;
  getWebPushPublicKey(): Promise<WebPushPublicKey>;
  registerWebPushSubscription(body: WebPushSubscription): Promise<void>;
  deleteWebPushSubscription(endpoint: string): Promise<void>;
}
