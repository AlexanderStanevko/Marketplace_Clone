import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { catalogPath, productSlugParam } from '@/entities/product';
import { ApiError, publicErrorCodes } from '@/shared/api';
import { Container, RequestState } from '@/shared/ui';

import { productDetailQuery } from './detail-api';
import type { ProductDetailPageProps } from './detail.types';
import { OfferSelection } from './OfferSelection';
import { ProductBackdrop } from './ProductBackdrop';

import styles from './ProductDetailPage.module.css';

export function ProductDetailPage({ homeTo }: ProductDetailPageProps) {
  const { t } = useTranslation('product');
  const { t: shell } = useTranslation('shell');
  const slug = useParams()[productSlugParam] ?? '';
  const query = useQuery(productDetailQuery(slug));
  const detail = query.data;
  const missing = query.error instanceof ApiError && query.error.code === publicErrorCodes.notFound;

  return (
    <div className={styles.page}>
      {detail && !missing && <ProductBackdrop key={detail.product.id} {...detail} />}
      <Container className={styles.content}>
        <title>
          {t('pageTitle', {
            product: detail?.product.name ?? t(missing ? 'unavailableTitle' : 'detailsTitle'),
            brand: shell('brand'),
          })}
        </title>
        <nav className={styles.breadcrumbs} aria-label={t('breadcrumbs')}>
          <ol>
            <li>
              <Link to={homeTo}>{shell('marketplace')}</Link>
            </li>
            <li>
              <Link to={catalogPath}>{shell('catalog')}</Link>
            </li>
            {detail && <li aria-current="page">{detail.product.name}</li>}
          </ol>
        </nav>
        {query.isPending && <RequestState kind="loading" />}
        {missing && (
          <section className={styles.panel}>
            <h1>{t('unavailableTitle')}</h1>
            <p>{t('notFound')}</p>
            <Link to={catalogPath}>{t('browse')}</Link>
          </section>
        )}
        {query.isError && !missing && (
          <RequestState kind="error" error={query.error} retry={() => void query.refetch()} />
        )}
        {detail && !missing && <OfferSelection key={detail.product.id} detail={detail} />}
      </Container>
    </div>
  );
}
