import { useTranslation } from 'react-i18next';

import { orderPath } from '@/entities/order';
import { usePriceFormat } from '@/shared/currency';
import { localeForLanguage } from '@/shared/i18n';
import { ActionLink, Artwork } from '@/shared/ui';

import type { OrderCardProps } from './OrderPage.types';
import { OrderStatus } from './OrderStatus';

import card from './OrderCard.module.css';
import styles from './OrdersPage.module.css';

export function OrderCard({ order }: OrderCardProps) {
  const { t, i18n } = useTranslation('checkout');
  const prices = usePriceFormat();
  const date = new Intl.DateTimeFormat(localeForLanguage(i18n.language), {
    dateStyle: 'medium',
  }).format(new Date(order.createdAt));
  const remaining = (order.lineCount ?? 0) - (order.preview?.length ?? 0);
  return (
    <article className={styles.panel}>
      <header className={styles.cardHeader}>
        <div>
          <h2 className={styles.cardTitle}>{t('order', { number: order.orderNumber })}</h2>
          <time className={styles.muted} dateTime={order.createdAt}>
            {date}
          </time>
        </div>
        <OrderStatus />
      </header>
      {!!order.preview?.length && (
        <ul className={card.preview}>
          {order.preview.map((line) => (
            <li key={line.id}>
              <Artwork className={styles.art} path={line.imageUrl ?? ''} alt="" loading="lazy" />
              <span>{line.productName}</span>
            </li>
          ))}
        </ul>
      )}
      {remaining > 0 && <p className={styles.muted}>{t('remaining', { count: remaining })}</p>}
      <footer className={card.footer}>
        <div>
          <strong className={styles.amount}>
            {prices.transaction({ amountMinor: order.totalMinor, currency: order.currency })}
          </strong>
          {order.totalQuantity !== undefined && (
            <p className={styles.muted}>{t('quantity', { count: order.totalQuantity })}</p>
          )}
        </div>
        <ActionLink
          variant="quiet"
          to={orderPath(order.id)}
          aria-label={t('viewOrderLabel', { number: order.orderNumber })}
        >
          {t('openOrder')}
        </ActionLink>
      </footer>
    </article>
  );
}
