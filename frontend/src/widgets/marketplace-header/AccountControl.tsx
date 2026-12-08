import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';

import {
  authMutationPolicy,
  endSession,
  returnToParam,
  sessionQuery,
  signInPath,
} from '@/entities/session';
import { getApiErrorKey } from '@/shared/i18n';
import { Button, IconButton } from '@/shared/ui';

import styles from './AccountControl.module.css';
import icons from './HeaderIcons.module.css';

export function AccountControl() {
  const { t } = useTranslation('auth');
  const { t: shell } = useTranslation('shell');
  const { t: errorText } = useTranslation('errors');
  const { pathname, search } = useLocation();
  const client = useQueryClient();
  const query = useQuery(sessionQuery);
  const logout = useMutation({
    mutationFn: () => endSession(client),
    ...authMutationPolicy,
  });
  const signIn = {
    pathname: signInPath,
    search: new URLSearchParams({ [returnToParam]: pathname + search }).toString(),
  };
  const icon = <span className={icons.person} aria-hidden="true" />;
  const label = <span className={styles.label}>{shell('account')}</span>;

  if (query.isPending) {
    return <IconButton label={t('checking')} icon={icon} collapseLabelOnNarrowViewport disabled />;
  }

  if (query.isError) {
    return (
      <details className={styles.account}>
        <summary className={styles.control}>
          {icon}
          {label}
        </summary>
        <div className={styles.panel}>
          <output>{t('accountUnavailable')}</output>
          <Button variant="quiet" onClick={() => void query.refetch()} loading={query.isFetching}>
            {t('retry')}
          </Button>
          <Link to={signIn}>{t('signIn')}</Link>
        </div>
      </details>
    );
  }

  if (!query.data) {
    return (
      <Link className={styles.control} to={signIn} aria-label={t('signIn')}>
        {icon}
        {label}
      </Link>
    );
  }

  const session = query.data;
  return (
    <details className={styles.account}>
      <summary className={styles.control}>
        {icon}
        {label}
      </summary>
      <div className={styles.panel}>
        <p>{t('signedInAs', { name: session.user.displayName })}</p>
        <Button variant="quiet" loading={logout.isPending} onClick={() => logout.mutate()}>
          {t('signOut')}
        </Button>
        {logout.isError && <p role="alert">{errorText(getApiErrorKey(logout.error))}</p>}
      </div>
    </details>
  );
}
