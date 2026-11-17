import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ApiError } from '../src/api/apiError';
import { createFixtureApi, fixtureCameras } from '../src/api/fixtures';
import type { Api, EventRecord } from '../src/api/types';
import { EventDetailScreen } from '../src/features/events/EventDetailScreen';
import { EventsScreen } from '../src/features/events/EventsScreen';

const EVENT_ID = '11111111-2222-4333-8444-555555555555';
const OTHER_ID = '22222222-2222-4333-8444-555555555555';

function sampleEvent(id: string, overrides: Partial<EventRecord> = {}): EventRecord {
  return {
    id,
    cameraId: 'cam1',
    label: 'visit',
    cat: null,
    activity: 'eating',
    confidence: 0.5,
    startedAt: '2026-11-04T15:10:00.000Z',
    endedAt: null,
    predictedLabel: 'label-a',
    snapshotConfidence: 0.5,
    hasSnapshot: false,
    correction: null,
    ...overrides,
  };
}

function listApi(events: EventRecord[], overrides: Partial<Api> = {}) {
  const { deleteEvent: deleteEventOverride, deleteAllEvents: deleteAllOverride, ...rest } = overrides;
  const deleteEvent = jest.fn(deleteEventOverride ?? (async () => undefined));
  const deleteAllEvents = jest.fn(
    deleteAllOverride ?? (async () => ({ deleted: events.length })),
  );
  const api: Api = {
    ...createFixtureApi(),
    getCameras: async () => fixtureCameras,
    getEvents: async () => events,
    ...rest,
    deleteEvent,
    deleteAllEvents,
  };
  return { api, deleteEvent, deleteAllEvents };
}

async function openDelete(testId: string): Promise<void> {
  await screen.findByTestId(testId);
  await act(async () => {
    await Promise.resolve();
  });
  await fireEvent.press(screen.getByTestId(testId));
  expect(screen.getByTestId('confirm-dialog')).toBeTruthy();
}

