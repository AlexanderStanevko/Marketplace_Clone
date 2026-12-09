import type { Money, ProductSummary, Reference } from '@/entities/product';

import type { durationUnits, faceCurrencies } from './detail-policy';

export type DurationUnit = (typeof durationUnits)[number];
export type FaceCurrency = (typeof faceCurrencies)[number];

export type VariantCharacteristics = {
  edition: string | null;
  giftCard: { faceValueMinor: number; currency: FaceCurrency } | null;
  subscription: { duration: number; unit: DurationUnit } | null;
};

export type Characteristics = VariantCharacteristics & {
  game: { developer: string; publisher: string; releaseDate: string | null } | null;
};

export type DetailVariant = VariantCharacteristics & {
  id: string;
  slug: string;
  name: string;
  platform: Reference;
  region: Reference;
};

export type DetailOffer = {
  id: string;
  seller: {
    id: string;
    name: string;
    positiveFeedback: number;
    totalFeedback: number;
    positivePercent: number | null;
  };
  price: Money;
  availableQuantity: number;
  purchasable: boolean;
};

export type DetailArtwork = {
  id: string;
  path: string;
  alt: string | null;
  type: 'BANNER' | 'SCREENSHOT';
};

export type ProductDetails = {
  product: ProductSummary;
  description: string;
  characteristics: Characteristics;
  genres: Reference[];
  artwork: DetailArtwork[];
  variants: DetailVariant[];
  hasMoreVariants: boolean;
  offers: DetailOffer[];
  hasMoreOffers: boolean;
};

export type ProductDetailPageProps = { homeTo: string };
export type DetailContentProps = { detail: ProductDetails; pending: boolean };
export type ProductHeroProps = {
  product: ProductSummary;
  characteristics: VariantCharacteristics;
  variantNames: string[];
};
export type ProductBackdropProps = Pick<ProductDetails, 'artwork' | 'product'>;
export type VariantSelectorsProps = Pick<
  ProductDetails,
  'product' | 'characteristics' | 'variants' | 'hasMoreVariants'
> & { activeSlug: string };
export type OfferSelectionProps = { detail: ProductDetails; preview: DetailVariant | undefined };
export type OfferSelectionState = { productId: string; offerId?: string | null };
export type SellerFeedbackProps = { seller: DetailOffer['seller']; id?: string };
export type SellerStockProps = { quantity: number; id?: string };
export type OfferListProps = {
  offers: DetailOffer[];
  hasMore: boolean;
  selectedId: string | undefined;
  onSelect: (offerId: string) => void;
  pending: boolean;
};
export type PurchasePanelProps = {
  product: ProductSummary;
  selected: DetailOffer | undefined;
  selectionLost: boolean;
  pending: boolean;
  pricesVary: boolean;
  hasOffers: boolean;
};
