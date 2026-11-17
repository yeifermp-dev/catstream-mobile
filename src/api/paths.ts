export const ApiPath = {
  health: '/health',
  cameras: '/api/cameras',
  events: '/api/events',
  labels: '/api/labels',
  dailyStats: '/api/stats/daily',
  pushTokens: '/api/push/tokens',
  webPushPublicKey: '/api/push/web/vapid-public-key',
  webPushSubscriptions: '/api/push/web/subscriptions',
} as const;

export function eventPath(id: string): string {
  return `${ApiPath.events}/${encodeURIComponent(id)}`;
}

export function correctionPath(id: string): string {
  return `${eventPath(id)}/correction`;
}

export function snapshotPath(id: string): string {
  return `${eventPath(id)}/snapshot`;
}

export function pushTokenPath(token: string): string {
  return `${ApiPath.pushTokens}/${encodeURIComponent(token)}`;
}
