import type { ApiErrorCode } from '@/shared/api';
import { ApiError, clientErrorCodes, publicErrorCodes } from '@/shared/api';

import type { errors } from './locales/en/errors';

const errorKeys = {
  [publicErrorCodes.internal]: 'internal',
  [publicErrorCodes.methodNotAllowed]: 'methodNotAllowed',
  [publicErrorCodes.notFound]: 'notFound',
  [clientErrorCodes.network]: 'network',
  [clientErrorCodes.unexpected]: 'unexpected',
} satisfies Record<ApiErrorCode, keyof typeof errors>;

export function getApiErrorKey(error: unknown) {
  return error instanceof ApiError ? errorKeys[error.code] : errorKeys[clientErrorCodes.unexpected];
}
