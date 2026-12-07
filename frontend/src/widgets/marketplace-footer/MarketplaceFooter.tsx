import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { Container } from '@/shared/ui';

import type { MarketplaceFooterProps } from './MarketplaceFooter.types';

import styles from './MarketplaceFooter.module.css';

export function MarketplaceFooter({ homeTo }: MarketplaceFooterProps) {
  const { t } = useTranslation('shell');

  return (
    <footer className={styles.footer}>
      <Container className={styles.inner}>
        <div>
          <p className={styles.brand}>{t('brand')}</p>
          <p className={styles.notice}>{t('demoNotice')}</p>
        </div>
        <nav aria-label={t('footerNavigationLabel')}>
          <Link className={styles.link} to={homeTo}>
            {t('marketplace')}
          </Link>
        </nav>
      </Container>
    </footer>
  );
}
