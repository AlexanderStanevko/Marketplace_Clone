import {
  availabilityModes,
  catalogParams as keys,
  catalogSorts,
  defaultCatalogAvailability,
  defaultCatalogPageSize,
  firstCatalogPage,
  maxCatalogFilterValues,
  maxCatalogPage,
  maxCatalogPageSize,
  maxReferenceCodeLength,
} from './catalog-policy';
import type { CatalogCriteria, CatalogFilters, CatalogSort } from './catalog.types';
import { isProductType } from './product-validation';
import { maxMoneyMinor } from './product.constants';
import { normalizeSearch } from './search-text';

export function defaultSort(query: string): CatalogSort {
  return query ? 'relevance' : 'newest';
}

export function emptyCatalogFilters(): CatalogFilters {
  return {
    types: [],
    platforms: [],
    regions: [],
    genres: [],
    minPrice: null,
    maxPrice: null,
    availability: defaultCatalogAvailability,
  };
}

export function hasCatalogFilters(filters: CatalogFilters) {
  return countCatalogFilters(filters) > 0;
}

export function countCatalogFilters(filters: CatalogFilters) {
  return (
    filters.types.length +
    filters.platforms.length +
    filters.regions.length +
    filters.genres.length +
    Number(filters.minPrice !== null || filters.maxPrice !== null) +
    Number(filters.availability !== defaultCatalogAvailability)
  );
}

export function updateCatalogCriteria(
  current: CatalogCriteria,
  change: Partial<Omit<CatalogCriteria, 'page'>>,
): CatalogCriteria {
  return { ...current, ...change, page: firstCatalogPage };
}

export function isReferenceCode(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= maxReferenceCodeLength &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
  );
}

function scalar(params: URLSearchParams, key: string) {
  const values = params.getAll(key);
  return values.length === 1 ? values[0] : undefined;
}

function numberInRange(value: string | undefined, min: number, max: number) {
  const number = Number(value);
  return value && /^\d+$/.test(value) && number >= min && number <= max ? number : null;
}

function canonicalValues<T extends string>(values: T[]): T[] {
  return [...new Set(values)].sort();
}

function collection<T extends string>(values: string[], guard: (value: string) => value is T) {
  return values.length <= maxCatalogFilterValues ? canonicalValues(values.filter(guard)) : [];
}

export function readCatalogCriteria(params: URLSearchParams): CatalogCriteria {
  const query = normalizeSearch(scalar(params, keys.query) ?? '') ?? '';
  const requestedSort = scalar(params, keys.sort);
  const sort = catalogSorts.find((value) => value === requestedSort) ?? defaultSort(query);
  const availability =
    availabilityModes.find((value) => value === scalar(params, keys.availability)) ??
    defaultCatalogAvailability;
  const minPrice = numberInRange(scalar(params, keys.minPrice), 0, maxMoneyMinor);
  const maxPrice = numberInRange(scalar(params, keys.maxPrice), 0, maxMoneyMinor);
  const invalidRange = minPrice !== null && maxPrice !== null && minPrice > maxPrice;

  return {
    query,
    sort: sort === 'relevance' ? defaultSort(query) : sort,
    availability,
    types: collection(params.getAll(keys.types), isProductType),
    platforms: collection(params.getAll(keys.platforms), isReferenceCode),
    regions: collection(params.getAll(keys.regions), isReferenceCode),
    genres: collection(params.getAll(keys.genres), isReferenceCode),
    minPrice: invalidRange ? null : minPrice,
    maxPrice: invalidRange ? null : maxPrice,
    page:
      numberInRange(scalar(params, keys.page), firstCatalogPage, maxCatalogPage) ??
      firstCatalogPage,
    pageSize:
      numberInRange(scalar(params, keys.pageSize), 1, maxCatalogPageSize) ?? defaultCatalogPageSize,
  };
}

export function catalogParamsFor(criteria: CatalogCriteria) {
  const params = new URLSearchParams();
  if (criteria.query) {
    params.set(keys.query, criteria.query);
  }
  for (const key of ['types', 'platforms', 'regions', 'genres'] as const) {
    for (const value of canonicalValues(criteria[key])) {
      params.append(keys[key], value);
    }
  }
  const searchDefault = defaultSort(criteria.query);
  const sort = criteria.sort === 'relevance' ? searchDefault : criteria.sort;
  for (const [key, value, fallback] of [
    [keys.minPrice, criteria.minPrice, null],
    [keys.maxPrice, criteria.maxPrice, null],
    [keys.availability, criteria.availability, defaultCatalogAvailability],
    [keys.sort, sort, searchDefault],
    [keys.page, criteria.page, firstCatalogPage],
    [keys.pageSize, criteria.pageSize, defaultCatalogPageSize],
  ] as const) {
    if (value !== fallback) {
      params.set(key, String(value));
    }
  }
  return params;
}

export function newCatalogSearch(query: string) {
  return catalogParamsFor({
    ...emptyCatalogFilters(),
    query,
    sort: defaultSort(query),
    page: firstCatalogPage,
    pageSize: defaultCatalogPageSize,
  }).toString();
}
