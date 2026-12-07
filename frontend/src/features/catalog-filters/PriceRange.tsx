import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { Input } from '@/shared/ui';

import { createPriceDraft, isPriceInput, validatePriceDraft } from './filter-draft';
import type { PriceDraft, PriceEdit, PriceRangeProps, PriceTimer } from './filter-draft.types';
import { priceDebounceMs } from './filter-policy';

import styles from './CatalogFiltersForm.module.css';

export function PriceRange({ prices, revision, onChange }: PriceRangeProps) {
  const { t } = useTranslation('catalog');
  const [edit, setEdit] = useState<PriceEdit | null>(null);
  const timer = useRef<PriceTimer | null>(null);
  if (edit && edit.revision !== revision) {
    setEdit(null);
  }
  const draft = edit?.revision === revision ? edit.draft : createPriceDraft(prices);
  const { minInvalid, maxInvalid, crossed } = validatePriceDraft(draft);
  const errorId = useId();
  const error =
    minInvalid || maxInvalid
      ? t('filter.priceInvalid')
      : crossed
        ? t('filter.priceRange')
        : undefined;

  useLayoutEffect(() => {
    return () => {
      if (timer.current?.revision === revision) {
        clearTimeout(timer.current.id);
      }
    };
  }, [revision]);

  function commit(next: PriceDraft) {
    clearTimeout(timer.current?.id);
    const checked = validatePriceDraft(next);
    if (checked.prices) {
      onChange(checked.prices);
    }
  }

  function change(field: keyof PriceDraft, value: string) {
    if (!isPriceInput(value)) {
      return;
    }

    const next = { ...draft, [field]: value };
    setEdit({ revision, draft: next });
    clearTimeout(timer.current?.id);
    timer.current = { revision, id: setTimeout(() => commit(next), priceDebounceMs) };
  }

  function onEnter(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault();
      commit(draft);
    }
  }

  return (
    <fieldset className={styles.group}>
      <legend>{t('filter.price')}</legend>
      <div className={styles.prices}>
        <Input
          label={t('filter.min')}
          aria-label={t('filter.minPrice')}
          inputMode="decimal"
          autoComplete="off"
          className={styles.priceInput}
          value={draft.minPrice}
          aria-invalid={minInvalid || undefined}
          aria-describedby={minInvalid ? errorId : undefined}
          onChange={(event) => change('minPrice', event.target.value)}
          onKeyDown={onEnter}
          onBlur={() => commit(draft)}
        />
        <Input
          label={t('filter.max')}
          aria-label={t('filter.maxPrice')}
          inputMode="decimal"
          autoComplete="off"
          className={styles.priceInput}
          value={draft.maxPrice}
          aria-invalid={maxInvalid || crossed || undefined}
          aria-describedby={maxInvalid || crossed ? errorId : undefined}
          onChange={(event) => change('maxPrice', event.target.value)}
          onKeyDown={onEnter}
          onBlur={() => commit(draft)}
        />
        {error && (
          <p id={errorId} className={styles.priceError} aria-live="polite">
            {error}
          </p>
        )}
      </div>
    </fieldset>
  );
}
