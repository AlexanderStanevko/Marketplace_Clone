import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';

import {
  catalogParamsFor,
  firstCatalogPage,
  hasCatalogFilters,
  newCatalogSearch,
} from '@/entities/product';
import { ShoppableProductGrid } from '@/features/cart';
import { CatalogFiltersPanel } from '@/features/catalog-filters';
import { Container, RequestState } from '@/shared/ui';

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
  const emptyTitleId = useId();

  function pageLink(number: number) {
    return { search: catalogParamsFor({ ...criteria, page: number }).toString() };
  }

  return (
    <Container className={styles.page}>
      <title>{t('documentTitle', { brand: shell('brand') })}</title>
      <header className={styles.intro}>
        <h1 className={styles.title}>
          <span className={styles.desktopTitle}>
            {criteria.query ? t('searchTitle', { query: criteria.query }) : t('title')}
          </span>
          <span className={styles.mobileTitle}>
            {criteria.query ? t('mobileSearchTitle', { query: criteria.query }) : t('mobileTitle')}
          </span>
        </h1>
        {!criteria.query && <p>{t('introduction')}</p>}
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
          {query.isPending && <RequestState kind="loading" />}
          {query.isError && (
            <RequestState kind="error" error={query.error} retry={() => void query.refetch()} />
          )}
          {query.data &&
            (query.data.items.length > 0 ? (
              <>
                <ShoppableProductGrid products={query.data.items} layout="catalog" />
                <CatalogPagination
                  page={page}
                  hasNext={query.data.hasNext}
                  onPageChange={(number) => void navigate(pageLink(number))}
                />
              </>
            ) : (
              <section className={styles.empty} aria-labelledby={emptyTitleId}>
                <span className={styles.emptyIcon} aria-hidden="true" />
                <h2 id={emptyTitleId}>
                  {t(
                    laterPage ? 'emptyPage.title' : restricted ? 'noResults.title' : 'empty.title',
                  )}
                </h2>
                <p>
                  {t(
                    laterPage
                      ? 'emptyPage.message'
                      : restricted
                        ? 'noResults.message'
                        : 'empty.message',
                  )}
                </p>
                {laterPage ? (
                  <Link className={styles.link} to={pageLink(firstCatalogPage)}>
                    {t('emptyPage.recover')}
                  </Link>
                ) : (
                  criteria.query && (
                    <Link className={styles.link} to={{ search: newCatalogSearch('') }}>
                      {t('clearSearch')}
                    </Link>
                  )
                )}
              </section>
            ))}
        </div>
      </div>
    </Container>
  );
}
