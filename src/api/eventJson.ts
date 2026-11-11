import type { EventCorrection, EventId, EventRecord, LabelsResponse } from './types';

/**
 * Event JSON is camelCase, matching the rest of this client.
 * The shared corrections contract also names the new fields in snake_case
 * (`predicted_label`, `snapshot_confidence`, `has_snapshot`, `updated_at`).
 * Either spelling loads the same screen. Existing fields stay camelCase.
 */

function field(row: Record<string, unknown>, camel: string, snake: string): unknown {
  if (Object.prototype.hasOwnProperty.call(row, camel)) return row[camel];
  return row[snake];
}

function stringOrNull(value: unknown): string | null {
  if (typeof value !== 'string' || value.length === 0) return null;
  return value;
}

function numberOrNull(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return null;
}

export function readLabels(value: unknown): LabelsResponse {
  if (!value || typeof value !== 'object') {
    throw new Error('Labels response was invalid.');
  }
  const labels = (value as { labels?: unknown }).labels;
  if (!Array.isArray(labels)) {
    throw new Error('Labels response was invalid.');
  }
  if (labels.some((label) => typeof label !== 'string' || label.length === 0)) {
    throw new Error('Labels response was invalid.');
  }
  return { labels: [...labels] };
}

export function readCorrection(value: unknown): EventCorrection {
  if (!value || typeof value !== 'object') {
    throw new Error('Correction response was invalid.');
  }
  const row = value as Record<string, unknown>;
  const status = row.status;
  if (status !== 'labeled' && status !== 'skip' && status !== 'unclear') {
    throw new Error('Correction response was invalid.');
  }
  const label = row.label == null ? null : row.label;
  if (label != null && typeof label !== 'string') {
    throw new Error('Correction response was invalid.');
  }
  if (status === 'labeled' && !label) {
    throw new Error('Correction response was invalid.');
  }
  if ((status === 'skip' || status === 'unclear') && label != null) {
    throw new Error('Correction response was invalid.');
  }
  const updated = field(row, 'updatedAt', 'updated_at');
  return {
    label,
    status,
    updatedAt: typeof updated === 'string' ? updated : '',
  };
}

function readOptionalCorrection(value: unknown): EventCorrection | null {
  if (value == null) return null;
  return readCorrection(value);
}

/** Keeps a UUID string. Numeric JSON ids are rejected instead of coerced. */
export function readEventId(value: unknown): EventId {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error('Event response was invalid.');
  }
  return value;
}

export function readEvent(value: unknown): EventRecord {
  if (!value || typeof value !== 'object') {
    throw new Error('Event response was invalid.');
  }
  const row = value as Record<string, unknown>;
  const base = value as EventRecord;
  return {
    id: readEventId(row.id),
    cameraId: base.cameraId,
    label: base.label,
    cat: base.cat,
    activity: base.activity,
    confidence: base.confidence,
    startedAt: base.startedAt,
    endedAt: base.endedAt,
    predictedLabel: stringOrNull(field(row, 'predictedLabel', 'predicted_label')),
    snapshotConfidence: numberOrNull(field(row, 'snapshotConfidence', 'snapshot_confidence')),
    hasSnapshot: field(row, 'hasSnapshot', 'has_snapshot') === true,
    correction: readOptionalCorrection(row.correction),
  };
}

export function readDeletedCount(value: unknown): { deleted: number } {
  if (!value || typeof value !== 'object') {
    throw new Error('Delete response was invalid.');
  }
  const deleted = (value as { deleted?: unknown }).deleted;
  if (typeof deleted !== 'number' || !Number.isInteger(deleted) || deleted < 0) {
    throw new Error('Delete response was invalid.');
  }
  return { deleted };
}

export function readEvents(value: unknown): EventRecord[] {
  if (!Array.isArray(value)) {
    throw new Error('Events response was invalid.');
  }
  return value.map(readEvent);
}
