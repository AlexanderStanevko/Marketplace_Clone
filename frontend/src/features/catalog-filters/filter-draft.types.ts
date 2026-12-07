import type { CatalogFilters } from '@/entities/product';

export type PriceBounds = Pick<CatalogFilters, 'minPrice' | 'maxPrice'>;
export type PriceDraft = Record<keyof PriceBounds, string>;
export type PriceEdit = { revision: string; draft: PriceDraft };
export type PriceTimer = { revision: string; id: ReturnType<typeof setTimeout> };
export type PriceRangeProps = {
  prices: PriceBounds;
  revision: string;
  onChange: (prices: PriceBounds) => void;
};
