import { isAxiosError } from 'axios';

import type { ApiErrorCode, PublicErrorCode } from './api-error.types';
import { clientErrorCodes, publicErrorCodes } from './error-codes';

const publicCodes: ReadonlySet<unknown> = new Set(Object.values(publicErrorCodes));

export class ApiError extends Error {
  constructor(readonly code: ApiErrorCode) {
    super(code);
  }
}

function isPublicErrorCode(value: unknown): value is PublicErrorCode {
  return publicCodes.has(value);
}

export function normalizeApiError(error: unknown) {
  if (isAxiosError<unknown, unknown>(error)) {
    if (!error.response) {
      return new ApiError(clientErrorCodes.network);
    }

    const body = error.response.data;
    if (
      typeof body === 'object' &&
      body !== null &&
      'error' in body &&
      typeof body.error === 'object' &&
      body.error !== null &&
      'code' in body.error &&
      isPublicErrorCode(body.error.code)
    ) {
      return new ApiError(body.error.code);
    }
  }

  return new ApiError(clientErrorCodes.unexpected);
}
