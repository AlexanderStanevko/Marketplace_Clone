import type { TFunction } from 'i18next';

import {
  defaultCatalogAvailability,
  formatMoney,
  referenceLabel,
  settlementCurrency,
} from '@/entities/product';
import type { CatalogFilters, FilterOptions } from '@/entities/product';

import type { ActiveFilterChip } from './CatalogControls.types';

const referenceGroups = [
  ['platforms', 'filter.platform'],
  ['regions', 'filter.region'],
  ['genres', 'filter.genre'],
] as const;

export function activeFilterChips(
  filters: CatalogFilters,
  options: FilterOptions | undefined,
  language: string,
  t: TFunction<'catalog'>,
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = filters.types.map((type) => {
    const label = t(`productType.${type}`);
    return {
      key: `type-${type}`,
      label,
      description: t('filter.named', { group: t('filter.type'), name: label }),
      remove: (current) => ({ types: current.types.filter((value) => value !== type) }),
    };
  });

  for (const [key, title] of referenceGroups) {
    const group = t(title);
    for (const code of filters[key]) {
      const option = options?.[key].find((item) => item.code === code);
      const name = option && referenceLabel(option, t);
      chips.push({
        key: `${key}-${code}`,
        label: name ?? group,
        description: name ? t('filter.named', { group, name }) : group,
        remove: (current) => ({ [key]: current[key].filter((value) => value !== code) }),
      });
    }
  }

  const price = (amountMinor: number) =>
    formatMoney({ amountMinor, currency: settlementCurrency }, language);
  const { minPrice, maxPrice, availability } = filters;
  const minimum = minPrice === null ? null : price(minPrice);
  const maximum = maxPrice === null ? null : price(maxPrice);
  const priceLabel =
    minimum !== null && maximum !== null
      ? t('filter.priceBetween', { minimum, maximum })
      : minimum !== null
        ? t('filter.fromPrice', { price: minimum })
        : maximum !== null
          ? t('filter.throughPrice', { price: maximum })
          : null;
  if (priceLabel) {
    chips.push({
      key: 'price',
      label: priceLabel,
      description: t('filter.named', { group: t('filter.price'), name: priceLabel }),
      remove: () => ({ minPrice: null, maxPrice: null }),
    });
  }
  if (availability !== defaultCatalogAvailability) {
    const label = t(`availability.${availability}`);
    chips.push({
      key: 'availability',
      label,
      description: t('filter.named', { group: t('filter.availability'), name: label }),
      remove: () => ({ availability: defaultCatalogAvailability }),
    });
  }
  return chips;
}
