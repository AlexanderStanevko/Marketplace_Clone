import { queryOptions } from '@tanstack/react-query';

import {
  isProductType,
  isReferenceCode,
  maxCatalogFilterOptions,
  productTypes,
} from '@/entities/product';
import type { FilterOptions, Reference } from '@/entities/product';
import { ApiError, clientErrorCodes, getJSON, isRecord } from '@/shared/api';

const filtersPath = '/products/filters';
const filterOptionsKey = ['catalog-filter-options'] as const;
const filterOptionsPolicy = { staleTime: 5 * 60_000, retry: false } as const;

function isReference(value: unknown): value is Reference {
  return (
    isRecord(value) &&
    isReferenceCode(value.code) &&
    typeof value.name === 'string' &&
    value.name.trim() !== ''
  );
}

function isOptionList(value: unknown): value is Reference[] {
  return (
    Array.isArray(value) &&
    value.length <= maxCatalogFilterOptions &&
    value.every(isReference) &&
    new Set(value.map((item) => item.code)).size === value.length
  );
}

export function parseFilterOptions(value: unknown): FilterOptions {
  if (
    !isRecord(value) ||
    !Array.isArray(value.types) ||
    !value.types.every(isProductType) ||
    value.types.length !== productTypes.length ||
    new Set(value.types).size !== productTypes.length ||
    !isOptionList(value.platforms) ||
    !isOptionList(value.regions) ||
    !isOptionList(value.genres)
  ) {
    throw new ApiError(clientErrorCodes.unexpected);
  }
  return {
    types: value.types,
    platforms: value.platforms,
    regions: value.regions,
    genres: value.genres,
  };
}

export const filterOptionsQuery = queryOptions({
  queryKey: filterOptionsKey,
  queryFn: async ({ signal }) => parseFilterOptions(await getJSON(filtersPath, signal)),
  ...filterOptionsPolicy,
});
