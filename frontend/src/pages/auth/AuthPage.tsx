import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';

import {
  authMutationPolicy,
  establishSession,
  returnToParam,
  sessionQuery,
  signInPath,
  signUpPath,
} from '@/entities/session';
import type { Login, Registration } from '@/entities/session';
import { getApiErrorKey } from '@/shared/i18n';
import { Button } from '@/shared/ui';

import { validateCredentials } from './auth-form';
import { AuthFields } from './AuthFields';
import type { AuthPageProps, CredentialsForm, FormErrors } from './AuthPage.types';
import { safeReturnPath } from './return-path';

import styles from './AuthPage.module.css';

const emptyForm = { email: '', displayName: '', password: '', confirmation: '' };

export function AuthPage({ register = false }: AuthPageProps) {
  const { t } = useTranslation('auth');
  const { t: errorText } = useTranslation('errors');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const client = useQueryClient();
  const session = useQuery(sessionQuery);
  const [fields, setFields] = useState<CredentialsForm>(emptyForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [failure, setFailure] = useState<unknown>(null);
  const id = useId();
  const destination = safeReturnPath(params.get(returnToParam));
  const title = t(register ? 'signUp' : 'signIn');
  const mutation = useMutation({
    mutationFn: (input: Login | Registration) => establishSession(client, input),
    ...authMutationPolicy,
  });

  function change(field: keyof CredentialsForm, value: string) {
    setFields((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
    setFailure(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutation.isPending) {
      return;
    }
    const invalid = validateCredentials(fields, register, t);
    setErrors(invalid);
    setFailure(null);
    const first = Object.keys(invalid)[0];
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    const { email, password, displayName } = fields;
    try {
      await mutation.mutateAsync(register ? { email, password, displayName } : { email, password });
      setFields(emptyForm);
      void navigate(destination, { replace: true });
    } catch (error) {
      setFailure(error);
    } finally {
      mutation.reset();
    }
  }

  return (
    <section className={styles.panel}>
      <title>{title}</title>
      <h1>{title}</h1>
      {session.isPending && <output>{t('checking')}</output>}
      {session.isError && <output>{t('accountUnavailable')}</output>}
      {session.data && <p>{t('signedInAs', { name: session.data.user.displayName })}</p>}
      <form className={styles.form} noValidate onSubmit={(event) => void submit(event)}>
        <AuthFields id={id} fields={fields} errors={errors} register={register} onChange={change} />
        {failure !== null && (
          <p role="alert" className={styles.error}>
            {errorText(getApiErrorKey(failure))}
          </p>
        )}
        <Button type="submit" loading={mutation.isPending}>
          {title}
        </Button>
      </form>
      <Link
        to={{
          pathname: register ? signInPath : signUpPath,
          search: new URLSearchParams({ [returnToParam]: destination }).toString(),
        }}
      >
        {t(register ? 'signIn' : 'signUp')}
      </Link>
    </section>
  );
}
