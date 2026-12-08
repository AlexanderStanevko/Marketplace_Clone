import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import {
  ApiError,
  clientErrorCodes,
  getJSON,
  isRecord,
  isUuid,
  postJSON,
  publicErrorCodes,
} from '@/shared/api';

import { accountQueryNamespace, sessionQueryPolicy } from './session-policy';
import type { Login, Registration, Session } from './session.types';

const endpoints = {
  me: '/auth/me',
  login: '/auth/login',
  register: '/auth/register',
  logout: '/auth/logout',
} as const;
const csrfHeader = 'X-CSRF-Token';
const sessionKey = ['identity', 'session'] as const;
const sessionFilter = { queryKey: sessionKey, exact: true };
const sessionChannelName = 'marketplace-session';
const sessionChanged = 'session-changed';
const csrfFormat = /^[A-Za-z0-9_-]{43}$/;
let sessionChannel: BroadcastChannel | undefined;

export const sessionQuery = queryOptions({
  ...sessionQueryPolicy,
  queryKey: sessionKey,
  queryFn: async ({ signal, client }) => {
    let session: Session | null;
    try {
      session = parseSession(await getJSON(endpoints.me, signal));
    } catch (error) {
      if (!(error instanceof ApiError) || error.code !== publicErrorCodes.authenticationRequired) {
        throw error;
      }
      session = null;
    }
    signal.throwIfAborted();
    await removeObsoleteAccountData(client, session);
    signal.throwIfAborted();
    return session;
  },
});

export function watchSessionChanges(client: QueryClient) {
  if (typeof BroadcastChannel === 'undefined') {
    return;
  }
  const channel = new BroadcastChannel(sessionChannelName);
  sessionChannel = channel;
  channel.addEventListener('message', async ({ data }: MessageEvent<unknown>) => {
    if (data === sessionChanged) {
      await client.cancelQueries(sessionFilter);
      await client.invalidateQueries(sessionFilter);
    }
  });
  return () => {
    sessionChannel = undefined;
    channel.close();
  };
}

function parseSession(value: unknown): Session {
  if (
    !isRecord(value) ||
    !isRecord(value.user) ||
    !isUuid(value.user.id) ||
    typeof value.user.email !== 'string' ||
    typeof value.user.displayName !== 'string' ||
    typeof value.csrfToken !== 'string' ||
    !csrfFormat.test(value.csrfToken)
  ) {
    throw new ApiError(clientErrorCodes.unexpected);
  }
  const { id, email, displayName } = value.user;
  return { user: { id, email, displayName }, csrfToken: value.csrfToken };
}

async function removeObsoleteAccountData(client: QueryClient, session: Session | null) {
  const previous = client.getQueryData<Session | null>(sessionKey);
  if (previous?.user.id !== session?.user.id) {
    const account = { queryKey: [accountQueryNamespace] };
    await client.cancelQueries(account);
    client.removeQueries(account);
  }
}

async function updateSession(client: QueryClient, work: () => Promise<Session | null>) {
  await client.cancelQueries(sessionFilter);
  try {
    const session = await work();
    await client.cancelQueries(sessionFilter);
    await removeObsoleteAccountData(client, session);
    client.setQueryData(sessionKey, session);
    // BroadcastChannel is origin-scoped and has no targetOrigin argument.
    // oxlint-disable-next-line unicorn/require-post-message-target-origin
    sessionChannel?.postMessage(sessionChanged);
    return session;
  } catch (error) {
    const uncertain =
      error instanceof ApiError &&
      (error.code === clientErrorCodes.network ||
        error.code === clientErrorCodes.unexpected ||
        error.code === publicErrorCodes.csrfValidationFailed ||
        error.code === publicErrorCodes.authenticationRequired);
    if (uncertain) {
      void client.invalidateQueries(sessionFilter);
    }
    throw error;
  }
}

export function establishSession(client: QueryClient, input: Login | Registration) {
  const endpoint = 'displayName' in input ? endpoints.register : endpoints.login;
  return updateSession(client, async () => parseSession(await postJSON(endpoint, input)));
}

export function endSession(client: QueryClient) {
  const session = client.getQueryData<Session | null>(sessionKey);
  if (!session) {
    return Promise.resolve(null);
  }
  return updateSession(client, async () => {
    await postJSON(endpoints.logout, undefined, { [csrfHeader]: session.csrfToken });
    return null;
  });
}
