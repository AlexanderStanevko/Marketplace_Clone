import type { CatalogCriteria, ProductSummary } from '@/entities/product';

export type CatalogCriteriaUpdate = (
  current: CatalogCriteria,
) => Partial<Omit<CatalogCriteria, 'page'>>;
export type CatalogNavigation = { criteria: CatalogCriteria; revision: string | null };
export type CatalogPaginationProps = {
  page: number;
  hasNext: boolean;
  onPageChange: (page: number) => void;
};

export type Pagination = { page: number; pageSize: number };
export type CatalogResponse = Pagination & { items: ProductSummary[]; hasNext: boolean };
