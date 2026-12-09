import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { ordersPath } from '@/entities/order';
import { Button, useDisclosure } from '@/shared/ui';

import type { AccountDisclosureProps } from './AccountDisclosure.types';
import { UserIcon } from './HeaderIcons';

import control from './AccountControl.module.css';
import styles from './AccountDisclosure.module.css';
import controls from './HeaderControls.module.css';

export function AccountDisclosure({ name, pending, error, onSignOut }: AccountDisclosureProps) {
  const { t } = useTranslation('auth');
  const { t: shell } = useTranslation('shell');
  const { t: checkout } = useTranslation('checkout');
  const { ref, summary } = useDisclosure();

  return (
    <details ref={ref} className={control.account}>
      <summary
        ref={summary}
        className={controls.control}
        aria-label={shell('account')}
        title={shell('account')}
      >
        <UserIcon />
      </summary>
      <div className={`${control.panel} ${styles.panel}`}>
        <div className={styles.identity}>
          <div className={styles.avatar} aria-hidden="true">
            <UserIcon />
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
