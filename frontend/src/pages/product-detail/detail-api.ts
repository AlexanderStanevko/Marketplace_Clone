import { queryOptions } from '@tanstack/react-query';

import { productPath } from '@/entities/product';
import { ApiError, getJSON, marketplaceKeys, publicErrorCodes } from '@/shared/api';

import { parseProductDetails } from './detail-validation';
import type { ProductDetails } from './detail.types';

const stockFreshnessMs = 10_000;

export function productDetailQuery(slug: string) {
  return queryOptions<ProductDetails>({
    queryKey: [marketplaceKeys.detail, slug],
    staleTime: stockFreshnessMs,
    retry: false,
    placeholderData: (previous) =>
      previous?.variants.some((variant) => variant.slug === slug) ? previous : undefined,
    queryFn: async ({ signal }) => {
      const path = productPath(slug);
      if (!path) {
        throw new ApiError(publicErrorCodes.notFound);
      }
      return parseProductDetails(await getJSON(path, signal), slug);
    },
  });
}
