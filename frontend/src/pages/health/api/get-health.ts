import { ApiError, clientErrorCodes, endpoints, getJSON } from '@/shared/api';

import { healthStatus } from '../model/health.constants';
import type { HealthResponse } from './health.types';

export async function getHealth(signal: AbortSignal): Promise<HealthResponse> {
  const response = await getJSON(endpoints.health, signal);

  if (
    typeof response !== 'object' ||
    response === null ||
    !('status' in response) ||
    response.status !== healthStatus
  ) {
    throw new ApiError(clientErrorCodes.unexpected);
  }

  return { status: response.status };
}
