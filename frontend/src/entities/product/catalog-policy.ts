export const catalogParams = {
  query: 'q',
  types: 'type',
  platforms: 'platform',
  regions: 'region',
  genres: 'genre',
  minPrice: 'minPrice',
  maxPrice: 'maxPrice',
  availability: 'availability',
  sort: 'sort',
  page: 'page',
  pageSize: 'pageSize',
} as const;

export const defaultCatalogAvailability = 'all';
export const availabilityModes = [defaultCatalogAvailability, 'in-stock', 'sold-out'] as const;
export const catalogSorts = [
  'relevance',
  'newest',
  'name-asc',
  'name-desc',
  'price-asc',
  'price-desc',
] as const;
export const firstCatalogPage = 1;
export const defaultCatalogPageSize = 12;
export const maxCatalogPage = 10_000;
export const maxCatalogPageSize = 48;
export const maxSearchCharacters = 100;
export const maxCatalogFilterValues = 8;
export const maxCatalogFilterOptions = 128;
export const maxReferenceCodeLength = 50;

export function isCatalogPage(page: number, size: number) {
  return (
    Number.isInteger(page) &&
    page >= firstCatalogPage &&
    page <= maxCatalogPage &&
    Number.isInteger(size) &&
    size >= 1 &&
    size <= maxCatalogPageSize
  );
}
