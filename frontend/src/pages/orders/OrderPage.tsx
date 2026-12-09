import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useOutletContext, useParams } from 'react-router';

import { orderDetails, orderIdParam, ordersPath } from '@/entities/order';
import { catalogPath, snapshotReferenceLabel } from '@/entities/product';
import type { Session } from '@/entities/session';
import { ApiError, isUuid, publicErrorCodes, settlementCurrency } from '@/shared/api';
import { usePriceFormat } from '@/shared/currency';
import { localeForLanguage } from '@/shared/i18n';
import { ActionLink, Artwork, RequestState } from '@/shared/ui';

import { OrderKeys } from './OrderKeys';
import type { OrderPageProps } from './OrderPage.types';
import { OrderStatus } from './OrderStatus';

import styles from './OrdersPage.module.css';

export function OrderPage({ success = false }: OrderPageProps) {
  const { t, i18n } = useTranslation('checkout');
  const { t: catalog } = useTranslation('catalog');
  const prices = usePriceFormat();
  const session = useOutletContext<Session>();
  const orderId = useParams()[orderIdParam];
  const id = isUuid(orderId) ? orderId.toLowerCase() : undefined;
  const query = useQuery({ ...orderDetails(session.user.id, id ?? ''), enabled: !!id });
  const title = success ? t('success') : t('orderDetails');
  const notFound =
    !id || (query.error instanceof ApiError && query.error.code === publicErrorCodes.notFound);
  const money = (amountMinor: number) =>
    prices.transaction({ amountMinor, currency: settlementCurrency });
  const date = new Intl.DateTimeFormat(localeForLanguage(i18n.language), {
    dateStyle: 'long',
    timeStyle: 'short',
  });
  return (
    <section className={styles.page}>
      <title>{title}</title>
      <nav className={styles.links} aria-label={t('orderNavigation')}>
        <ActionLink variant="quiet" to={ordersPath}>
          {t('orders')}
        </ActionLink>
        <ActionLink to={catalogPath}>{t('continueShopping')}</ActionLink>
      </nav>
      {notFound ? (
        <h1 className={styles.pageTitle}>{t('notFound')}</h1>
      ) : query.isPending ? (
        <RequestState kind="loading" />
      ) : query.isError ? (
        <RequestState kind="error" error={query.error} retry={() => void query.refetch()} />
      ) : (
        <>
          {success && (
            <header className={styles.success}>
              <span className={styles.successIcon} aria-hidden="true">
                <span className={styles.check} />
              </span>
              <h1 className={styles.pageTitle}>{t('thankYou')}</h1>
              <p>{t('successDetails')}</p>
            </header>
          )}
          <div className={styles.panel}>
            <div className={styles.cardHeader}>
              <div>
                {success ? (
                  <h2 className={styles.cardTitle}>
                    {t('order', { number: query.data.order.orderNumber })}
                  </h2>
                ) : (
                  <h1 className={styles.pageTitle}>
                    {t('order', { number: query.data.order.orderNumber })}
                  </h1>
                )}
                <time className={styles.muted} dateTime={query.data.order.createdAt}>
                  {date.format(new Date(query.data.order.createdAt))}
                </time>
              </div>
              <OrderStatus />
            </div>
            <ul className={styles.list}>
              {query.data.items.map((line) => (
                <li key={line.id} className={styles.detailLine}>
                  <Artwork className={styles.art} path={line.imageUrl ?? ''} alt="" />
                  <div>
                    <strong>{line.productName}</strong>
                    <p className={styles.muted}>{t('seller', { name: line.seller })}</p>
                    <p className={styles.muted}>
                      {t('reference', {
                        platform: snapshotReferenceLabel(line.platform, 'platform', catalog),
                        region: snapshotReferenceLabel(line.region, 'region', catalog),
                      })}
                    </p>
                    <p className={styles.muted}>
                      {t('line', { quantity: line.quantity, price: money(line.unitPriceMinor) })}
                    </p>
                  </div>
                  <strong>{money(line.lineTotalMinor)}</strong>
                </li>
              ))}
            </ul>
            <p className={styles.orderTotal}>
              {t('total')}{' '}
              <strong className={styles.amount}>{money(query.data.order.totalMinor)}</strong>
            </p>
          </div>
          <OrderKeys
            key={`${success}-${query.data.order.id}`}
            id={query.data.order.id}
            owner={session.user.id}
            items={query.data.items}
          />
        </>
      )}
    </section>
  );
}
