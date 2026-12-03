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
