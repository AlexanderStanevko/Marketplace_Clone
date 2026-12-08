import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { getApiErrorKey } from '@/shared/i18n';
import { Button, CartIcon } from '@/shared/ui';

import { cartPath, quickAddConfirmationMs } from './cart-policy';
import type { QuickAddProps } from './QuickAdd.types';
import { useCartMutation } from './use-cart';

import styles from './QuickAdd.module.css';

export function QuickAdd({ offerId, name }: QuickAddProps) {
  const { t } = useTranslation('cart');
  const { t: errorText } = useTranslation('errors');
  const { mutate, reset, isPending, isSuccess, error } = useCartMutation();

  useEffect(() => {
    if (!isSuccess) {
      return;
    }
    const timer = window.setTimeout(reset, quickAddConfirmationMs);
    return () => window.clearTimeout(timer);
  }, [isSuccess, reset]);

  const errorKey = getApiErrorKey(error);
  const stockChanged = errorKey === 'cartOfferUnavailable';
  const limited = errorKey === 'cartLimitExceeded';
  const canReview =
    errorKey === 'cartBusy' ||
    errorKey === 'network' ||
    errorKey === 'serviceUnavailable' ||
    errorKey === 'unexpected';

  return (
    <div className={styles.quickAdd}>
      <Button
        className={styles.button}
        aria-label={t('quickAdd', { name })}
        aria-busy={isPending || undefined}
        aria-disabled={isPending || undefined}
        onClick={() => {
          if (!isPending) {
            mutate({ kind: 'add', offerId });
          }
        }}
      >
        {isSuccess ? (
          <svg
            aria-hidden="true"
            className={styles.icon}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="m5 12 4 4L19 6" />
          </svg>
        ) : (
          <CartIcon className={styles.icon ?? ''} />
        )}
      </Button>
      <output className={styles.announcement}>{isSuccess && t('quickAdded', { name })}</output>
      {error && (
        <div className={styles.feedback}>
          <p role="alert" aria-label={errorText(errorKey)}>
            {t(stockChanged ? 'quickUnavailable' : limited ? 'quickLimit' : 'quickError')}
          </p>
          {canReview && <Link to={cartPath}>{t('view')}</Link>}
        </div>
      )}
    </div>
  );
}
