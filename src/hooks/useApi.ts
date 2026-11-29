import { useMemo } from 'react';

import { getApi } from '../api/client';
import type { Api } from '../api/types';

/** Screen tests pass an Api. Production uses the shared client. */
export function useApi(api?: Api): Api {
  return useMemo(() => api ?? getApi(), [api]);
}
