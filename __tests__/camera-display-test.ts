import { fixtureCameras } from '../src/api/fixtures';
import type { HealthResponse } from '../src/api/types';
import { cameraAccent, healthLabel } from '../src/features/cameras/cameraDisplay';
import { streamFor } from '../src/features/cameras/cameraStream';
import { colors } from '../src/theme';

describe('camera display', () => {
  it('names the health line and the accent for a camera kind', () => {
    const ok: HealthResponse = { status: 'ok', database: 'ok' };
    expect(healthLabel(ok)).toBe('Connected');
    expect(healthLabel({ status: 'degraded', database: 'error' })).toBe('Degraded · database error');
    expect(healthLabel({ status: 'degraded', database: 'ok' })).toBe('Degraded');
    expect(cameraAccent('food')).toBe(colors.food);
    expect(cameraAccent('water')).toBe(colors.water);
    expect(cameraAccent('room')).toBe(colors.room);
    expect(cameraAccent('other')).toBe(colors.muted);
  });

  it('keeps a proxy playlist and surfaces an invalid stream', () => {
    const baseUrl = 'https://api.example.com';
    const camera = fixtureCameras[1];
    expect(
      streamFor(camera, { platform: 'web', pageOrigin: 'https://example.com', baseUrl }).uri,
    ).toBe(`${baseUrl}/api/video/cam1/index.m3u8`);
    const rejected = streamFor(
      { ...camera, hlsUrl: 'https://media.example.com/live.m3u8' },
      { platform: 'web', pageOrigin: 'https://example.com', baseUrl },
    );
    expect(rejected.uri).toBeNull();
    expect(rejected.error).toBe('Video URL must use the API HLS proxy.');
  });
});
