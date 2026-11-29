import { render, screen } from '@testing-library/react-native';

import { createFixtureApi } from '../src/api/fixtures';
import { CamerasScreen } from '../src/features/cameras/CamerasScreen';

jest.mock('../src/components/CameraPlayer', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return {
    CameraPlayer: ({ uri }: { uri: string }) => React.createElement(Text, null, `player:${uri}`),
  };
});

describe('CamerasScreen', () => {
  it('shows camera status and plays only through the API proxy', async () => {
    await render(<CamerasScreen api={createFixtureApi()} />);

    expect(await screen.findByText('Food bowl')).toBeTruthy();
    expect(screen.getByText('Water bowl')).toBeTruthy();
    expect(screen.getByText('Room view')).toBeTruthy();
    expect(screen.getByText('Room')).toBeTruthy();
    expect(screen.getByText('Online')).toBeTruthy();
    expect(screen.getByText('Offline')).toBeTruthy();
    expect(screen.getByText('Unknown')).toBeTruthy();
    expect(screen.getByText('Connected')).toBeTruthy();
    expect(screen.getAllByText('API base URL not configured')).toHaveLength(3);
  });

  it('renders an unknown camera kind without assuming a fixed list', async () => {
    const api = createFixtureApi();
    const cameras = await api.getCameras();
    api.getCameras = async () => [
      ...cameras,
      {
        id: 'cam9',
        name: 'Extra view',
        kind: 'other',
        status: 'online',
        lastSeenAt: null,
        hlsUrl: '/api/video/cam9/index.m3u8',
      },
    ];

    await render(<CamerasScreen api={api} />);

    expect(await screen.findByText('Extra view')).toBeTruthy();
    expect(screen.getByText('Camera')).toBeTruthy();
    expect(screen.getAllByText('API base URL not configured')).toHaveLength(4);
  });
});
