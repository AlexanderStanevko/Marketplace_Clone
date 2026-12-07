import { useQuery } from '@tanstack/react-query';
import { useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { countCatalogFilters, emptyCatalogFilters } from '@/entities/product';
import { Button, RequestState } from '@/shared/ui';

import { ActiveCatalogFilters } from './ActiveCatalogFilters';
import type { CatalogFiltersPanelProps } from './CatalogControls.types';
import { CatalogFiltersForm } from './CatalogFiltersForm';
import { CatalogSortControl } from './CatalogSortControl';
import { filterOptionsQuery } from './filter-options';

import controls from './CatalogFiltersForm.module.css';
import styles from './CatalogFiltersPanel.module.css';
import toolbar from './CatalogToolbar.module.css';

export function CatalogFiltersPanel({
  filters,
  revision,
  sort,
  onChange,
  onSortChange,
  sidebarClassName,
  controlsClassName,
}: CatalogFiltersPanelProps) {
  const { t } = useTranslation('catalog');
  const query = useQuery(filterOptionsQuery);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const [dialogId, desktopId] = [`${headingId}-dialog`, `${headingId}-desktop`];
  const count = countCatalogFilters(filters);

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
        {count > 0 && (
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
      <aside
        className={[styles.sidebar, sidebarClassName].filter(Boolean).join(' ')}
        aria-labelledby={desktopId}
      >
        {heading(desktopId)}
        {form}
      </aside>
      <div className={controlsClassName}>
        <div className={toolbar.toolbar}>
          <button
            ref={trigger}
            className={`${toolbar.control} ${toolbar.filter}`}
            type="button"
            aria-haspopup="dialog"
            aria-label={count > 0 ? t('filter.selected', { count }) : undefined}
            onClick={() => dialog.current?.showModal()}
          >
            <span className={toolbar.filterIcon} aria-hidden="true" />
            {t('filter.heading')}
            {count > 0 && (
              <span className={toolbar.count} aria-hidden="true">
                {count}
              </span>
            )}
          </button>
          <CatalogSortControl sort={sort} onChange={onSortChange} />
        </div>
        {count > 0 && (
          <ActiveCatalogFilters
            filters={filters}
            options={query.data}
            onChange={onChange}
            onReturnFocus={() => trigger.current?.focus({ preventScroll: true })}
          />
        )}
      </div>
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
