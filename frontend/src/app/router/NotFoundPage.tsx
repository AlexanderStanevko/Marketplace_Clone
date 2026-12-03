import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { routes } from './routes';

export function NotFoundPage() {
  const { t } = useTranslation('common');

  return (
    <main>
      <h1>{t('notFound.title')}</h1>
      <Link to={routes.health}>{t('notFound.back')}</Link>
    </main>
  );
}
