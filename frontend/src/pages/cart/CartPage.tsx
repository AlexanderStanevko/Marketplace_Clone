import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { checkoutPath } from '@/entities/order';
import { catalogPath, settlementCurrency } from '@/entities/product';
import { canCheckout, cartRowLimit, useCart } from '@/features/cart';
import { usePriceFormat } from '@/shared/currency';
import { getApiErrorKey } from '@/shared/i18n';
import { ActionLink, Button, CartIcon, Container, EmptyState, RequestState } from '@/shared/ui';

import { CartRow } from './CartRow';
import { TrashIcon } from './TrashIcon';

import styles from './CartPage.module.css';

export function CartPage() {
  const { t } = useTranslation('cart');
  const prices = usePriceFormat();
  const { t: errorText } = useTranslation('errors');
  const cart = useCart(true);
  const navigate = useNavigate();
  const summaryID = useId();
  const unavailableID = useId();
  const disabled = cart.blocked || cart.isChanging || cart.refreshingSelection || !!cart.error;
  const purchasable = canCheckout(cart.state);
  const rows = cart.state?.items ?? [];
  const empty =
    rows.length === 0 &&
    !cart.error &&
    !cart.awaitingIdentity &&
    !cart.awaitingData &&
    !cart.blocked;
  const rejected = cart.merge.filter((entry) => entry.rejected > 0);
  const subtotal = prices.display({
    amountMinor: cart.state?.subtotalMinor ?? 0,
    currency: settlementCurrency,
  });
  const continueShopping = (
    <ActionLink to={catalogPath} variant="quiet">
      {t('continueShopping')}
    </ActionLink>
  );

  return (
    <Container className={styles.page}>
      <title>{t('heading')}</title>
      {!empty && (
        <div className={styles.heading}>
          <h1>{t('heading')}</h1>
          {rows.length > 0 ? (
            <Button
              variant="quiet"
              className={styles.clear}
              disabled={disabled}
              onClick={() => void cart.change({ kind: 'clear' }).catch(() => undefined)}
            >
              <TrashIcon />
              {t('clear')}
            </Button>
          ) : (
            continueShopping
          )}
        </div>
      )}
      {cart.blocked && (
        <section className={styles.panel} aria-label={t('resolve')}>
          <output>
            {cart.storageError
              ? errorText('cartStorage')
              : t(cart.wrongAccount ? 'wrongAccount' : cart.review ? 'review' : 'pending')}
          </output>
          {cart.canRetry && (
            <Button
              loading={cart.isChanging}
              onClick={() =>
                void cart.change({ kind: cart.review ? 'review' : 'retry' }).catch(() => undefined)
              }
            >
              {t(cart.review ? (cart.reviewMerge ? 'dismissMerge' : 'dismiss') : 'retry')}
            </Button>
          )}
        </section>
      )}
      {cart.changeError && <p role="alert">{errorText(getApiErrorKey(cart.changeError))}</p>}
      {rejected.length > 0 && (
        <section className={styles.panel} aria-label={t('merged')}>
          <output>{t('merged')}</output>
          <ul>
            {rejected.map((entry) => (
              <li key={entry.offerId}>
                {t('rejected', {
                  product:
                    rows.find((line) => line.offerId === entry.offerId)?.product?.name ??
                    t('missingProduct'),
                  count: entry.rejected,
                  reason: entry.reason ? t(`issue.${entry.reason}`) : '',
                })}
              </li>
            ))}
          </ul>
        </section>
      )}
      {cart.error && (
        <RequestState kind="error" error={cart.error} retry={() => void cart.retryRead()} />
      )}
      {!cart.error && (cart.awaitingIdentity || (cart.awaitingData && !cart.blocked)) && (
        <RequestState kind="loading" />
      )}
      {empty && (
        <EmptyState headingLevel={1} title={t('empty')} icon={<CartIcon />}>
          <ActionLink to={catalogPath}>{t('continueShopping')}</ActionLink>
        </EmptyState>
      )}
      {rows.length > 0 && (
        <div className={styles.layout}>
          <section aria-label={t('heading')}>
            <ul className={styles.items}>
              {rows.map((line) => (
                <CartRow
                  key={line.offerId}
                  line={line}
                  limit={cartRowLimit(line.quantity, cart.quantity)}
                  disabled={disabled}
                />
              ))}
            </ul>
          </section>
          <aside className={styles.panel} aria-labelledby={summaryID}>
            <h2 id={summaryID}>{t('summary')}</h2>
            <p className={styles.subtotal}>
              <span>{t('subtotal')}</span>
              <strong>{subtotal}</strong>
            </p>
            {!purchasable && <p>{t('subtotalNote')}</p>}
            <Button
              disabled={disabled || !purchasable}
              aria-describedby={purchasable ? undefined : unavailableID}
              onClick={() => void navigate(checkoutPath)}
            >
              {t('checkout')}
            </Button>
            {!purchasable && <p id={unavailableID}>{t('checkoutUnavailable')}</p>}
            {continueShopping}
          </aside>
        </div>
      )}
    </Container>
  );
}
