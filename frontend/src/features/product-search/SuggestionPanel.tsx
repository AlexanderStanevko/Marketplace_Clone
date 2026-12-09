import { useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { referenceLabel } from '@/entities/product';
import { getApiErrorKey } from '@/shared/i18n';
import { Button } from '@/shared/ui';

import type { SuggestionPanelProps } from './ProductSearch.types';

import styles from './ProductSearch.module.css';

export function SuggestionPanel({
  id,
  active,
  items,
  pending,
  error,
  onSelect,
  onRetry,
}: SuggestionPanelProps) {
  const { t } = useTranslation('search');
  const { t: catalog } = useTranslation('catalog');
  const { t: errors } = useTranslation('errors');
  const list = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const scrollport = list.current;
    const option = document.getElementById(`${id}-${active}`);
    if (!scrollport || !option || active < 0) {
      return;
    }

    const { top, bottom } = option.getBoundingClientRect();
    const bounds = scrollport.getBoundingClientRect();
    if (top < bounds.top) {
      scrollport.scrollTop += top - bounds.top;
    } else if (bottom > bounds.bottom) {
      scrollport.scrollTop += bottom - bounds.bottom;
    }
  }, [active, id]);

  const message = pending
    ? t('loading')
    : error
      ? errors(getApiErrorKey(error))
      : items.length
        ? t('count', { count: items.length })
        : t('empty');

  return (
    <div className={styles.panel}>
      <output className={styles.status}>{message}</output>
      <div
        ref={list}
        className={styles.options}
        id={id}
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- The editable combobox keeps focus in its input while the popup renders product metadata.
        role="listbox"
        aria-label={t('list')}
        aria-busy={pending}
      >
        {items.map((item, index) => (
          <div key={item.id}>
            <button
              type="button"
              className={styles.suggestion}
              // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Each popup option needs a pointer target and structured product metadata.
              role="option"
              tabIndex={-1}
              id={`${id}-${index}`}
              aria-selected={index === active}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => onSelect(item)}
            >
              <strong>{item.name}</strong>
              <span>
                {catalog('variant', {
                  platform: referenceLabel(item.platform, catalog),
                  region: referenceLabel(item.region, catalog),
                })}
              </span>
            </button>
          </div>
        ))}
      </div>
      <div className={styles.actions}>
        {error && (
          <Button variant="quiet" onClick={onRetry}>
            {t('retry')}
          </Button>
        )}
        <Button type="submit">{t('viewAll')}</Button>
      </div>
    </div>
  );
}
