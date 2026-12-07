import { useLocation } from 'react-router';

import { readCatalogCriteria } from '@/entities/product';

import type { ProductSearchProps } from './ProductSearch.types';
import { SearchCombobox } from './SearchCombobox';

export function ProductSearch(props: ProductSearchProps) {
  const { pathname, search } = useLocation();
  const initialQuery =
    pathname === props.catalogTo ? readCatalogCriteria(new URLSearchParams(search)).query : '';
  return (
    <SearchCombobox key={`${pathname}|${initialQuery}`} {...props} initialQuery={initialQuery} />
  );
}
