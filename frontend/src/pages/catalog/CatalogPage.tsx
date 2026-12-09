import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import {
  catalogParamsFor,
  firstCatalogPage,
  hasCatalogFilters,
  newCatalogSearch,
} from '@/entities/product';
import { ShoppableProductGrid } from '@/features/cart';
import { CatalogFiltersPanel } from '@/features/catalog-filters';
import { ActionLink, Container, EmptyState, RequestState } from '@/shared/ui';

import { catalogQuery } from './catalog-api';
import { CatalogPagination } from './CatalogPagination';
import { useCatalogCriteria } from './useCatalogCriteria';

import styles from './CatalogPage.module.css';

export function CatalogPage() {
  const { t } = useTranslation('catalog');
  const { t: shell } = useTranslation('shell');
  const navigate = useNavigate();
  const { criteria, revision, commit } = useCatalogCriteria();
  const { page } = criteria;
  const query = useQuery(catalogQuery(criteria));
  const restricted = Boolean(criteria.query) || hasCatalogFilters(criteria);
  const laterPage = page > firstCatalogPage;
  const emptyState = laterPage ? 'emptyPage' : restricted ? 'noResults' : 'empty';

  function pageLink(number: number) {
    return { search: catalogParamsFor({ ...criteria, page: number }).toString() };
  }

  return (
    <Container className={styles.page}>
      <title>{t('documentTitle', { brand: shell('brand') })}</title>
      <header>
        <h1 className={styles.title}>
          <span className={styles.desktopTitle}>
            {criteria.query ? t('searchTitle', { query: criteria.query }) : t('title')}
          </span>
          <span className={styles.mobileTitle}>
            {criteria.query ? t('mobileSearchTitle', { query: criteria.query }) : t('mobileTitle')}
          </span>
        </h1>
      </header>
      <div className={styles.catalog}>
        <CatalogFiltersPanel
          filters={criteria}
          revision={revision}
          sort={criteria.sort}
          onSortChange={(sort) => commit(() => ({ sort }))}
          onChange={commit}
          sidebarClassName={styles.sidebar}
          controlsClassName={styles.controls}
        />
        <div className={styles.results}>
          <div className={styles.resultContent} inert={query.isPlaceholderData}>
            {query.isPending && <RequestState kind="loading" />}
            {query.isError && (
              <RequestState kind="error" error={query.error} retry={() => void query.refetch()} />
            )}
            {query.data &&
              (query.data.items.length > 0 ? (
                <>
                  <ShoppableProductGrid products={query.data.items} layout="catalog" />
                  <CatalogPagination
                    page={query.data.page}
                    hasNext={query.data.hasNext}
                    onPageChange={(number) => void navigate(pageLink(number))}
                  />
                </>
              ) : (
                <EmptyState
                  title={t(`${emptyState}.title`)}
                  description={t(`${emptyState}.message`)}
                  icon={
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    >
                      <circle cx="10.5" cy="10.5" r="6.5" />
                      <path d="m16 16 4 4" />
                    </svg>
                  }
                >
                  {laterPage ? (
                    <ActionLink variant="quiet" to={pageLink(firstCatalogPage)}>
                      {t('emptyPage.recover')}
                    </ActionLink>
                  ) : (
                    criteria.query && (
                      <ActionLink variant="quiet" to={{ search: newCatalogSearch('') }}>
                        {t('clearSearch')}
                      </ActionLink>
                    )
                  )}
                </EmptyState>
              ))}
          </div>
          {query.isPlaceholderData && (
            <div className={styles.resultsProgress}>
              <RequestState kind="loading" />
            </div>
          )}
        </div>
      </div>
    </Container>
  );
}
