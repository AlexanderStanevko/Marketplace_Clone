import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useOutletContext, useSearchParams } from 'react-router';

import { orderCursorParam, orderHistory, ordersPath } from '@/entities/order';
import type { Session } from '@/entities/session';
import { isUuid } from '@/shared/api';
import { RequestState } from '@/shared/ui';

import { OrderCard } from './OrderCard';

import styles from './OrdersPage.module.css';

export function OrdersPage() {
  const { t } = useTranslation('checkout');
  const session = useOutletContext<Session>();
  const [params] = useSearchParams();
  const cursor = params.get(orderCursorParam);
  const history = useQuery(orderHistory(session.user.id, isUuid(cursor) ? cursor : undefined));

  return (
    <section className={styles.page}>
      <title>{t('orders')}</title>
      <h1>{t('orders')}</h1>
      {history.isPending && <RequestState kind="loading" />}
      {history.isError && (
        <RequestState kind="error" error={history.error} retry={() => void history.refetch()} />
      )}
      {history.isSuccess && (
        <>
          {!history.data.items.length && <RequestState kind="empty" message={t('emptyOrders')} />}
          <ul className={styles.list}>
            {history.data.items.map((order) => (
              <li key={order.id}>
                <OrderCard order={order} />
              </li>
            ))}
          </ul>
          {(cursor || history.data.nextCursor) && (
            <nav className={styles.links} aria-label={t('orders')}>
              {cursor && <Link to={ordersPath}>{t('newestOrders')}</Link>}
              {history.data.nextCursor && (
                <Link
                  to={{
                    pathname: ordersPath,
                    search: new URLSearchParams({
                      [orderCursorParam]: history.data.nextCursor,
                    }).toString(),
                  }}
                >
                  {t('olderOrders')}
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </section>
  );
}
