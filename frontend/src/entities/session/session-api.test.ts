import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError, clientErrorCodes, getJSON, postJSON, publicErrorCodes } from '@/shared/api';
import type * as apiModule from '@/shared/api';

import { endSession, establishSession, sessionQuery } from './session-api';

vi.mock('@/shared/api', async (importOriginal) => ({
  ...(await importOriginal<typeof apiModule>()),
  getJSON: vi.fn(),
  postJSON: vi.fn(),
}));

const first = {
  user: {
    id: '98c56808-d9d2-48dd-a635-5501fd799e9f',
    email: 'first@example.invalid',
    displayName: 'First',
  },
  csrfToken: 'A'.repeat(43),
};
const second = {
  user: {
    id: '818328ac-309d-4c5f-9f60-1fcc9d4777fd',
    email: 'second@example.invalid',
    displayName: 'Second',
  },
  csrfToken: 'B'.repeat(43),
};
const credentials = { email: second.user.email, password: 'synthetic input' };
const client = new QueryClient();
const missing = new ApiError(publicErrorCodes.authenticationRequired);
const network = new ApiError(clientErrorCodes.network);

afterEach(() => {
  client.clear();
  vi.resetAllMocks();
});

describe('canonical identity cache', () => {
  it('caches a 401 as a fresh signed-out result across mounts', async () => {
    vi.mocked(getJSON).mockRejectedValueOnce(missing);
    expect(await client.fetchQuery(sessionQuery)).toBeNull();

    const observer = new QueryObserver(client, sessionQuery);
    const unsubscribe = observer.subscribe(() => undefined);

    expect(observer.getCurrentResult()).toMatchObject({ status: 'success', data: null });
    expect(getJSON).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it('revalidates on focus and reconnect only after the session is stale', async () => {
    client.setQueryData(sessionQuery.queryKey, first);
    const observer = new QueryObserver(client, sessionQuery);
    const unsubscribe = observer.subscribe(() => undefined);
    const cache = client.getQueryCache();

    cache.onFocus();
    cache.onOnline();
    expect(getJSON).not.toHaveBeenCalled();

    vi.mocked(getJSON).mockResolvedValueOnce(second).mockRejectedValueOnce(missing);
    client.setQueryData(sessionQuery.queryKey, first, { updatedAt: 1 });
    cache.onFocus();
    await vi.waitFor(() => expect(client.getQueryData(sessionQuery.queryKey)).toEqual(second));
    client.setQueryData(sessionQuery.queryKey, second, { updatedAt: 1 });
    cache.onOnline();
    await vi.waitFor(() => expect(client.getQueryData(sessionQuery.queryKey)).toBeNull());

    expect(getJSON).toHaveBeenCalledTimes(2);
    unsubscribe();
  });

  it('writes registration, login and logout directly to the fresh cache', async () => {
    vi.mocked(postJSON).mockResolvedValueOnce(first).mockResolvedValueOnce(second);

    await establishSession(client, { ...credentials, displayName: first.user.displayName });
    expect(await client.fetchQuery(sessionQuery)).toEqual(first);
    await establishSession(client, credentials);
    expect(await client.fetchQuery(sessionQuery)).toEqual(second);
    await endSession(client);

    expect(await client.fetchQuery(sessionQuery)).toBeNull();
    expect(getJSON).not.toHaveBeenCalled();
  });

  it('preserves cached identity on a network failure and clears it on a later 401', async () => {
    client.setQueryData(sessionQuery.queryKey, first, { updatedAt: 1 });
    vi.mocked(getJSON).mockRejectedValueOnce(network).mockRejectedValueOnce(missing);

    await expect(client.fetchQuery(sessionQuery)).rejects.toBe(network);
    expect(client.getQueryData(sessionQuery.queryKey)).toEqual(first);
    expect(await client.fetchQuery(sessionQuery)).toBeNull();
    expect(getJSON).toHaveBeenCalledTimes(2);
  });

  it('revalidates active session data when a mutation may have succeeded', async () => {
    client.setQueryData(sessionQuery.queryKey, first);
    vi.mocked(postJSON).mockRejectedValueOnce(network);
    vi.mocked(getJSON).mockResolvedValueOnce(second);
    const observer = new QueryObserver(client, sessionQuery);
    const unsubscribe = observer.subscribe(() => undefined);

    await expect(establishSession(client, credentials)).rejects.toBe(network);
    await vi.waitFor(() => expect(client.getQueryData(sessionQuery.queryKey)).toEqual(second));

    expect(getJSON).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it('cancels an obsolete session fetch and clears account data during an account switch', async () => {
    const account = ['account', 'fixture'];
    const publicData = ['catalog', 'fixture'];
    client.setQueryData(sessionQuery.queryKey, first, { updatedAt: 1 });
    client.setQueryData(account, { private: true });
    client.setQueryData(publicData, { public: true });
    let activeSignal: AbortSignal | undefined;
    vi.mocked(getJSON).mockImplementationOnce((_path, signal) => {
      activeSignal = signal;
      return new Promise((resolve) => signal.addEventListener('abort', () => resolve(first)));
    });
    vi.mocked(postJSON).mockResolvedValueOnce(second);
    const obsolete = client.fetchQuery(sessionQuery).catch(() => undefined);

    await establishSession(client, credentials);
    await obsolete;

    expect(activeSignal?.aborted).toBe(true);
    expect(client.getQueryData(sessionQuery.queryKey)).toEqual(second);
    expect(client.getQueryData(account)).toBeUndefined();
    expect(client.getQueryData(publicData)).toEqual({ public: true });
  });
});
