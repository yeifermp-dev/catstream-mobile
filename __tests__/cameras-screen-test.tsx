import { render, screen } from '@testing-library/react-native';

import { createFixtureApi } from '../src/api/fixtures';
import { CamerasScreen } from '../src/screens/CamerasScreen';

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
    expect(screen.getByText('Online')).toBeTruthy();
    expect(screen.getByText('Offline')).toBeTruthy();
    expect(screen.getByText('Connected')).toBeTruthy();
    expect(
      screen.getByText('player:https://api.example.com/api/video/cam1/index.m3u8'),
    ).toBeTruthy();
    expect(
      screen.getByText('player:https://api.example.com/api/video/cam2/index.m3u8'),
    ).toBeTruthy();
  });
});
