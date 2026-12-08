import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { getApiErrorKey } from '@/shared/i18n';
import { Button } from '@/shared/ui';

import type { AddToCartProps } from './AddToCart.types';
import { cartPath } from './cart-policy';
import { purchaseCapacity } from './purchase-capacity';
import { useCartMutation, usePurchaseCart } from './use-cart';

export function AddToCart({ offerId, availableQuantity }: AddToCartProps) {
  const { t } = useTranslation('cart');
  const { t: errorText } = useTranslation('errors');
  const messageID = useId();
  const cart = usePurchaseCart();
  const mutation = useCartMutation();
  const capacity = purchaseCapacity(cart.items, offerId, availableQuantity);
  const canAdd = cart.status === 'ready' && (capacity.remaining ?? 0) > 0;
  const message =
    offerId && !mutation.isPending && (cart.status === 'ready' ? capacity.reason : cart.status);
  return (
    <>
      {offerId && capacity.quantity !== undefined && (
        <output>{t('inCart', { count: capacity.quantity })}</output>
      )}
      <Button
        disabled={!canAdd}
        loading={mutation.isPending}
        aria-describedby={message ? messageID : undefined}
        onClick={() => {
          if (offerId && canAdd) {
            mutation.mutate({ kind: 'add', offerId });
          }
        }}
      >
        {t('add')}
      </Button>
      {message && <p id={messageID}>{t(message)}</p>}
      {mutation.error && <p role="alert">{errorText(getApiErrorKey(mutation.error))}</p>}
      {(offerId || cart.status === 'pending') && <Link to={cartPath}>{t('view')}</Link>}
    </>
  );
}
