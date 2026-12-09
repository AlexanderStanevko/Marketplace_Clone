import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useOutletContext } from 'react-router';

import { ordersPath } from '@/entities/order';
import type { Session } from '@/entities/session';
import { cartPath, useCart } from '@/features/cart';
import { ApiError, publicErrorCodes } from '@/shared/api';
import { getApiErrorKey } from '@/shared/i18n';
import { Button, RequestState } from '@/shared/ui';

import { checkoutQuote } from './checkout-api';
import { defaultPaymentSimulation } from './checkout-policy';
import type { PaymentSimulation } from './checkout.types';
import { requiresConfirmationReview } from './confirmation-review';
import { PaymentOptions } from './PaymentOptions';
import { QuoteSummary } from './QuoteSummary';
import { useCheckoutConfirmation } from './use-checkout-confirmation';
import { useQuoteExpiry } from './use-quote-expiry';

import styles from './CheckoutPage.module.css';

export function CheckoutPage() {
  const { t } = useTranslation('checkout');
  const { t: errorText } = useTranslation('errors');
  const { user } = useOutletContext<Session>();
  const { key: entry } = useLocation();
  const cart = useCart();
  const [payment, setPayment] = useState<PaymentSimulation>(defaultPaymentSimulation);
  const [needsRenewal, setNeedsRenewal] = useState(false);
  const confirmation = useCheckoutConfirmation(user.id, () => setNeedsRenewal(true));
  const { attempt } = confirmation;
  const [resuming] = useState(!!attempt);
  const [review, setReview] = useState(() => !attempt && requiresConfirmationReview(user.id));
  const blocked = cart.blocked || cart.isChanging;
  const ready = !blocked && !cart.error;
  const quote = useQuery({
    ...checkoutQuote(user.id, entry),
    enabled: ({ state }) =>
      ready && !attempt && !resuming && !review && !needsRenewal && state.status !== 'error',
  });
  const expired = useQuoteExpiry(quote.data);
  const currentQuote = needsRenewal || quote.isFetching || quote.isError ? undefined : quote.data;
  const confirmationCode =
    confirmation.error instanceof ApiError ? confirmation.error.code : undefined;
  const declined = confirmationCode === publicErrorCodes.paymentDeclined;
  const uncertain = !!attempt && !confirmation.isPending;
  const failure = confirmation.error ?? quote.error;

  function renew() {
    confirmation.reset();
    setNeedsRenewal(false);
    void quote.refetch();
  }

  return (
    <section className={styles.page}>
      <title>{t('heading')}</title>
      <header className={styles.heading}>
        <h1>{t('heading')}</h1>
        <p className={styles.muted}>{t('checkoutIntro')}</p>
      </header>
      <nav className={styles.links} aria-label={t('navigation')}>
        <Link to={cartPath}>{t('backToCart')}</Link>
        <Link to={ordersPath}>{t('orders')}</Link>
      </nav>
      {blocked && <output className={styles.notice}>{t('blocked')}</output>}
      {cart.error && (
        <RequestState kind="error" error={cart.error} retry={() => void cart.retryRead()} />
      )}
      <div className={styles.columns}>
        <QuoteSummary
          quote={currentQuote}
          cartItems={cart.state?.items}
          loading={quote.isFetching || cart.awaitingData}
        />
        <section className={styles.panel}>
          <PaymentOptions
            disabled={!currentQuote || !!attempt || expired || !ready}
            payment={payment}
            onChange={setPayment}
          />
          {declined ? (
            <div className={styles.problem} role="alert">
              <strong>{t('declined')}</strong>
              <p>{t('declinedDetails')}</p>
            </div>
          ) : uncertain ? (
            <output className={styles.notice}>{t('uncertain')}</output>
          ) : failure ? (
            <p className={styles.problem} role="alert">
              {errorText(getApiErrorKey(failure))}
            </p>
          ) : null}
          {review && <p className={styles.notice}>{t('refreshInstructions')}</p>}
          {expired && !attempt && !needsRenewal && !quote.isFetching && (
            <output className={styles.notice}>{t('quoteExpired')}</output>
          )}
          {(currentQuote || attempt) && (
            <Button
              loading={confirmation.isPending}
              disabled={blocked || (!attempt && (expired || !!cart.error))}
              onClick={() => confirmation.submit(currentQuote?.quoteToken, payment)}
            >
              {uncertain ? t('retryConfirmation') : t('confirm')}
            </Button>
          )}
          {review && (
            <Button disabled={!ready} onClick={() => setReview(false)}>
              {t('reviewed')}
            </Button>
          )}
          {!attempt &&
            !review &&
            (needsRenewal || expired || quote.isError || (resuming && !currentQuote)) && (
              <Button disabled={!ready} loading={quote.isFetching} onClick={renew}>
                {t(needsRenewal || expired ? 'renewQuote' : 'retryQuote')}
              </Button>
            )}
        </section>
      </div>
    </section>
  );
}
