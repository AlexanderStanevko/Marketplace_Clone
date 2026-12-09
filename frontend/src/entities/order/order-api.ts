import { queryOptions } from '@tanstack/react-query';

import { accountQueryNamespace, getJSON, isRecord, isUuid } from '@/shared/api';

import {
  orderPageSize,
  owned,
  parseHistoryEntry,
  parseKeys,
  parseOrder,
  unexpected,
} from './order-validation';
import { orderPath, ordersPath } from './routes';

const orderPolicy = { staleTime: 30_000, retry: false } as const;
export const orderCursorParam = 'before';
export const orderScope = (owner: string) => [accountQueryNamespace, owner, 'orders'] as const;

export function orderHistory(owner: string, cursor?: string) {
  const path = cursor
    ? ordersPath + '?' + new URLSearchParams({ [orderCursorParam]: cursor })
    : ordersPath;
  return queryOptions({
    ...orderPolicy,
    queryKey: [...orderScope(owner), 'history', cursor ?? null],
    queryFn: async ({ signal }) => {
      const data = owned(await getJSON(path, signal), owner);
      if (!isRecord(data) || !Array.isArray(data.items) || data.items.length > orderPageSize) {
        return unexpected();
      }
      const items = data.items.map(parseHistoryEntry);
      if (
        data.nextCursor !== null &&
        (!isUuid(data.nextCursor) || items.at(-1)?.id !== data.nextCursor)
      ) {
        return unexpected();
      }
      return { items, nextCursor: data.nextCursor };
    },
  });
}

export function orderDetails(owner: string, id: string) {
  return queryOptions({
    ...orderPolicy,
    queryKey: [...orderScope(owner), 'detail', id],
    queryFn: async ({ signal }) =>
      parseOrder(owned(await getJSON(orderPath(id), signal), owner), id),
  });
}

export async function revealPurchasedKeys(owner: string, id: string, signal: AbortSignal) {
  return parseKeys(owned(await getJSON(orderPath(id) + '/keys', signal), owner));
}
