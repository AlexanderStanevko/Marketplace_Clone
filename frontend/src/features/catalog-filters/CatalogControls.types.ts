import type { CatalogFilters, CatalogSort, FilterOptions } from '@/entities/product';

import type { CatalogFiltersFormProps } from './CatalogFiltersForm.types';

export type CatalogSortControlProps = { sort: CatalogSort; onChange: (sort: CatalogSort) => void };
export type CatalogFiltersPanelProps = Omit<CatalogFiltersFormProps, 'options'> & {
  sort: CatalogSort;
  onSortChange: CatalogSortControlProps['onChange'];
  sidebarClassName: string | undefined;
  controlsClassName: string | undefined;
};

export type ActiveFilterChip = {
  key: string;
  label: string;
  description: string;
  remove: (current: CatalogFilters) => Partial<CatalogFilters>;
};

export type ActiveCatalogFiltersProps = Pick<CatalogFiltersFormProps, 'filters' | 'onChange'> & {
  options: FilterOptions | undefined;
  onReturnFocus: () => void;
};
