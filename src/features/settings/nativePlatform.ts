import type { PushPlatform } from '../../api/types';

export function nativePushPlatform(os: string): PushPlatform {
  return os === 'ios' ? 'ios' : 'android';
}
