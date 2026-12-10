import { useQuery } from '@tanstack/react-query';
import { useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Link,
  Navigate,
  NavigationType,
  Outlet,
  useLocation,
  useNavigationType,
} from 'react-router';

import { returnToParam, sessionQuery, signInPath } from '@/entities/session';
import { ExchangeRateNotice } from '@/shared/currency';
import { Container, RequestState } from '@/shared/ui';

import { RouteLoadBoundary } from '../router/RouteLoadBoundary';
import { routes } from '../router/routes';

import styles from './AuthLayout.module.css';

export function CheckoutLayout() {
  const { t } = useTranslation('checkout');
  const { t: auth } = useTranslation('auth');
  const { t: shell } = useTranslation('shell');
  const { pathname, search } = useLocation();
  const navigationType = useNavigationType();
  const session = useQuery(sessionQuery);
  const main = useRef<HTMLElement>(null);
  const previous = useRef<string>(undefined);

  useLayoutEffect(() => {
    if (previous.current === pathname) {
      return;
    }
    if (previous.current !== undefined || navigationType !== NavigationType.Pop) {
      main.current?.focus({ preventScroll: true });
    }
    previous.current = pathname;
    if (navigationType !== NavigationType.Pop) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [pathname, navigationType]);

  if (session.isSuccess && session.data === null) {
    return (
      <Navigate
        replace
        to={{
          pathname: signInPath,
          search: new URLSearchParams({ [returnToParam]: pathname + search }).toString(),
        }}
      />
    );
  }

  return (
    <div className={styles.layout}>
      <header>
        <Container>
          <nav className={styles.navigation} aria-label={t('navigation')}>
            <Link to={routes.home}>{shell('brand')}</Link>
            <Link to={routes.catalog}>{auth('searchCatalog')}</Link>
          </nav>
        </Container>
      </header>
      <main ref={main} tabIndex={-1}>
        <Container>
          {session.isPending && <RequestState kind="loading" />}
          {session.isError && (
            <RequestState kind="error" error={session.error} retry={() => void session.refetch()} />
          )}
          {session.data && !session.isError && (
            <>
              <RouteLoadBoundary key={pathname}>
                <Outlet key={session.data.user.id} context={session.data} />
              </RouteLoadBoundary>
              <ExchangeRateNotice />
            </>
          )}
        </Container>
      </main>
    </div>
  );
}
