import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { Container } from '@/shared/ui';

import type { NotFoundPageProps } from './NotFoundPage.types';

import styles from './NotFoundPage.module.css';

export function NotFoundPage({ homeTo }: NotFoundPageProps) {
  const { t } = useTranslation(['common', 'shell']);

  return (
    <Container>
      <title>{t('notFound.documentTitle', { brand: t('brand', { ns: 'shell' }) })}</title>
      <section className={styles.panel} aria-labelledby="not-found-heading">
        <h1 className={styles.title} id="not-found-heading">
          {t('notFound.title')}
        </h1>
        <p>{t('notFound.description')}</p>
        <Link className={styles.link} to={homeTo}>
          {t('notFound.back')}
        </Link>
      </section>
    </Container>
  );
}
