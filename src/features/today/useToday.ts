import { useCallback } from 'react';

import { getDeviceTimeZone, todayInTimeZone } from '../../api/format';
import type { Api, DailyStats } from '../../api/types';
import { useApi } from '../../hooks/useApi';
import { useResource } from '../../hooks/useResource';

export function useToday(api?: Api) {
  const client = useApi(api);
  const load = useCallback((): Promise<DailyStats> => {
    const tz = getDeviceTimeZone();
    return client.getDailyStats({ date: todayInTimeZone(tz), tz });
  }, [client]);
  return useResource(load);
}
