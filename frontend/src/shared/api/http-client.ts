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
  return sendJSON('POST', path, data, headers);
}

export async function sendJSON(
  method: 'POST' | 'PATCH' | 'DELETE',
  path: string,
  data?: object,
  headers?: Record<string, string>,
  signal?: AbortSignal,
): Promise<unknown> {
  try {
    const response = await client.request<unknown>({
      method,
      url: path,
      data,
      ...(headers ? { headers } : {}),
      ...(signal ? { signal } : {}),
    });
    return response.data;
  } catch (error) {
    throw isCancel(error) ? error : normalizeApiError(error);
  }
}
