import { maxCatalogFilterValues } from '@/entities/product';

import type { FilterChoice } from './CatalogFiltersForm.types';
import { visibleFilterOptions } from './filter-policy';

export function changeChoice<T extends string>(values: T[], code: T, checked: boolean): T[] {
  if (!checked) {
    return values.filter((value) => value !== code);
  }
  return values.length >= maxCatalogFilterValues || values.includes(code)
    ? values
    : [...values, code];
}

export function filterChoiceList<T extends string>(
  choices: FilterChoice<T>[],
  selected: T[],
  search: string,
  expanded: boolean,
) {
  const known = new Set(choices.map(({ code }) => code));
  const options = [
    ...choices,
    ...selected.filter((code) => !known.has(code)).map((code) => ({ code, name: code })),
  ];
  const expandable = choices.length > visibleFilterOptions;
  const query = search.trim().toLowerCase();
  if (!expandable || query) {
    return {
      expandable,
      remaining: 0,
      visible: expandable
        ? options.filter(({ name }) => name.toLowerCase().includes(query))
        : options,
    };
  }

  const pinned = new Set(selected);
  const preview = new Set(
    options
      .filter(({ code }) => !pinned.has(code))
      .slice(0, Math.max(0, visibleFilterOptions - pinned.size))
      .map(({ code }) => code),
  );
  const visible = options.filter(({ code }) => pinned.has(code) || preview.has(code));
  return {
    expandable,
    remaining: options.length - visible.length,
    visible: expanded ? options : visible,
  };
}
