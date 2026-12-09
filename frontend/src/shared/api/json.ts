import { ApiError } from './api-error';
import { clientErrorCodes } from './error-codes';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && value.length === 36 && uuid.test(value);
}

export function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

export function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

export function unexpectedResponse(): never {
  throw new ApiError(clientErrorCodes.unexpected);
}

export function readOwnedPayload(value: unknown, owner: string): unknown {
  if (!isRecord(value) || value.ownerId !== owner) {
    return unexpectedResponse();
  }
  return value.data;
}
