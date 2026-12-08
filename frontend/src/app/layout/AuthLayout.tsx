import { useTranslation } from 'react-i18next';
import { Link, Outlet } from 'react-router';

import { Container } from '@/shared/ui';

import { routes } from '../router/routes';

import styles from './AuthLayout.module.css';

export function AuthLayout() {
  const { t } = useTranslation('shell');
  const { t: auth } = useTranslation('auth');
  return (
    <div className={styles.layout}>
      <header>
        <Container>
          <nav className={styles.navigation} aria-label={auth('navigation')}>
            <Link to={routes.home}>{t('brand')}</Link>
            <Link to={routes.catalog}>{auth('searchCatalog')}</Link>
          </nav>
        </Container>
      </header>
      <main>
        <Container>
          <Outlet />
        </Container>
      </main>
    </div>
  );
}
