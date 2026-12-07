import { useQuery } from '@tanstack/react-query';
import { useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { emptyCatalogFilters, hasCatalogFilters } from '@/entities/product';
import { Button, RequestState } from '@/shared/ui';

import type { CatalogFiltersPanelProps } from './CatalogControls.types';
import { CatalogFiltersForm } from './CatalogFiltersForm';
import { filterOptionsQuery } from './filter-options';

import controls from './CatalogFiltersForm.module.css';
import styles from './CatalogFiltersPanel.module.css';

export function CatalogFiltersPanel({ filters, revision, onChange }: CatalogFiltersPanelProps) {
  const { t } = useTranslation('catalog');
  const query = useQuery(filterOptionsQuery);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const [dialogId, desktopId] = [`${headingId}-dialog`, `${headingId}-desktop`];
  const active = hasCatalogFilters(filters);

  const options = query.isError ? undefined : query.data;
  const request = query.isError ? (
    <RequestState kind="error" error={query.error} retry={() => void query.refetch()} />
  ) : (
    <RequestState kind="loading" />
  );

  function heading(id: string) {
    return (
      <div className={styles.title}>
        <h2 id={id} tabIndex={-1}>
          {t('filter.heading')}
        </h2>
        {active && (
          <button
            type="button"
            className={controls.textControl}
            onPointerDown={(event) => event.preventDefault()}
            onClick={(event) => {
              if (document.activeElement === event.currentTarget) {
                document.getElementById(id)?.focus();
              }
              onChange(emptyCatalogFilters);
            }}
          >
            {t('filter.clear')}
          </button>
        )}
      </div>
    );
  }

  const form = options ? (
    <CatalogFiltersForm
      filters={filters}
      options={options}
      revision={revision}
      onChange={onChange}
    />
  ) : (
    request
  );

  return (
    <>
      <aside className={styles.sidebar} aria-labelledby={desktopId}>
        {heading(desktopId)}
        {form}
      </aside>
      <Button
        ref={trigger}
        className={styles.mobileTrigger}
        variant="quiet"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        {t('filter.open')}
      </Button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby={dialogId}
        onClose={() => trigger.current?.focus()}
      >
        <div className={styles.dialogInner}>
          <div className={styles.dialogHeading}>
            {heading(dialogId)}
            <Button variant="quiet" onClick={() => dialog.current?.close()}>
              {t('filter.close')}
            </Button>
          </div>
          <div className={styles.dialogBody}>{form}</div>
        </div>
      </dialog>
    </>
  );
}
