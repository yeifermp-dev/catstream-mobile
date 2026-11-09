import { readCorrection, readEvent, readEventId, readEvents, readLabels } from '../src/api/eventJson';

const EVENT_ID = '11111111-2222-4333-8444-555555555555';

const baseEvent = {
  id: EVENT_ID,
  cameraId: 'cam1',
  label: 'visit',
  cat: 'cat-a',
  activity: 'eating',
  confidence: 0.5,
  startedAt: '2026-11-04T15:10:00.000Z',
  endedAt: null,
};

describe('event JSON', () => {
  it('reads camelCase snapshot fields and keeps label order', () => {
    const event = readEvent({
      ...baseEvent,
      predictedLabel: 'label-b',
      snapshotConfidence: 0,
      hasSnapshot: true,
      correction: {
        label: 'label-a',
        status: 'labeled',
        updatedAt: '2026-11-04T16:00:00.000Z',
      },
    });

    expect(event).toMatchObject({
      id: EVENT_ID,
      predictedLabel: 'label-b',
      snapshotConfidence: 0,
      hasSnapshot: true,
      correction: {
        label: 'label-a',
        status: 'labeled',
        updatedAt: '2026-11-04T16:00:00.000Z',
      },
    });
    expect(readLabels({ labels: ['beta', 'alpha'] })).toEqual({ labels: ['beta', 'alpha'] });
  });

  it('reads the contract snake_case names for the new fields', () => {
    const event = readEvent({
      ...baseEvent,
      predicted_label: 'label-b',
      snapshot_confidence: 0.81,
      has_snapshot: true,
      correction: {
        label: null,
        status: 'skip',
        updated_at: '2026-11-04T16:00:00.000Z',
      },
    });

    expect(event.predictedLabel).toBe('label-b');
    expect(event.snapshotConfidence).toBe(0.81);
    expect(event.hasSnapshot).toBe(true);
    expect(event.correction).toEqual({
      label: null,
      status: 'skip',
      updatedAt: '2026-11-04T16:00:00.000Z',
    });
  });

  it('fills missing snapshot fields and rejects a bad correction or label list', () => {
    const [event] = readEvents([baseEvent]);
    expect(event).toMatchObject({
      predictedLabel: null,
      snapshotConfidence: null,
      hasSnapshot: false,
      correction: null,
    });

    expect(() => readCorrection({ status: 'skip', label: 'label-a' })).toThrow(/invalid/i);
    expect(() => readCorrection({ status: 'labeled', label: null })).toThrow(/invalid/i);
    expect(() => readLabels({ labels: [1] })).toThrow(/invalid/i);
    expect(() => readEvents({ events: [] })).toThrow(/invalid/i);
    expect(readEventId(EVENT_ID)).toBe(EVENT_ID);
    expect(Number.isNaN(Number(EVENT_ID))).toBe(true);
    expect(() => readEvent({ ...baseEvent, id: 12 })).toThrow(/invalid/i);
    expect(() => readEventId(12)).toThrow(/invalid/i);
  });
});
