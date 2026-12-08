import type { TFunction } from 'i18next';

import { identityLimits } from '@/entities/session';

import type { CredentialsForm, FormErrors } from './AuthPage.types';

export function validateCredentials(
  form: CredentialsForm,
  register: boolean,
  t: TFunction<'auth'>,
): FormErrors {
  const { email, password, displayName, confirmation } = form;
  const errors: FormErrors = {};
  const name = displayName.trim();
  const address = email.trim();
  const passwordLength = [...password].length;
  if (
    address.length > identityLimits.email ||
    !/^[\x21-\x7e]+@[a-z\d][a-z\d.-]*\.[a-z\d]+$/i.test(address)
  ) {
    errors.email = t('emailError');
  }
  if (passwordLength < identityLimits.minPassword || passwordLength > identityLimits.maxPassword) {
    errors.password = t('passwordError', {
      min: identityLimits.minPassword,
      max: identityLimits.maxPassword,
    });
  }
  if (
    register &&
    (!name || [...name].length > identityLimits.displayName || /\p{Cc}/u.test(name))
  ) {
    errors.displayName = t('nameError', { max: identityLimits.displayName });
  }
  if (register && password !== confirmation) {
    errors.confirmation = t('confirmationError');
  }
  return errors;
}
