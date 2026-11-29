import { useState } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';

import { ApiError } from '../src/api/client';
import { createFixtureApi, fixtureCameras } from '../src/api/fixtures';
import type { Api, CorrectionSubmission, EventRecord } from '../src/api/types';
import { EventDetailScreen } from '../src/features/events/EventDetailScreen';
import { eventDetailHref, eventIdFromRouteParam } from '../src/features/events/eventRoutes';
import { EventsScreen } from '../src/features/events/EventsScreen';

const SNAPSHOT_URI = 'data:image/jpeg;base64,abc';
const EVENT_ID = '11111111-2222-4333-8444-555555555555';

function sampleEvent(overrides: Partial<EventRecord> = {}): EventRecord {
  return {
    id: EVENT_ID,
    cameraId: 'cam1',
    label: 'visit',
    cat: 'cat-a',
    activity: 'eating',
    confidence: 0.5,
    startedAt: '2026-11-04T15:10:00.000Z',
    endedAt: null,
    predictedLabel: 'pred',
    snapshotConfidence: 0.92,
    hasSnapshot: true,
    correction: null,
    ...overrides,
  };
}

function flowApi(options?: {
  event?: EventRecord;
  getEvent?: Api['getEvent'];
  getLabels?: Api['getLabels'];
  getEventSnapshot?: Api['getEventSnapshot'];
  putEventCorrection?: Api['putEventCorrection'];
}) {
  const event = options?.event ?? sampleEvent();
  const getEvent = jest.fn(options?.getEvent ?? (async () => event));
  const getLabels = jest.fn(options?.getLabels ?? (async () => ({ labels: ['beta', 'alpha'] })));
  const getEventSnapshot = jest.fn(options?.getEventSnapshot ?? (async () => SNAPSHOT_URI));
  const putEventCorrection = jest.fn(
    options?.putEventCorrection ??
      (async (_id: string, body: CorrectionSubmission) => {
        if ('label' in body) {
          return {
            label: body.label,
            status: 'labeled' as const,
            updatedAt: '2026-11-04T18:00:00.000Z',
          };
        }
        return {
          label: null,
          status: body.status,
          updatedAt: '2026-11-04T18:00:00.000Z',
        };
      }),
  );
  const api: Api = {
    ...createFixtureApi(),
    getCameras: async () => fixtureCameras,
    getEvents: async () => [event],
    getEvent,
    getLabels,
    getEventSnapshot,
    putEventCorrection,
  };
  return { api, event, getEvent, getLabels, getEventSnapshot, putEventCorrection };
}

function EventFlow({ api }: { api: Api }) {
  const [eventId, setEventId] = useState<string | null>(null);
  if (eventId) {
    return <EventDetailScreen api={api} eventId={eventId} onBack={() => setEventId(null)} />;
  }
  return <EventsScreen api={api} onOpenEvent={setEventId} />;
}

async function openDetail(api: Api): Promise<void> {
  await render(<EventFlow api={api} />);
  await fireEvent.press(await screen.findByTestId(`event-row-${EVENT_ID}`));
  expect(await screen.findByTestId('event-detail')).toBeTruthy();
}

