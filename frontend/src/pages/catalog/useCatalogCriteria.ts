import { useLayoutEffect, useRef } from 'react';
import { useLocation, useSearchParams } from 'react-router';

import { catalogParamsFor, readCatalogCriteria, updateCatalogCriteria } from '@/entities/product';

import type { CatalogCriteriaUpdate, CatalogNavigation } from './catalog.types';

export function useCatalogCriteria() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const latest = useRef<CatalogNavigation | null>(null);

  useLayoutEffect(() => {
    latest.current = {
      criteria: readCatalogCriteria(new URLSearchParams(location.search)),
      revision: location.key,
    };
  }, [location]);

  function commit(update: CatalogCriteriaUpdate, revision?: string) {
    if (revision !== undefined && revision !== latest.current?.revision) {
      return;
    }

    const current = latest.current?.criteria ?? readCatalogCriteria(params);
    const changes = update(current);
    const previous = catalogParamsFor(current);
    if (catalogParamsFor({ ...current, ...changes }).toString() === previous.toString()) {
      return;
    }

    // Merge consecutive actions against the most recent navigation, even before React renders it.
    const next = updateCatalogCriteria(current, changes);
    latest.current = { criteria: next, revision: null };
    setParams(catalogParamsFor(next), { preventScrollReset: true });
  }

  return { criteria: readCatalogCriteria(params), revision: location.key, commit };
}
