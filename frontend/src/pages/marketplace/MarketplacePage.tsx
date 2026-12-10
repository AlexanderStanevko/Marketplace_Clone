import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Container, RequestState } from '@/shared/ui';
import { HomepageSections, homepageQuery } from '@/widgets/homepage-sections';

import type { MarketplacePageProps } from './MarketplacePage.types';

import styles from './MarketplacePage.module.css';

export function MarketplacePage({ catalogTo }: MarketplacePageProps) {
  const { t } = useTranslation('shell');
  const { t: home } = useTranslation('homepage');
  const query = useQuery(homepageQuery);

  return (
    <Container className={styles.page}>
      <title>{t('marketplaceDocumentTitle', { brand: t('brand') })}</title>
      <h1 className={styles.title}>{home('title')}</h1>
      {query.isPending && (
        <div data-homepage-loading>
          <RequestState kind="loading" />
        </div>
      )}
      {query.isError && !query.data && (
        <RequestState kind="error" error={query.error} retry={() => void query.refetch()} />
      )}
      {query.data && <HomepageSections sections={query.data.sections} catalogTo={catalogTo} />}
    </Container>
  );
}
