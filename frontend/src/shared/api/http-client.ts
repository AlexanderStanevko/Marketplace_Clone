import axios, { isCancel } from 'axios';

import { apiBaseURL, requestTimeoutMs } from '@/shared/config';

import { normalizeApiError } from './api-error';

const client = axios.create({
  baseURL: apiBaseURL,
  timeout: requestTimeoutMs,
  allowAbsoluteUrls: false,
});

export async function getJSON(path: string, signal: AbortSignal): Promise<unknown> {
  try {
    const response = await client.get<unknown>(path, { signal });
    return response.data;
  } catch (error) {
    throw isCancel(error) ? error : normalizeApiError(error);
  }
}

export async function postJSON(
  path: string,
  data?: object,
  headers?: Record<string, string>,
): Promise<unknown> {
  try {
    const response = await client.post<unknown>(path, data, headers ? { headers } : undefined);
    return response.data;
  } catch (error) {
    throw isCancel(error) ? error : normalizeApiError(error);
  }
}
