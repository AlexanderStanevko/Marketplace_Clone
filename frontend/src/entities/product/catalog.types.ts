import type { availabilityModes, catalogSorts } from './catalog-policy';
import type { ProductType, Reference } from './product.types';

export type CatalogSort = (typeof catalogSorts)[number];
export type Availability = (typeof availabilityModes)[number];

export type CatalogFilters = {
  types: ProductType[];
  platforms: string[];
  regions: string[];
  genres: string[];
  minPrice: number | null;
  maxPrice: number | null;
  availability: Availability;
};

export type CatalogCriteria = CatalogFilters & {
  query: string;
  sort: CatalogSort;
  page: number;
  pageSize: number;
};

export type FilterOptions = {
  types: ProductType[];
  platforms: Reference[];
  regions: Reference[];
  genres: Reference[];
};
