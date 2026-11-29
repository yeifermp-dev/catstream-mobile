import type { HealthResponse } from '../../api/types';
import { colors } from '../../theme';

export function cameraAccent(kind: string): string {
  if (kind === 'food') return colors.food;
  if (kind === 'water') return colors.water;
  if (kind === 'room') return colors.room;
  return colors.muted;
}

export function healthLabel(health: HealthResponse): string {
  if (health.status === 'ok' && health.database === 'ok') return 'Connected';
  if (health.database === 'error') return 'Degraded · database error';
  return 'Degraded';
}

export const CAMERA_GRID_BREAKPOINT = 760;
