import { getConfiguredApiBaseUrl } from '../../config/apiBase';
import type { Camera } from '../../api/types';
import { resolveVideoUrl, VideoUrlError } from '../../api/url';

export interface CameraStream {
  uri: string | null;
  error: string | null;
}

export function streamFor(
  camera: Camera,
  options: { platform: string; pageOrigin: string | null; baseUrl?: string },
): CameraStream {
  try {
    return {
      uri: resolveVideoUrl(options.baseUrl ?? getConfiguredApiBaseUrl(), camera.hlsUrl, {
        platform: options.platform,
        pageOrigin: options.pageOrigin,
      }),
      error: null,
    };
  } catch (err) {
    const message = err instanceof VideoUrlError ? err.message : 'Invalid stream URL';
    return { uri: null, error: message };
  }
}
