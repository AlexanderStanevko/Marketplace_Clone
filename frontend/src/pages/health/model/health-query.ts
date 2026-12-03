import { queryOptions } from '@tanstack/react-query';

import { getHealth } from '../api/get-health';
import { healthFreshnessMs, healthQueryKey } from './health.constants';

export const healthQuery = queryOptions({
  queryKey: healthQueryKey,
  queryFn: ({ signal }) => getHealth(signal),
  staleTime: healthFreshnessMs,
  retry: false,
});
