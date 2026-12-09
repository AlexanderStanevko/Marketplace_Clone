import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { getApiErrorKey } from '@/shared/i18n';
import { Button } from '@/shared/ui';

import type { AddToCartProps } from './AddToCart.types';
import { cartPath } from './cart-policy';
import { purchaseCapacity } from './purchase-capacity';
import { useCartMutation, usePurchaseCart } from './use-cart';

import styles from './AddToCart.module.css';

export function AddToCart({
  offerId,
  availableQuantity,
  unavailableDescriptionId,
}: AddToCartProps) {
  const { t } = useTranslation('cart');
  const { t: errorText } = useTranslation('errors');
  const messageID = useId();
  const cart = usePurchaseCart();
  const mutation = useCartMutation();
  const capacity = purchaseCapacity(cart.items, offerId, availableQuantity);
  const canAdd = cart.status === 'ready' && (capacity.remaining ?? 0) > 0;
  const message =
    offerId && !mutation.isPending && (cart.status === 'ready' ? capacity.reason : cart.status);
  const unavailable = unavailableDescriptionId || message === 'soldOut';
  return (
    <>
      {offerId && (
        <div className={styles.quantity}>
          {capacity.quantity !== undefined && (
            <output>{t('inCart', { count: capacity.quantity })}</output>
          )}
        </div>
      )}
      <Button
        disabled={!canAdd}
        loading={mutation.isPending}
        className={unavailable ? styles.unavailableAction : undefined}
        aria-describedby={message ? messageID : unavailableDescriptionId}
        onClick={() => {
          if (offerId && canAdd) {
            mutation.mutate({ kind: 'add', offerId });
          }
        }}
      >
        {t('add')}
      </Button>
      {(offerId || cart.status === 'pending') && <Link to={cartPath}>{t('view')}</Link>}
      {message && (
        <p id={messageID} className={message === 'soldOut' ? styles.unavailable : undefined}>
          {t(message)}
        </p>
      )}
      {mutation.error && <p role="alert">{errorText(getApiErrorKey(mutation.error))}</p>}
    </>
  );
}
