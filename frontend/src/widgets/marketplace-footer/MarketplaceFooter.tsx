import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { ExchangeRateNotice } from '@/shared/currency';
import { Container } from '@/shared/ui';

import type { MarketplaceFooterProps } from './MarketplaceFooter.types';

import styles from './MarketplaceFooter.module.css';

const copyrightYear = new Date().getFullYear();

export function MarketplaceFooter({ homeTo }: MarketplaceFooterProps) {
  const { t } = useTranslation('shell');

  return (
    <footer className={styles.footer}>
      <Container className={styles.inner}>
        <p className={styles.copyright}>
          {t('copyright', { year: copyrightYear, brand: t('brand') })}
        </p>
        <ExchangeRateNotice />
        <nav aria-label={t('footerNavigationLabel')}>
          <Link className={styles.link} to={homeTo}>
            {t('marketplace')}
          </Link>
        </nav>
      </Container>
    </footer>
  );
}
