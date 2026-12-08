import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { getApiErrorKey } from '@/shared/i18n';
import { Button } from '@/shared/ui';

import type { AddToCartProps } from './AddToCart.types';
import { cartPath } from './cart-policy';
import { useCart } from './use-cart';

export function AddToCart({ offerId }: AddToCartProps) {
  const { t } = useTranslation('cart');
  const { t: errorText } = useTranslation('errors');
  const cart = useCart();
  return (
    <>
      <Button
        disabled={!offerId || cart.awaitingIdentity || !!cart.error || cart.blocked}
        loading={cart.isChanging}
        onClick={() => {
          if (offerId) {
            void cart.change({ kind: 'add', offerId }).catch(() => undefined);
          }
        }}
      >
        {t('add')}
      </Button>
      {cart.blocked && <Link to={cartPath}>{t('resolve')}</Link>}
      {cart.changeError && <p role="alert">{errorText(getApiErrorKey(cart.changeError))}</p>}
      {cart.lastChangeSucceeded && !cart.blocked && (
        <output>
          {t('added')} <Link to={cartPath}>{t('view')}</Link>
        </output>
      )}
    </>
  );
}
