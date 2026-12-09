import { useTranslation } from 'react-i18next';

import { settlementCurrency } from '@/entities/product';
import { usePriceFormat } from '@/shared/currency';
import { localeForLanguage } from '@/shared/i18n';
import { Artwork } from '@/shared/ui';

import type { QuoteSummaryProps } from './checkout.types';

import styles from './CheckoutPage.module.css';

export function QuoteSummary({ quote, cartItems, loading }: QuoteSummaryProps) {
  const { t, i18n } = useTranslation('checkout');
  const prices = usePriceFormat();
  const artwork = new Map(cartItems?.map(({ offerId, product }) => [offerId, product?.imageUrl]));
  const money = (amountMinor: number) =>
    prices.transaction({ amountMinor, currency: settlementCurrency });
  return (
    <section className={styles.panel} aria-busy={loading}>
      <h2>{t('summary')}</h2>
      {loading && <output className={styles.muted}>{t('preparingQuote')}</output>}
      {quote && (
        <>
          <ul className={styles.lines}>
            {quote.items.map((line) => (
              <li key={line.offerId} className={styles.line}>
                <Artwork className={styles.art} path={artwork.get(line.offerId) ?? ''} alt="" />
                <div className={styles.item}>
                  <strong>{line.productName}</strong>
                  <span>{t('seller', { name: line.seller })}</span>
                  <span>
                    {t('line', { quantity: line.quantity, price: money(line.unitPriceMinor) })}
                  </span>
                </div>
                <strong className={styles.lineAmount}>
                  {money(line.quantity * line.unitPriceMinor)}
                </strong>
              </li>
            ))}
          </ul>
          <div className={styles.totals}>
            <p className={styles.total}>
              {t('total')} <strong>{money(quote.totalMinor)}</strong>
            </p>
            <p className={styles.muted}>
              {t('expiry', {
                time: new Intl.DateTimeFormat(localeForLanguage(i18n.language), {
                  timeStyle: 'short',
                }).format(new Date(quote.expiresAt)),
              })}
            </p>
          </div>
        </>
      )}
    </section>
  );
}
