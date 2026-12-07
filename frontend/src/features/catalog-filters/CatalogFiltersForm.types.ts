import type { CatalogFilters, FilterOptions, Reference } from '@/entities/product';

export type CatalogFiltersFormProps = {
  filters: CatalogFilters;
  options: FilterOptions;
  revision: string;
  onChange: (
    update: (current: CatalogFilters) => Partial<CatalogFilters>,
    revision?: string,
  ) => void;
};

export type FilterChoice<T extends string> = Omit<Reference, 'code'> & { code: T };

export type FilterChoicesProps<T extends string> = {
  legend: string;
  values: T[];
  choices: FilterChoice<T>[];
  onChange: (code: T, checked: boolean) => void;
};
