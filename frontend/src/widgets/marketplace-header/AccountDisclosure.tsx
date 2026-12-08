import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { ordersPath } from '@/entities/order';
import { Button } from '@/shared/ui';

import type { AccountDisclosureProps } from './AccountDisclosure.types';

import control from './AccountControl.module.css';
import styles from './AccountDisclosure.module.css';
import icons from './HeaderIcons.module.css';

export function AccountDisclosure({ name, pending, error, onSignOut }: AccountDisclosureProps) {
  const { t } = useTranslation('auth');
  const { t: shell } = useTranslation('shell');
  const { t: checkout } = useTranslation('checkout');
  const ref = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);

  useEffect(() => {
    const disclosure = ref.current;
    if (!disclosure) {
      return;
    }
    function dismissOutside(event: Event) {
      if (disclosure?.open && !event.composedPath().includes(disclosure)) {
        disclosure.open = false;
      }
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (disclosure?.open && event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        disclosure.open = false;
        summary.current?.focus({ preventScroll: true });
      }
    }
    document.addEventListener('pointerdown', dismissOutside, true);
    document.addEventListener('focusin', dismissOutside);
    document.addEventListener('keydown', dismissOnEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside, true);
      document.removeEventListener('focusin', dismissOutside);
      document.removeEventListener('keydown', dismissOnEscape);
    };
  }, []);

  return (
    <details ref={ref} className={control.account}>
      <summary ref={summary} className={`${control.control} ${styles.trigger}`}>
        <span className={icons.person} aria-hidden="true" />
        <span className={control.label}>{shell('account')}</span>
        <span className={styles.chevron} aria-hidden="true" />
      </summary>
      <div className={`${control.panel} ${styles.panel}`}>
        <div className={styles.identity}>
          <div className={styles.avatar} aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="8" r="3" />
              <path d="M5 20v-1a7 7 0 0 1 14 0v1" />
            </svg>
          </div>
          <div>
            <p className={styles.caption}>{t('signedInAsLabel')}</p>
            <strong>{name}</strong>
          </div>
        </div>
        <Link
          to={ordersPath}
          className={styles.action}
          onClick={() => {
            if (ref.current) {
              ref.current.open = false;
            }
          }}
        >
          <span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="5" y="4" width="14" height="16" rx="2" />
              <path d="M9 9h6m-6 4h6m-6 4h3" />
            </svg>
            {checkout('orders')}
          </span>
        </Link>
        <Button variant="quiet" className={styles.action} loading={pending} onClick={onSignOut}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M10 4H5v16h5m5-12 4 4-4 4m-6-4h10" />
          </svg>
          {t('signOut')}
        </Button>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </div>
    </details>
  );
}
