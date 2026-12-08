import { queryOptions } from '@tanstack/react-query';

import { productPath } from '@/entities/product';
import { ApiError, getJSON, marketplaceKeys, publicErrorCodes } from '@/shared/api';

import { parseProductDetails } from './detail-validation';

const stockFreshnessMs = 10_000;

export function productDetailQuery(slug: string) {
  return queryOptions({
    queryKey: [marketplaceKeys.detail, slug],
    staleTime: stockFreshnessMs,
    retry: false,
    queryFn: async ({ signal }) => {
      const path = productPath(slug);
      if (!path) {
        throw new ApiError(publicErrorCodes.notFound);
      }
      return parseProductDetails(await getJSON(path, signal), slug);
    },
  });
}
