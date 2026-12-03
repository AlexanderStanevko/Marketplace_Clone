import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { getApiErrorKey } from '@/shared/i18n';

import { healthQuery } from '../model/health-query';

import styles from './HealthPage.module.css';

export function HealthPage() {
  const { t } = useTranslation(['health', 'errors']);
  const { error, isError, isFetching, isPending, refetch } = useQuery(healthQuery);

  return (
    <main className={styles.page}>
      <section className={styles.panel} aria-labelledby="health-title">
        <h1 id="health-title">{t('title')}</h1>
        {isError ? (
          <>
            <p role="alert">{t(getApiErrorKey(error), { ns: 'errors' })}</p>
            <button type="button" disabled={isFetching} onClick={() => void refetch()}>
              {t('retry')}
            </button>
          </>
        ) : (
          <output>{t(isPending ? 'loading' : 'connected')}</output>
        )}
      </section>
    </main>
  );
}
