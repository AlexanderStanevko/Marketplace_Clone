import type { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { emptyCatalogFilters } from '@/entities/product';
import { localeForLanguage } from '@/shared/i18n';

import { activeFilterChips } from './active-filter-chips';
import type { ActiveCatalogFiltersProps, ActiveFilterChip } from './CatalogControls.types';

import styles from './ActiveCatalogFilters.module.css';
import controls from './CatalogFiltersForm.module.css';

export function ActiveCatalogFilters({
  filters,
  options,
  onChange,
  onReturnFocus,
}: ActiveCatalogFiltersProps) {
  const { t, i18n } = useTranslation('catalog');
  const chips = activeFilterChips(filters, options, localeForLanguage(i18n.language), t);

  function apply(event: MouseEvent<HTMLButtonElement>, update: ActiveFilterChip['remove']) {
    if (document.activeElement === event.currentTarget) {
      onReturnFocus();
    }
    onChange(update);
  }

  return (
    <section className={styles.active} aria-label={t('filter.active')}>
      <ul className={styles.chips}>
        {chips.map(({ key, label, description, remove }) => (
          <li key={key}>
            <button
              type="button"
              className={styles.chip}
              aria-label={t('filter.remove', { filter: description })}
              onClick={(event) => apply(event, remove)}
            >
              {label}
              <span className={styles.closeIcon} aria-hidden="true" />
            </button>
          </li>
        ))}
        <li>
          <button
            type="button"
            className={controls.textControl}
            onClick={(event) => apply(event, emptyCatalogFilters)}
          >
            {t('filter.clear')}
          </button>
        </li>
      </ul>
    </section>
  );
}
