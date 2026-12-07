import { describe, expect, it, vi } from 'vitest';

import { newCatalogSearch, normalizeSearch } from '@/entities/product';

import { searchDebounceMs } from './search-policy';
import { parseSuggestions, suggestionsQuery } from './suggestions-api';
import { scheduleSuggestionQuery } from './useSuggestions';

describe('global suggestions', () => {
  it('normalizes Unicode whitespace, keeps punctuation and applies the code-point limit', () => {
    expect(normalizeSearch('  Žaidimas\u00a0\t 100% _ \\  ')).toBe('Žaidimas 100% _ \\');
    expect(normalizeSearch('🚀'.repeat(100))).toHaveLength(200);
    expect(normalizeSearch('🚀'.repeat(101))).toBeNull();
    expect(normalizeSearch('a\0b')).toBeNull();
    expect(newCatalogSearch('Neon Harbor')).toBe('q=Neon+Harbor');
  });

  it('commits only the latest scheduled query after the debounce interval', () => {
    vi.useFakeTimers();
    try {
      const commit = vi.fn();
      const stop = scheduleSuggestionQuery('Ne', commit);
      vi.advanceTimersByTime(searchDebounceMs - 1);
      stop();
      scheduleSuggestionQuery('Neon', commit);
      vi.advanceTimersByTime(searchDebounceMs - 1);
      expect(commit).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(commit.mock.calls).toEqual([['Neon']]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('isolates query keys and rejects malformed or oversized responses', () => {
    expect(suggestionsQuery('').enabled).toBe(false);
    expect(suggestionsQuery('Neon').queryKey).not.toEqual(suggestionsQuery('Canvas').queryKey);
    expect(parseSuggestions({ items: [] })).toEqual([]);
    expect(() => parseSuggestions({ items: Array.from({ length: 9 }, () => ({})) })).toThrow();
    expect(() => parseSuggestions({ items: [{ id: 'broken' }] })).toThrow();
  });
});
