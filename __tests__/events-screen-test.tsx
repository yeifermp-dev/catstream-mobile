import { act, render, screen } from '@testing-library/react-native';
import { RefreshControl } from 'react-native';

import { createFixtureApi, fixtureCameras } from '../src/api/fixtures';
import type { Api, EventRecord } from '../src/api/types';
import { EventsScreen } from '../src/features/events/EventsScreen';

type RefreshControlMock = {
  latestRef?: { props: { onRefresh?: () => void } } | null;
};

const eating: EventRecord = {
  id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeee1',
  cameraId: 'cam1',
  label: 'eat',
  cat: 'cat-a',
  activity: 'eating',
  confidence: 0.92,
  startedAt: '2026-11-04T15:10:00.000Z',
  endedAt: null,
  predictedLabel: 'label-a',
  snapshotConfidence: 0.92,
  hasSnapshot: true,
  correction: null,
};

const drinking: EventRecord = {
  id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeee2',
  cameraId: 'cam2',
  label: 'drink',
  cat: 'cat-b',
  activity: 'drinking',
  confidence: 0.5,
  startedAt: '2026-11-04T14:00:00.000Z',
  endedAt: null,
  predictedLabel: 'label-b',
  snapshotConfidence: 0.5,
  hasSnapshot: false,
  correction: null,
};

describe('EventsScreen', () => {
  it('lists time, camera, cat, activity, and confidence, and refreshes', async () => {
    let calls = 0;
    const api: Api = {
      ...createFixtureApi(),
      getCameras: async () => fixtureCameras,
      getEvents: async () => {
        calls += 1;
        return calls === 1 ? [eating] : [eating, drinking];
      },
    };

    await render(<EventsScreen api={api} />);

    expect(await screen.findByText('cat-a')).toBeTruthy();
    expect(screen.getByText('Eating')).toBeTruthy();
    expect(screen.getByText('92%')).toBeTruthy();
    expect(screen.getByText('Food bowl')).toBeTruthy();
    expect(screen.queryByText('cat-b')).toBeNull();

    const onRefresh = (RefreshControl as unknown as RefreshControlMock).latestRef?.props.onRefresh;
    expect(onRefresh).toEqual(expect.any(Function));

    await act(async () => {
      onRefresh?.();
    });

    expect(await screen.findByText('cat-b')).toBeTruthy();
    expect(screen.getByText('Drinking')).toBeTruthy();
    expect(calls).toBeGreaterThanOrEqual(2);
  });

  it('shows presence for the room camera instead of a meal', async () => {
    await render(<EventsScreen api={createFixtureApi()} />);

    expect(await screen.findByText('Presence')).toBeTruthy();
    expect(screen.getByText('Room view')).toBeTruthy();
    expect(screen.queryByText('Present')).toBeNull();
  });

  it('shows the event id from a notification', async () => {
    await render(
      <EventsScreen
        api={createFixtureApi()}
        focus={{ eventId: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeee9', cameraId: 'cam1' }}
      />,
    );
    expect(await screen.findByText('Notification aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeee9')).toBeTruthy();
  });
});
