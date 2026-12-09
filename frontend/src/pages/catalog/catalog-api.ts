import { queryOptions } from '@tanstack/react-query';

import { catalogParamsFor, isCatalogPage, isProductSummary } from '@/entities/product';
import type { CatalogCriteria } from '@/entities/product';
import { ApiError, clientErrorCodes, getJSON, isRecord, marketplaceKeys } from '@/shared/api';

import type { CatalogResponse, Pagination } from './catalog.types';

const productsPath = '/products';
const catalogPolicy = { staleTime: 15_000, retry: false } as const;

export function parseCatalog(value: unknown, requested: Pagination): CatalogResponse {
  if (
    !isCatalogPage(requested.page, requested.pageSize) ||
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

export function catalogQuery(criteria: CatalogCriteria) {
  const params = catalogParamsFor(criteria).toString();
  const pagination = { page: criteria.page, pageSize: criteria.pageSize };
  return queryOptions<CatalogResponse>({
    queryKey: [marketplaceKeys.catalog, params],
    placeholderData: (previous) => (previous?.items.length ? previous : undefined),
    queryFn: async ({ signal }) =>
      parseCatalog(
        await getJSON(params ? `${productsPath}?${params}` : productsPath, signal),
        pagination,
      ),
    ...catalogPolicy,
  });
}
