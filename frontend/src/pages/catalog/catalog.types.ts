import type { ProductSummary } from '@/entities/product';

export type Pagination = { page: number; pageSize: number };
export type CatalogResponse = Pagination & { items: ProductSummary[]; hasNext: boolean };
