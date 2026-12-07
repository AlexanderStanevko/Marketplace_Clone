import { isMoney, isProductSummary, isReference, percentScale } from '@/entities/product';
import { ApiError, clientErrorCodes, isRecord, isUuid } from '@/shared/api';
import { isArtworkPath } from '@/shared/ui';

import { characteristics, isInteger, text, variant } from './detail-characteristics';
import {
  maxDetailArtwork,
  maxDetailGenres,
  maxDetailOffers,
  maxDetailVariants,
  maxInt32,
} from './detail-policy';
import type { DetailArtwork, DetailOffer, DetailVariant, ProductDetails } from './detail.types';

function artwork(value: unknown): value is DetailArtwork {
  return (
    isRecord(value) &&
    isUuid(value.id) &&
    isArtworkPath(value.path) &&
    (value.alt === null || typeof value.alt === 'string') &&
    (value.type === 'BANNER' || value.type === 'SCREENSHOT')
  );
}

function offer(value: unknown): value is DetailOffer {
  if (
    !isRecord(value) ||
    !isUuid(value.id) ||
    !isMoney(value.price) ||
    !isInteger(value.availableQuantity, 0) ||
    value.purchasable !== value.availableQuantity > 0 ||
    !isRecord(value.seller)
  ) {
    return false;
  }
  const { id, name, positiveFeedback, totalFeedback, positivePercent } = value.seller;
  return (
    isUuid(id) &&
    text(name, 150) &&
    isInteger(totalFeedback, 0, maxInt32) &&
    isInteger(positiveFeedback, 0, totalFeedback) &&
    positivePercent ===
      (totalFeedback === 0 ? null : Math.round((positiveFeedback * percentScale) / totalFeedback))
  );
}

function collection<T>(
  value: unknown,
  limit: number,
  check: (entry: unknown) => entry is T,
): value is T[] {
  return Array.isArray(value) && value.length <= limit && value.every(check);
}

function orderedOffers(offers: DetailOffer[]) {
  return offers.every((entry, index) => {
    const previous = offers[index - 1];
    if (!previous) {
      return true;
    }
    if (previous.purchasable !== entry.purchasable) {
      return previous.purchasable;
    }
    return (
      previous.price.amountMinor < entry.price.amountMinor ||
      (previous.price.amountMinor === entry.price.amountMinor && previous.id < entry.id)
    );
  });
}

export function parseProductDetails(value: unknown, slug: string): ProductDetails {
  if (
    !isRecord(value) ||
    !isProductSummary(value.product) ||
    value.product.slug !== slug ||
    !text(value.description, 10000) ||
    !characteristics(value.characteristics, value.product.type) ||
    !collection(value.genres, maxDetailGenres, isReference) ||
    !collection(value.artwork, maxDetailArtwork, artwork) ||
    !collection(value.offers, maxDetailOffers, offer) ||
    !orderedOffers(value.offers) ||
    typeof value.hasMoreOffers !== 'boolean' ||
    typeof value.hasMoreVariants !== 'boolean'
  ) {
    throw new ApiError(clientErrorCodes.unexpected);
  }
  const { product, variants, offers } = value;
  const minimum = offers[0]?.purchasable ? offers[0].price.amountMinor : undefined;
  if (
    minimum !== product.price?.amountMinor ||
    !collection(variants, maxDetailVariants, (entry): entry is DetailVariant =>
      variant(entry, product.type),
    ) ||
    variants.some((entry) => entry.id === product.id || entry.slug === slug)
  ) {
    throw new ApiError(clientErrorCodes.unexpected);
  }
  return {
    product,
    variants,
    offers,
    description: value.description,
    characteristics: value.characteristics,
    artwork: value.artwork,
    genres: value.genres,
    hasMoreOffers: value.hasMoreOffers,
    hasMoreVariants: value.hasMoreVariants,
  };
}
