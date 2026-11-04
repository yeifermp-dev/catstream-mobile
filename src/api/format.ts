import type { Activity } from './types';

const ACTIVITY_LABELS: Record<Activity, string> = {
  eating: 'Eating',
  drinking: 'Drinking',
  present: 'Presence',
  human: 'Human',
  empty: 'Empty',
};

const CAMERA_KIND_LABELS: Record<string, string> = {
  food: 'Food',
  water: 'Water',
  room: 'Room',
};

export function formatCameraKind(kind: string): string {
  return CAMERA_KIND_LABELS[kind] ?? 'Camera';
}

export function formatActivity(activity: string): string {
  if (activity in ACTIVITY_LABELS) {
    return ACTIVITY_LABELS[activity as Activity];
  }
  return activity;
}

export function formatConfidence(value: number | null): string {
  if (value == null || Number.isNaN(value)) return '—';
  return `${Math.round(value * 100)}%`;
}

export function formatWhen(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function getDeviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export function todayInTimeZone(timeZone: string, now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  if (!year || !month || !day) {
    return now.toISOString().slice(0, 10);
  }
  return `${year}-${month}-${day}`;
}
