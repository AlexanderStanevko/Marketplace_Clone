import { readFileSync } from 'node:fs';

import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';

import { getApiErrorKey, i18n } from '@/shared/i18n';

import { ApiError, normalizeApiError } from './api-error';
import { clientErrorCodes, publicErrorCodes } from './error-codes';

function failedResponse(code: string) {
  const headers = new AxiosHeaders();
  const config = { headers };
  return new AxiosError('request failed', undefined, config, undefined, {
    config,
    data: { error: { code, message: 'private backend diagnostic' } },
    headers,
    status: 500,
    statusText: 'Internal Server Error',
  });
}

describe('public API errors', () => {
  it('localizes every code declared in the shared HTTP contract', () => {
    const contract: unknown = JSON.parse(
      readFileSync(new URL('../../../../contracts/error-codes.json', import.meta.url), 'utf8'),
    );
    if (typeof contract !== 'object' || contract === null) {
      throw new Error('Invalid error contract');
    }
    const codes = Object.values(publicErrorCodes);

    expect(codes.sort()).toEqual(Object.keys(contract).sort());
    for (const code of codes) {
      const key = getApiErrorKey(new ApiError(code));
      expect(i18n.exists(key, { ns: 'errors', lng: 'en' })).toBe(true);
    }
  });

  it("uses the stable code without carrying the server's diagnostic into the UI", () => {
    const error = normalizeApiError(failedResponse(publicErrorCodes.internal));

    expect(error.code).toBe(publicErrorCodes.internal);
    expect(error.message).toBe(publicErrorCodes.internal);
    expect(i18n.t(getApiErrorKey(error), { ns: 'errors' })).toBe(
      'The backend encountered an error.',
    );
  });

  it('uses safe fallbacks for unrecognized server errors and transport failures', () => {
    const unknownError = normalizeApiError(failedResponse('UNRECOGNIZED'));
    const transportError = normalizeApiError(new AxiosError('connection refused', 'ERR_NETWORK'));

    expect(unknownError.code).toBe(clientErrorCodes.unexpected);
    expect(transportError.code).toBe(clientErrorCodes.network);
    expect(i18n.t(getApiErrorKey(transportError), { ns: 'errors' })).toBe(
      'The backend could not be reached. Check the connection and try again.',
    );
  });
});