describe('event detail', () => {
  it('builds a detail href from the event id', () => {
    expect(eventDetailHref(EVENT_ID)).toBe(`/events/${EVENT_ID}`);
    expect(Number.isNaN(Number(EVENT_ID))).toBe(true);
    expect(eventIdFromRouteParam(EVENT_ID)).toBe(EVENT_ID);
    expect(eventIdFromRouteParam([EVENT_ID])).toBe(EVENT_ID);
    expect(eventIdFromRouteParam(12)).toBe('');
    expect(eventIdFromRouteParam(undefined)).toBe('');
  });

  it('opens the detail from the list and loads labels in API order', async () => {
    const flow = flowApi();
    await openDetail(flow.api);

    expect(flow.getEvent).toHaveBeenCalledWith(EVENT_ID);
    expect(flow.getLabels).toHaveBeenCalled();
    expect(screen.getByTestId('predicted-label').props.children).toBe('pred');
    expect(screen.getByTestId('predicted-confidence').props.children).toBe('92%');
    expect(await screen.findByTestId('event-snapshot')).toBeTruthy();
    expect(screen.getByTestId('event-snapshot').props.source).toEqual({ uri: SNAPSHOT_URI });
    expect(flow.getEventSnapshot).toHaveBeenCalledWith(EVENT_ID);

    expect(within(screen.getByTestId('choice-label-0')).getByText('beta')).toBeTruthy();
    expect(within(screen.getByTestId('choice-label-1')).getByText('alpha')).toBeTruthy();
    expect(screen.queryByText('gamma')).toBeNull();
    expect(screen.getByTestId('choice-skip')).toBeTruthy();
    expect(screen.getByTestId('choice-unclear')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('event-detail-back'));
    expect(await screen.findByTestId(`event-row-${EVENT_ID}`)).toBeTruthy();
  });

  it('shows loading, then the frame', async () => {
    let resolveEvent: (event: EventRecord) => void = () => undefined;
    const event = sampleEvent();
    const flow = flowApi({
      event,
      getEvent: () =>
        new Promise((resolve) => {
          resolveEvent = resolve;
        }),
    });

    await render(<EventDetailScreen api={flow.api} eventId={EVENT_ID} />);
    expect(screen.getByText('Loading…')).toBeTruthy();

    await act(async () => {
      resolveEvent(event);
    });

    expect(await screen.findByTestId('predicted-label')).toBeTruthy();
  });

  it('submits the selected label and nothing else', async () => {
    const flow = flowApi();
    await openDetail(flow.api);

    await fireEvent.press(screen.getByTestId('correction-submit'));
    expect(flow.putEventCorrection).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('choice-label-0'));
    await fireEvent.press(screen.getByTestId('correction-submit'));

    expect(await screen.findByText('Correction saved.')).toBeTruthy();
    expect(flow.putEventCorrection).toHaveBeenCalledTimes(1);
    expect(flow.putEventCorrection).toHaveBeenCalledWith(EVENT_ID, { label: 'beta' });
    expect(screen.getByText('Current correction: beta')).toBeTruthy();
  });

  it('submits skip without a label', async () => {
    const flow = flowApi();
    await openDetail(flow.api);

    await fireEvent.press(screen.getByTestId('choice-skip'));
    await fireEvent.press(screen.getByTestId('correction-submit'));

    expect(await screen.findByText('Correction saved.')).toBeTruthy();
    expect(flow.putEventCorrection).toHaveBeenCalledWith(EVENT_ID, { status: 'skip' });
    expect(screen.getByText('Current correction: Skip')).toBeTruthy();
  });

  it('submits unclear without a label', async () => {
    const flow = flowApi();
    await openDetail(flow.api);

    await fireEvent.press(screen.getByTestId('choice-unclear'));
    await fireEvent.press(screen.getByTestId('correction-submit'));

    expect(await screen.findByText('Correction saved.')).toBeTruthy();
    expect(flow.putEventCorrection).toHaveBeenCalledWith(EVENT_ID, { status: 'unclear' });
    expect(screen.getByText('Current correction: Unclear')).toBeTruthy();
  });

  it('shows the current correction and keeps that choice selected', async () => {
    const flow = flowApi({
      event: sampleEvent({
        correction: {
          label: null,
          status: 'skip',
          updatedAt: '2026-11-04T16:00:00.000Z',
        },
      }),
    });
    await openDetail(flow.api);

    expect(screen.getByText('Current correction: Skip')).toBeTruthy();
    expect(screen.getByText(/Updated /)).toBeTruthy();
    expect(screen.getByTestId('choice-skip').props.accessibilityState).toMatchObject({
      selected: true,
    });
  });

  it('shows an error when the event cannot be loaded', async () => {
    const failed = flowApi({
      getEvent: async () => {
        throw new ApiError(500, `/api/events/${EVENT_ID}`, 'GET');
      },
    });
    await render(<EventDetailScreen api={failed.api} eventId={EVENT_ID} />);
    expect(await screen.findByText(`GET /api/events/${EVENT_ID} failed (500)`)).toBeTruthy();
  });

  it('shows an error when labels cannot be loaded', async () => {
    const labelsFailed = flowApi({
      getLabels: async () => {
        throw new Error('Labels response was invalid.');
      },
    });
    await render(<EventDetailScreen api={labelsFailed.api} eventId={EVENT_ID} />);
    expect(await screen.findByText('Labels response was invalid.')).toBeTruthy();
  });

  it('shows a submit error and keeps the form', async () => {
    const submitFailed = flowApi({
      putEventCorrection: async () => {
        throw new ApiError(400, `/api/events/${EVENT_ID}/correction`, 'PUT');
      },
    });
    await openDetail(submitFailed.api);
    await fireEvent.press(screen.getByTestId('choice-label-1'));
    await fireEvent.press(screen.getByTestId('correction-submit'));

    expect(await screen.findByText(`PUT /api/events/${EVENT_ID}/correction failed (400)`)).toBeTruthy();
    expect(screen.queryByText('Correction saved.')).toBeNull();
    expect(screen.getByTestId('choice-label-1')).toBeTruthy();
    expect(submitFailed.putEventCorrection).toHaveBeenCalledWith(EVENT_ID, { label: 'alpha' });
  });

  it('shows a missing snapshot without requesting one', async () => {
    const missing = flowApi({
      event: sampleEvent({ hasSnapshot: false, snapshotConfidence: null }),
    });
    await openDetail(missing.api);
    expect(screen.getByText('No snapshot for this event.')).toBeTruthy();
    expect(screen.queryByTestId('event-snapshot')).toBeNull();
    expect(missing.getEventSnapshot).not.toHaveBeenCalled();
  });

  it('shows a snapshot error and still offers a correction', async () => {
    const broken = flowApi({
      getEventSnapshot: async () => {
        throw new Error(`GET /api/events/${EVENT_ID}/snapshot failed (404)`);
      },
    });
    await openDetail(broken.api);
    expect(await screen.findByText(`GET /api/events/${EVENT_ID}/snapshot failed (404)`)).toBeTruthy();
    expect(screen.getByText('Retry snapshot')).toBeTruthy();
    expect(screen.getByTestId('choice-skip')).toBeTruthy();
  });
});
