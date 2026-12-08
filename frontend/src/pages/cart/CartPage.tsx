import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';

import { checkoutPath } from '@/entities/order';
import { catalogPath, formatMoney, settlementCurrency } from '@/entities/product';
import { canCheckout, cartRowLimit, useCart } from '@/features/cart';
import { getApiErrorKey } from '@/shared/i18n';
import { Button, Container, RequestState } from '@/shared/ui';

import { CartRow } from './CartRow';

import styles from './CartPage.module.css';

export function CartPage() {
  const { t, i18n } = useTranslation('cart');
  const { t: errorText } = useTranslation('errors');
  const cart = useCart(true);
  const navigate = useNavigate();
  const summaryID = useId();
  const unavailableID = useId();
  const disabled = cart.blocked || cart.isChanging || !!cart.error;
  const checkoutReady = !disabled && canCheckout(cart.state);
  const rows = cart.state?.items ?? [];
  const rejected = cart.merge.filter((entry) => entry.rejected > 0);
  const subtotal = formatMoney(
    { amountMinor: cart.state?.subtotalMinor ?? 0, currency: settlementCurrency },
    i18n.language,
  );

  return (
    <Container className={styles.page}>
      <title>{t('heading')}</title>
      <div className={styles.heading}>
        <h1>{t('heading')}</h1>
        <Link to={catalogPath}>{t('continueShopping')}</Link>
      </div>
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
      {rows.length === 0 &&
        !cart.error &&
        !cart.awaitingIdentity &&
        !cart.awaitingData &&
        !cart.blocked && <RequestState kind="empty" message={t('empty')} />}
      {rows.length > 0 && (
        <div className={styles.layout}>
          <section aria-label={t('heading')} aria-busy={cart.isChanging}>
            <ul className={styles.items}>
              {rows.map((line) => (
                <CartRow
                  key={line.offerId}
                  line={line}
                  limit={cartRowLimit(line.quantity, cart.quantity)}
                  disabled={disabled}
                  onQuantity={(quantity) =>
                    void cart
                      .change({ kind: 'set', offerId: line.offerId, quantity })
                      .catch(() => undefined)
                  }
                  onRemove={() =>
                    void cart
                      .change({ kind: 'remove', offerId: line.offerId })
                      .catch(() => undefined)
                  }
                />
              ))}
            </ul>
            <Button
              variant="quiet"
              disabled={disabled}
              onClick={() => void cart.change({ kind: 'clear' }).catch(() => undefined)}
            >
              {t('clear')}
            </Button>
          </section>
          <aside className={styles.panel} aria-labelledby={summaryID}>
            <h2 id={summaryID}>{t('summary')}</h2>
            <p className={styles.subtotal}>
              <span>{t('subtotal')}</span>
              <strong>{subtotal}</strong>
            </p>
            <p>{t('subtotalNote')}</p>
            <Button
              disabled={!checkoutReady}
              aria-describedby={checkoutReady ? undefined : unavailableID}
              onClick={() => void navigate(checkoutPath)}
            >
              {t('checkout')}
            </Button>
            {!checkoutReady && <p id={unavailableID}>{t('checkoutUnavailable')}</p>}
          </aside>
        </div>
      )}
    </Container>
  );
}
