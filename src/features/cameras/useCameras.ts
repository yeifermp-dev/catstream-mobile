import { useCallback } from 'react';

import type { Api, Camera, HealthResponse } from '../../api/types';
import { useApi } from '../../hooks/useApi';
import { useResource } from '../../hooks/useResource';

export interface CamerasPayload {
  health: HealthResponse;
  cameras: Camera[];
}

export function useCameras(api?: Api) {
  const client = useApi(api);
  const load = useCallback(async (): Promise<CamerasPayload> => {
    const [health, cameras] = await Promise.all([client.getHealth(), client.getCameras()]);
    return { health, cameras };
  }, [client]);
  return useResource(load);
}
