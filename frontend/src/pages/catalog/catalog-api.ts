import { queryOptions } from '@tanstack/react-query';

import { isProductSummary } from '@/entities/product';
import { ApiError, clientErrorCodes, getJSON, isRecord } from '@/shared/api';

import type { CatalogResponse, Pagination } from './catalog.types';

const productsPath = '/products';
const pageParam = 'page';
const sizeParam = 'pageSize';
const defaultPage = 1;
const defaultSize = 12;
const maxPage = 10_000;
const maxSize = 48;

function isBoundedInteger(value: number, max: number) {
  return Number.isInteger(value) && value >= 1 && value <= max;
}

function readInteger(params: URLSearchParams, key: string, fallback: number, max: number) {
  const values = params.getAll(key);
  const raw = values[0];
  const value = Number(raw);
  return values.length === 1 && raw && /^\d+$/.test(raw) && isBoundedInteger(value, max)
    ? value
    : fallback;
}

export function readPagination(params: URLSearchParams): Pagination {
  return {
    page: readInteger(params, pageParam, defaultPage, maxPage),
    pageSize: readInteger(params, sizeParam, defaultSize, maxSize),
  };
}

export function withPage(params: URLSearchParams, page: number) {
  const next = new URLSearchParams(params);
  next.set(pageParam, String(page));
  return `?${next.toString()}`;
}

export function parseCatalog(value: unknown, requested: Pagination): CatalogResponse {
  if (
    !isBoundedInteger(requested.page, maxPage) ||
    !isBoundedInteger(requested.pageSize, maxSize) ||
    !isRecord(value) ||
    value.page !== requested.page ||
    value.pageSize !== requested.pageSize ||
    !Array.isArray(value.items) ||
    value.items.length > requested.pageSize ||
    !value.items.every(isProductSummary) ||
    typeof value.hasNext !== 'boolean'
  ) {
    throw new ApiError(clientErrorCodes.unexpected);
  }
  return { ...requested, items: value.items, hasNext: value.hasNext };
}

export function catalogQuery(pagination: Pagination) {
  const params = new URLSearchParams({
    [pageParam]: String(pagination.page),
    [sizeParam]: String(pagination.pageSize),
  });
  return queryOptions({
    queryKey: ['catalog', pagination],
    queryFn: async ({ signal }) =>
      parseCatalog(await getJSON(`${productsPath}?${params.toString()}`, signal), pagination),
    retry: false,
  });
}
