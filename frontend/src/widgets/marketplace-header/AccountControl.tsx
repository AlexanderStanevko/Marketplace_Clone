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
import { Button } from '@/shared/ui';

import { AccountDisclosure } from './AccountDisclosure';

import styles from './AccountControl.module.css';
import icons from './HeaderIcons.module.css';

export function AccountControl() {
  const { t } = useTranslation('auth');
  const { t: shell } = useTranslation('shell');
  const { t: errorText } = useTranslation('errors');
  const { key, pathname, search } = useLocation();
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
  const triggerClass = `${styles.control} ${styles.accountTrigger}`;

  if (query.isPending) {
    return (
      <button type="button" className={triggerClass} aria-label={t('checking')} disabled>
        {icon}
        {label}
      </button>
    );
  }

  if (query.isError) {
    return (
      <details className={styles.account}>
        <summary className={triggerClass}>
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
      <Link className={triggerClass} to={signIn} aria-label={t('signIn')}>
        {icon}
        {label}
      </Link>
    );
  }

  return (
    <AccountDisclosure
      key={key}
      name={query.data.user.displayName}
      pending={logout.isPending}
      error={logout.isError ? errorText(getApiErrorKey(logout.error)) : undefined}
      onSignOut={() => logout.mutate()}
    />
  );
}
