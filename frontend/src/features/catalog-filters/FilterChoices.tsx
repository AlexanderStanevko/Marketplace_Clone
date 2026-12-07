import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { maxCatalogFilterValues } from '@/entities/product';
import { Input } from '@/shared/ui';

import type { FilterChoicesProps } from './CatalogFiltersForm.types';
import { filterChoiceList } from './filter-choices';

import styles from './CatalogFiltersForm.module.css';

export function FilterChoices<T extends string>({
  legend,
  values,
  choices,
  onChange,
}: FilterChoicesProps<T>) {
  const { t } = useTranslation('catalog');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(false);
  const optionsId = useId();
  const { expandable, remaining, visible } = filterChoiceList(choices, values, search, expanded);

  return (
    <fieldset className={styles.group}>
      <legend>{legend}</legend>
      {expandable && (
        <Input
          type="search"
          label={t('filter.searchOptions', { group: legend })}
          className={styles.optionSearch}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      )}
      <div
        className={
          expandable && (expanded || search.trim()) ? styles.scrollOptions : styles.options
        }
        id={optionsId}
      >
        {visible.map(({ code, name }) => {
          const checked = values.includes(code);
          return (
            <label key={code} className={styles.option}>
              <input
                type="checkbox"
                checked={checked}
                disabled={!checked && values.length >= maxCatalogFilterValues}
                onChange={(event) => onChange(code, event.target.checked)}
              />
              {name}
            </label>
          );
        })}
      </div>
      {expandable && visible.length === 0 && (
        <output className={styles.noOptions}>{t('filter.noOptions')}</output>
      )}
      {remaining > 0 && (
        <button
          type="button"
          className={styles.textControl}
          aria-expanded={expanded}
          aria-controls={optionsId}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? t('filter.showLess') : t('filter.showMore', { count: remaining })}
        </button>
      )}
    </fieldset>
  );
}
