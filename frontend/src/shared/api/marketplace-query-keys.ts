import type { QueryClient } from '@tanstack/react-query';

export const marketplaceKeys = {
  catalog: 'catalog',
  homepage: 'homepage',
  detail: 'product-detail',
  suggestions: 'search-suggestions',
} as const;

export function refreshMarketplace(client: QueryClient, slug?: string) {
  const detail = slug ? [marketplaceKeys.detail, slug] : [marketplaceKeys.detail];
  return Promise.all(
    [
      [marketplaceKeys.catalog],
      [marketplaceKeys.homepage],
      [marketplaceKeys.suggestions],
      detail,
    ].map((queryKey) => client.invalidateQueries({ queryKey })),
  );
}
