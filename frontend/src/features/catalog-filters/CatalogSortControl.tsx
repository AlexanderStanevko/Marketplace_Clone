import { useTranslation } from 'react-i18next';

import { catalogSorts } from '@/entities/product';

import type { CatalogSortControlProps } from './CatalogControls.types';

import styles from './CatalogSortControl.module.css';
import toolbar from './CatalogToolbar.module.css';

export function CatalogSortControl({ sort, onChange }: CatalogSortControlProps) {
  const { t } = useTranslation('catalog');
  return (
    <label className={styles.sort}>
      <span className={styles.desktopLabel}>{t('sort.label')}</span>
      <span className={`${styles.mobileLabel} ${toolbar.control}`} aria-hidden="true">
        <span className={toolbar.sortIcon} />
        {t('sort.mobileLabel')}
      </span>
      <select
        aria-label={t('sort.label')}
        value={sort}
        onChange={(event) => {
          const selected = catalogSorts.find((value) => value === event.target.value);
          if (selected) {
            onChange(selected);
          }
        }}
      >
        {catalogSorts.map((mode) => (
          <option key={mode} value={mode}>
            {t(`sort.${mode}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
