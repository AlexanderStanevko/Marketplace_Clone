import type { CatalogSort } from '@/entities/product';

import type { CatalogFiltersFormProps } from './CatalogFiltersForm.types';

export type CatalogFiltersPanelProps = Omit<CatalogFiltersFormProps, 'options'>;
export type CatalogSortControlProps = { sort: CatalogSort; onChange: (sort: CatalogSort) => void };
