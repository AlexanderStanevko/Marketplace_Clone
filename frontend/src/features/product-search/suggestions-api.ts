import { queryOptions } from '@tanstack/react-query';

import { catalogParams, isProductSummary } from '@/entities/product';
import { ApiError, clientErrorCodes, getJSON, isRecord } from '@/shared/api';

import { maxSuggestions, searchSuggestionPolicy } from './search-policy';

const suggestionsPath = '/search/suggestions';
const suggestionsKey = 'search-suggestions';

export function parseSuggestions(value: unknown) {
  if (
    !isRecord(value) ||
    !Array.isArray(value.items) ||
    value.items.length > maxSuggestions ||
    !value.items.every(isProductSummary) ||
    new Set(value.items.map((item) => item.id)).size !== value.items.length
  ) {
    throw new ApiError(clientErrorCodes.unexpected);
  }
  return value.items;
}

export function suggestionsQuery(query: string) {
  const search = new URLSearchParams({ [catalogParams.query]: query });
  return queryOptions({
    queryKey: [suggestionsKey, query],
    queryFn: async ({ signal }) =>
      parseSuggestions(await getJSON(`${suggestionsPath}?${search}`, signal)),
    enabled: query !== '',
    ...searchSuggestionPolicy,
  });
}
