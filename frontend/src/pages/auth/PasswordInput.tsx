import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, Input } from '@/shared/ui';

import type { PasswordInputProps } from './AuthPage.types';

import styles from './AuthPage.module.css';

export function PasswordInput({
  id,
  value,
  onChange,
  error,
  register,
  confirmation,
}: PasswordInputProps) {
  const { t } = useTranslation('auth');
  const [visible, setVisible] = useState(false);
  const visibilityLabel = confirmation
    ? t(visible ? 'hideConfirmation' : 'showConfirmation')
    : t(visible ? 'hidePassword' : 'showPassword');
  return (
    <Input
      id={id}
      name={confirmation ? 'confirmation' : 'password'}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      label={t(confirmation ? 'confirmation' : 'password')}
      type={visible ? 'text' : 'password'}
      autoComplete={register ? 'new-password' : 'current-password'}
      error={error}
      required
      trailingAction={
        <Button
          className={styles.toggle}
          variant="quiet"
          aria-label={visibilityLabel}
          aria-controls={id}
          onClick={() => setVisible((previous) => !previous)}
        >
          {t(visible ? 'hide' : 'show')}
        </Button>
      }
    />
  );
}
