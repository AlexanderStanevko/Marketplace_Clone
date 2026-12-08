import { useTranslation } from 'react-i18next';

import { identityLimits } from '@/entities/session';
import { Input } from '@/shared/ui';

import type { AuthFieldsProps } from './AuthPage.types';
import { PasswordInput } from './PasswordInput';

import styles from './AuthPage.module.css';

export function AuthFields({ id, fields, errors, register, onChange }: AuthFieldsProps) {
  const { t } = useTranslation('auth');
  return (
    <>
      {register && (
        <Input
          id={`${id}-displayName`}
          name="displayName"
          label={t('name')}
          autoComplete="nickname"
          value={fields.displayName}
          onChange={(event) => onChange('displayName', event.target.value)}
          error={errors.displayName}
          required
        />
      )}
      <Input
        id={`${id}-email`}
        name="email"
        label={t('email')}
        autoComplete="email"
        type="email"
        value={fields.email}
        onChange={(event) => onChange('email', event.target.value)}
        error={errors.email}
        required
      />
      <PasswordInput
        id={`${id}-password`}
        value={fields.password}
        onChange={(value) => onChange('password', value)}
        error={errors.password}
        register={register}
      />
      {register && (
        <>
          <p className={styles.hint}>
            {t('passwordHint', {
              min: identityLimits.minPassword,
              max: identityLimits.maxPassword,
            })}
          </p>
          <PasswordInput
            id={`${id}-confirmation`}
            value={fields.confirmation}
            onChange={(value) => onChange('confirmation', value)}
            error={errors.confirmation}
            register
            confirmation
          />
        </>
      )}
    </>
  );
}