describe('delete events', () => {
  it('asks before deleting one row, then removes it', async () => {
    const events = [sampleEvent(EVENT_ID), sampleEvent(OTHER_ID, { activity: 'drinking' })];
    const flow = listApi(events);
    await render(<EventsScreen api={flow.api} />);

    await openDelete(`delete-event-${EVENT_ID}`);
    expect(screen.getByText("Delete this event? This can't be undone.")).toBeTruthy();
    await fireEvent.press(screen.getByTestId('confirm-dialog-cancel'));
    expect(flow.deleteEvent).not.toHaveBeenCalled();
    expect(screen.queryByTestId('confirm-dialog')).toBeNull();

    await openDelete(`delete-event-${EVENT_ID}`);
    await fireEvent.press(screen.getByTestId('confirm-dialog-confirm'));

    expect(flow.deleteEvent).toHaveBeenCalledTimes(1);
    expect(flow.deleteEvent).toHaveBeenCalledWith(EVENT_ID);
    expect(screen.queryByTestId(`event-row-${EVENT_ID}`)).toBeNull();
    expect(screen.getByTestId(`event-row-${OTHER_ID}`)).toBeTruthy();
  });

  it('treats a missing event as already deleted', async () => {
    const flow = listApi([sampleEvent(EVENT_ID)], {
      deleteEvent: async () => {
        throw new ApiError(404, `/api/events/${EVENT_ID}`, 'DELETE');
      },
    });
    await render(<EventsScreen api={flow.api} />);
    await openDelete(`delete-event-${EVENT_ID}`);
    await fireEvent.press(screen.getByTestId('confirm-dialog-confirm'));
    expect(await screen.findByText('No events yet.')).toBeTruthy();
    expect(screen.queryByTestId('delete-error')).toBeNull();
  });

  it('shows a server or network error and keeps the row', async () => {
    const failed = listApi([sampleEvent(EVENT_ID)], {
      deleteEvent: async () => {
        throw new ApiError(403, `/api/events/${EVENT_ID}`, 'DELETE');
      },
    });
    const failedView = await render(<EventsScreen api={failed.api} />);
    await openDelete(`delete-event-${EVENT_ID}`);
    await fireEvent.press(screen.getByTestId('confirm-dialog-confirm'));
    expect(await screen.findByText(`DELETE /api/events/${EVENT_ID} failed (403)`)).toBeTruthy();
    expect(screen.getByTestId(`event-row-${EVENT_ID}`)).toBeTruthy();
    failedView.unmount();
  });

  it('shows a network error and keeps the row', async () => {
    const offline = listApi([sampleEvent(EVENT_ID)], {
      deleteEvent: async () => {
        throw new Error('Network request failed');
      },
    });
    await render(<EventsScreen api={offline.api} />);
    await openDelete(`delete-event-${EVENT_ID}`);
    await fireEvent.press(screen.getByTestId('confirm-dialog-confirm'));
    expect(await screen.findByText('Network request failed')).toBeTruthy();
    expect(screen.getByTestId(`event-row-${EVENT_ID}`)).toBeTruthy();
  });

  it('disables confirm while the delete request is in flight', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const flow = listApi([sampleEvent(EVENT_ID)], {
      deleteEvent: () => gate,
    });
    await render(<EventsScreen api={flow.api} />);
    await openDelete(`delete-event-${EVENT_ID}`);
    await fireEvent.press(screen.getByTestId('confirm-dialog-confirm'));
    expect(screen.getByTestId('confirm-dialog-confirm').props.accessibilityState).toMatchObject({
      disabled: true,
    });
    expect(screen.getByTestId(`delete-event-${EVENT_ID}`).props.accessibilityState).toMatchObject({
      disabled: true,
    });
    await act(async () => {
      release();
    });
    expect(screen.queryByTestId(`event-row-${EVENT_ID}`)).toBeNull();
  });

  it('confirms delete-all with the count when the page is complete', async () => {
    const events = [sampleEvent(EVENT_ID), sampleEvent(OTHER_ID, { activity: 'drinking' })];
    const flow = listApi(events, {
      deleteAllEvents: async () => ({ deleted: 2 }),
    });
    await render(<EventsScreen api={flow.api} />);
    await openDelete('delete-all-events');
    expect(screen.getByText("Delete all 2 events? This can't be undone.")).toBeTruthy();
    await fireEvent.press(screen.getByTestId('confirm-dialog-cancel'));
    expect(flow.deleteAllEvents).not.toHaveBeenCalled();

    await openDelete('delete-all-events');
    await fireEvent.press(screen.getByTestId('confirm-dialog-confirm'));
    expect(flow.deleteAllEvents).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Deleted 2 events')).toBeTruthy();
    expect(screen.getByText('No events yet.')).toBeTruthy();
    expect(screen.queryByTestId(`event-row-${EVENT_ID}`)).toBeNull();
  });

  it('omits the count when more events may exist and shows delete-all errors', async () => {
    const events = Array.from({ length: 50 }, (_, index) =>
      sampleEvent(`00000000-0000-4000-8000-${String(index).padStart(12, '0')}`, {
        activity: index === 0 ? 'eating' : 'present',
      }),
    );
    const flow = listApi(events);
    const fullView = await render(<EventsScreen api={flow.api} />);
    await openDelete('delete-all-events');
    expect(screen.getByText("Delete all events? This can't be undone.")).toBeTruthy();
    expect(screen.queryByText(/Delete all \d/)).toBeNull();
    await fireEvent.press(screen.getByTestId('confirm-dialog-cancel'));
    fullView.unmount();
  });

  it('shows a delete-all error and keeps the row', async () => {
    const id = '33333333-2222-4333-8444-555555555555';
    const denied = listApi([sampleEvent(id)], {
      deleteAllEvents: async () => {
        throw new ApiError(500, '/api/events', 'DELETE');
      },
    });
    await render(<EventsScreen api={denied.api} />);
    await openDelete('delete-all-events');
    await fireEvent.press(screen.getByTestId('confirm-dialog-confirm'));
    expect(await screen.findByText('DELETE /api/events failed (500)')).toBeTruthy();
    expect(screen.getByTestId(`event-row-${id}`)).toBeTruthy();
  });

  it('deletes from the detail screen and goes back, including when it is already gone', async () => {
    const event = sampleEvent(EVENT_ID);
    const onBack = jest.fn();
    const deleteEvent = jest.fn(async () => undefined);
    const api: Api = {
      ...createFixtureApi(),
      getEvent: async () => event,
      deleteEvent,
    };
    const detail = await render(<EventDetailScreen api={api} eventId={EVENT_ID} onBack={onBack} />);
    await openDelete('delete-event');
    expect(screen.getByText("Delete this event? This can't be undone.")).toBeTruthy();
    await fireEvent.press(screen.getByTestId('confirm-dialog-cancel'));
    expect(deleteEvent).not.toHaveBeenCalled();
    expect(onBack).not.toHaveBeenCalled();

    await openDelete('delete-event');
    await fireEvent.press(screen.getByTestId('confirm-dialog-confirm'));
    expect(deleteEvent).toHaveBeenCalledWith(EVENT_ID);
    expect(onBack).toHaveBeenCalledTimes(1);
    detail.unmount();
  });

  it('leaves the detail screen when the event is already gone', async () => {
    const event = sampleEvent(EVENT_ID);
    const onBack = jest.fn();
    const api: Api = {
      ...createFixtureApi(),
      getEvent: async () => event,
      deleteEvent: async () => {
        throw new ApiError(404, `/api/events/${EVENT_ID}`, 'DELETE');
      },
    };
    await render(<EventDetailScreen api={api} eventId={EVENT_ID} onBack={onBack} />);
    await openDelete('delete-event');
    await fireEvent.press(screen.getByTestId('confirm-dialog-confirm'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('keeps the detail screen open when delete fails', async () => {
    const event = sampleEvent(EVENT_ID);
    const onBack = jest.fn();
    const api: Api = {
      ...createFixtureApi(),
      getEvent: async () => event,
      deleteEvent: async () => {
        throw new ApiError(500, `/api/events/${EVENT_ID}`, 'DELETE');
      },
    };
    await render(<EventDetailScreen api={api} eventId={EVENT_ID} onBack={onBack} />);
    await openDelete('delete-event');
    await fireEvent.press(screen.getByTestId('confirm-dialog-confirm'));
    expect(await screen.findByText(`DELETE /api/events/${EVENT_ID} failed (500)`)).toBeTruthy();
    expect(onBack).not.toHaveBeenCalled();
    expect(screen.getByTestId('event-detail')).toBeTruthy();
  });
});
