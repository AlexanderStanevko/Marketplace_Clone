import { describe, expect, it } from 'vitest';

import { maxCatalogFilterValues, productTypes } from '@/entities/product';

import { changeChoice, filterChoiceList } from './filter-choices';
import { createPriceDraft, isPriceInput, validatePriceDraft } from './filter-draft';
import { parseFilterOptions } from './filter-options';

describe('filter drafts and reference data', () => {
  it('converts dot and comma amounts into exact minor units', () => {
    expect(validatePriceDraft({ minPrice: '0.29', maxPrice: '15,08' }).prices).toEqual({
      minPrice: 29,
      maxPrice: 1508,
    });
    expect(validatePriceDraft({ minPrice: ',5', maxPrice: '10000000.00' }).prices).toEqual({
      minPrice: 50,
      maxPrice: 1000000000,
    });
  });

  it('blocks malformed, overprecise, out-of-bounds and reversed amounts', () => {
    expect(validatePriceDraft({ minPrice: '1e2', maxPrice: '10000000,01' })).toMatchObject({
      minInvalid: true,
      maxInvalid: true,
      prices: null,
    });
    expect(validatePriceDraft({ minPrice: '1.999', maxPrice: '' })).toMatchObject({
      minInvalid: true,
      prices: null,
    });
    expect(validatePriceDraft({ minPrice: '15.01', maxPrice: '15,00' })).toMatchObject({
      crossed: true,
      prices: null,
    });
  });

  it('allows intermediate edits without treating them as restrictions', () => {
    for (const partial of ['15.', '15,', '.', ',']) {
      expect(isPriceInput(partial)).toBe(true);
      expect(validatePriceDraft({ minPrice: '14', maxPrice: partial })).toMatchObject({
        maxInvalid: false,
        crossed: false,
        prices: null,
      });
    }
  });

  it('ignores signs, currency text and ambiguous separators in pasted values', () => {
    expect(isPriceInput('000123')).toBe(true);
    expect(isPriceInput('')).toBe(true);
    expect(isPriceInput('3.00')).toBe(true);
    expect(isPriceInput('3,00')).toBe(true);
    for (const invalid of ['1.2,3', '2..50', '4000 EUR', '3.00xcv', '-2', '1e2', ' 4', '€20']) {
      expect(isPriceInput(invalid)).toBe(false);
    }
  });

  it('restores committed prices and clears removed bounds', () => {
    const draft = createPriceDraft({ minPrice: 107, maxPrice: 1200 });
    expect(draft).toEqual({ minPrice: '1.07', maxPrice: '12' });
    expect(validatePriceDraft({ ...draft, maxPrice: '15' }).prices).toEqual({
      minPrice: 107,
      maxPrice: 1500,
    });
    expect(validatePriceDraft({ minPrice: '', maxPrice: '' }).prices).toEqual({
      minPrice: null,
      maxPrice: null,
    });
  });

  it('rejects invalid codes, duplicates, unknown types and overlong reference lists', () => {
    const region = { code: 'north-america', name: 'North America' };
    const data = { types: [...productTypes], platforms: [], regions: [region], genres: [] };
    expect(parseFilterOptions(data)).toEqual(data);
    for (const invalid of [
      { ...data, regions: [region, region] },
      { ...data, regions: [{ ...region, code: 'North America' }] },
      { ...data, types: ['GAME'] },
      {
        ...data,
        genres: Array.from({ length: 129 }, (_, n) => ({ code: `genre-${n}`, name: 'Genre' })),
      },
    ]) {
      expect(() => parseFilterOptions(invalid)).toThrow();
    }
  });
});

describe('filter choices', () => {
  const choices = Array.from({ length: 60 }, (_, index) => ({
    code: String(index),
    name: `Option ${index}`,
  }));

  it.each([7, 8, 9, 60])('shows the right preview and remaining count for %i options', (size) => {
    const group = choices.slice(0, size);
    const preview = filterChoiceList(group, [], '', false);
    expect(preview.expandable).toBe(size > 8);
    expect(preview.visible).toHaveLength(Math.min(8, size));
    expect(preview.remaining).toBe(Math.max(0, size - 8));
    expect(filterChoiceList(group, [], '', true).visible).toEqual(group);
  });

  it('pins selected options in the preview and searches all available labels case-insensitively', () => {
    const preview = filterChoiceList(choices, ['59'], '', false);
    expect(preview.visible.map(({ code }) => code)).toEqual([
      '0',
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '59',
    ]);
    const found = filterChoiceList(choices, ['59'], '  OPTION 50 ', false);
    expect(found.visible.map(({ code }) => code)).toEqual(['50']);
    expect(found.remaining).toBe(0);
    expect(filterChoiceList(choices, ['59'], '', false)).toEqual(preview);
  });

  it('composes successive choices and guards the independent API selection limit', () => {
    const existing = changeChoice(changeChoice([], 'steam', true), 'console', true);
    expect(changeChoice(existing, 'steam', false)).toEqual(['console']);
    const full = choices.slice(0, maxCatalogFilterValues).map(({ code }) => code);
    expect(changeChoice(full, 'new', true)).toEqual(full);
  });
});
