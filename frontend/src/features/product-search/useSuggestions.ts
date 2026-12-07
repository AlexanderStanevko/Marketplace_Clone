import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { searchDebounceMs } from './search-policy';
import { suggestionsQuery } from './suggestions-api';

export function scheduleSuggestionQuery(query: string, commit: (query: string) => void) {
  const timer = setTimeout(() => commit(query), searchDebounceMs);
  return () => clearTimeout(timer);
}

export function useSuggestions(query: string) {
  const [debounced, setDebounced] = useState('');
  useEffect(() => scheduleSuggestionQuery(query, setDebounced), [query]);
  // Switching keys immediately removes the old observer and cancels its request.
  const { data, error, refetch, isPending } = useQuery(
    suggestionsQuery(query === debounced ? debounced : ''),
  );
  return { data, error, refetch, isPending: query !== debounced || isPending };
}
