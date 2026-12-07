import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';

import { ProductGrid } from '@/entities/product';
import { Container, RequestState } from '@/shared/ui';

import { catalogQuery, readPagination, withPage } from './catalog-api';

import styles from './CatalogPage.module.css';

export function CatalogPage() {
  const { t } = useTranslation('catalog');
  const { t: shell } = useTranslation('shell');
  const [params] = useSearchParams();
  const pagination = readPagination(params);
  const { page } = pagination;
  const query = useQuery(catalogQuery(pagination));

  return (
    <Container className={styles.page}>
      <title>{t('documentTitle', { brand: shell('brand') })}</title>
      <header className={styles.intro}>
        <h1 className={styles.title}>{t('title')}</h1>
        <p>{t('introduction')}</p>
      </header>
      {query.isPending && <RequestState kind="loading" />}
      {query.isError && (
        <RequestState kind="error" error={query.error} retry={() => void query.refetch()} />
      )}
      {query.data && (
        <>
          {query.data.items.length > 0 ? (
            <ProductGrid products={query.data.items} layout="catalog" />
          ) : (
            <RequestState kind="empty" message={t('empty')} />
          )}
          <nav className={styles.pagination} aria-label={t('pagination')}>
            {page > 1 && (
              <Link className={styles.link} to={withPage(params, page - 1)}>
                {t('previous')}
              </Link>
            )}
            <span aria-current="page">{t('page', { number: page })}</span>
            {query.data.hasNext && (
              <Link className={styles.link} to={withPage(params, page + 1)}>
                {t('next')}
              </Link>
            )}
          </nav>
        </>
      )}
    </Container>
  );
}
