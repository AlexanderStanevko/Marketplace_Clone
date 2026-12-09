import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { availabilityModes, referenceLabel } from '@/entities/product';
import type { Reference } from '@/entities/product';

import type { CatalogFiltersFormProps } from './CatalogFiltersForm.types';
import { changeChoice } from './filter-choices';
import { FilterChoices } from './FilterChoices';
import { PriceRange } from './PriceRange';

import styles from './CatalogFiltersForm.module.css';

export function CatalogFiltersForm({
  filters,
  options,
  revision,
  onChange,
}: CatalogFiltersFormProps) {
  const { t } = useTranslation('catalog');
  const availabilityId = useId();
  const translate = (option: Reference) => ({ ...option, name: referenceLabel(option, t) });

  return (
    <div className={styles.form}>
      <PriceRange
        prices={filters}
        revision={revision}
        onChange={(prices) => onChange(() => prices, revision)}
      />
      <FilterChoices
        legend={t('filter.type')}
        values={filters.types}
        choices={options.types.map((code) => ({ code, name: t(`productType.${code}`) }))}
        onChange={(code, checked) =>
          onChange((current) => ({ types: changeChoice(current.types, code, checked) }))
        }
      />
      <FilterChoices
        legend={t('filter.platform')}
        values={filters.platforms}
        choices={options.platforms.map(translate)}
        onChange={(code, checked) =>
          onChange((current) => ({ platforms: changeChoice(current.platforms, code, checked) }))
        }
      />
      <FilterChoices
        legend={t('filter.region')}
        values={filters.regions}
        choices={options.regions.map(translate)}
        onChange={(code, checked) =>
          onChange((current) => ({ regions: changeChoice(current.regions, code, checked) }))
        }
      />
      <FilterChoices
        legend={t('filter.genre')}
        values={filters.genres}
        choices={options.genres.map(translate)}
        onChange={(code, checked) =>
          onChange((current) => ({ genres: changeChoice(current.genres, code, checked) }))
        }
      />
      <fieldset className={styles.group}>
        <legend>{t('filter.availability')}</legend>
        {availabilityModes.map((mode) => (
          <label key={mode} className={styles.option}>
            <input
              type="radio"
              name={availabilityId}
              value={mode}
              checked={filters.availability === mode}
              onChange={() => onChange(() => ({ availability: mode }))}
            />
            {t(`availability.${mode}`)}
          </label>
        ))}
      </fieldset>
    </div>
  );
}
