import { useTranslation } from 'react-i18next';

import { getApiErrorKey } from '@/shared/i18n';

import { Button } from '../button/Button';
import type { RequestStateProps } from './RequestState.types';

import styles from './RequestState.module.css';

export function RequestState(state: RequestStateProps) {
  const { t } = useTranslation(['common', 'errors']);

  if (state.kind === 'error') {
    return (
      <div className={styles.state}>
        <p role="alert">{t(getApiErrorKey(state.error), { ns: 'errors' })}</p>
        <Button onClick={state.retry}>{t('requests.retry')}</Button>
      </div>
    );
  }

  return (
    <output className={styles.state}>
      {state.kind === 'loading' ? t('requests.loading') : state.message}
    </output>
  );
}
