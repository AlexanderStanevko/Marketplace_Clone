import { useTranslation } from 'react-i18next';

import { firstCatalogPage } from '@/entities/product';
import { Button } from '@/shared/ui';

import type { CatalogPaginationProps } from './catalog.types';

import styles from './CatalogPagination.module.css';

export function CatalogPagination({ page, hasNext, onPageChange }: CatalogPaginationProps) {
  const { t } = useTranslation('catalog');
  const hasPrevious = page > firstCatalogPage;
  if (!hasPrevious && !hasNext) {
    return null;
  }

  return (
    <nav className={styles.pagination} aria-label={t('pagination')}>
      <Button
        variant="quiet"
        className={styles.pageControl}
        aria-label={t('previous')}
        disabled={!hasPrevious}
        onClick={() => onPageChange(page - 1)}
      >
        <span className={styles.previousChevron} aria-hidden="true" />
      </Button>
      <output
        className={styles.pageNumber}
        aria-current="page"
        aria-label={t('page', { number: page })}
      >
        {page}
      </output>
      <Button
        variant="quiet"
        className={styles.pageControl}
        aria-label={t('next')}
        disabled={!hasNext}
        onClick={() => onPageChange(page + 1)}
      >
        <span className={styles.nextChevron} aria-hidden="true" />
      </Button>
    </nav>
  );
}
