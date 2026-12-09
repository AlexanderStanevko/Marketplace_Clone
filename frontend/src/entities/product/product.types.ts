import type { ReactNode } from 'react';

import type { productTypes, settlementCurrency } from './product.constants';

export type Money = { amountMinor: number; currency: typeof settlementCurrency };
export type Reference = { code: string; name: string };
export type ProductType = (typeof productTypes)[number];

export type ProductSummary = {
  id: string;
  slug: string;
  catalogItemId: string;
  catalogItemSlug: string;
  name: string;
  type: ProductType;
  imagePath: string;
  imageAlt: string | null;
  platform: Reference;
  region: Reference;
  available: boolean;
  price: Money | null;
  lowestPricedOfferId?: string | null;
  lowestPricedOfferAvailableQuantity?: number | null;
  referencePrice: Money | null;
  discountPercent: number | null;
};

type ProductLayout = 'catalog' | 'collection';
export type ProductCardProps = {
  product: ProductSummary;
  layout?: ProductLayout;
  artworkAction?: ReactNode;
};
export type ProductGridProps = {
  products: ProductSummary[];
  layout: ProductLayout;
  renderArtworkAction?: (product: ProductSummary) => ReactNode;
};
