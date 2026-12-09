import { useEffect, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { getApiErrorKey } from '@/shared/i18n';
import { Button, CartIcon } from '@/shared/ui';

import { cartPath, quickAddConfirmationMs } from './cart-policy';
import type { QuickAddProps } from './QuickAdd.types';
import { useCartMutation } from './use-cart';

import styles from './QuickAdd.module.css';

export function QuickAdd({ offerId, name, capacity, cartStatus }: QuickAddProps) {
  const { t } = useTranslation('cart');
  const { t: errorText } = useTranslation('errors');
  const { mutate, reset, isPending, isSuccess, error } = useCartMutation();
  const descriptionID = useId();
  const canAdd = cartStatus === 'ready' && (capacity.remaining ?? 0) > 0;
  const filled = capacity.reason === 'stockInCart';
  const quantity = capacity.quantity ?? 0;
  const reason =
    cartStatus === 'ready'
      ? capacity.remaining === undefined
        ? 'stockUnknown'
        : capacity.reason
      : cartStatus;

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
        className={filled ? `${styles.button} ${styles.filled}` : styles.button}
        aria-label={t('quickAdd', { name })}
        aria-busy={isPending || undefined}
        aria-disabled={!canAdd || isPending || undefined}
        aria-describedby={descriptionID}
        onClick={() => {
          if (canAdd && !isPending) {
            mutate({ kind: 'add', offerId });
          }
        }}
      >
        {isSuccess || filled ? (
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
        {quantity > 0 && (
          <span className={styles.quantity} aria-hidden="true">
            {quantity}
          </span>
        )}
      </Button>
      <span className={styles.announcement} id={descriptionID}>
        {quantity > 0 && t('inCart', { count: quantity })} {reason && t(reason)}
      </span>
      <output className={styles.announcement}>{isSuccess && t('quickAdded', { name })}</output>
      {error && (
        <div className={styles.feedback}>
          <p
            role="alert"
            aria-label={errorText(errorKey)}
            className={stockChanged ? styles.unavailable : undefined}
          >
            {t(stockChanged ? 'quickUnavailable' : limited ? 'quickLimit' : 'quickError')}
          </p>
          {canReview && <Link to={cartPath}>{t('view')}</Link>}
        </div>
      )}
    </div>
  );
}
