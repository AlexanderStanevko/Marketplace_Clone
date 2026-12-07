import { useTranslation } from 'react-i18next';

import { Container } from '@/shared/ui';

import { ControllerArt } from './ControllerArt';

import styles from './MarketplacePage.module.css';

export function MarketplacePage() {
  const { t } = useTranslation('shell');

  return (
    <Container>
      <title>{t('marketplaceDocumentTitle', { brand: t('brand') })}</title>
      <section className={styles.hero} aria-labelledby="marketplace-heading">
        <div className={styles.copy}>
          <h1 className={styles.title} id="marketplace-heading">
            {t('heading')}
          </h1>
          <p className={styles.description}>{t('description')}</p>
          <p className={styles.availability}>{t('catalogUnavailable')}</p>
        </div>
        <ControllerArt />
      </section>
    </Container>
  );
}
