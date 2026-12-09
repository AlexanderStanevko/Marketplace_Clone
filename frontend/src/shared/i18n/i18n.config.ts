import { en } from './locales/en';
import { lt } from './locales/lt';
import { ru } from './locales/ru';

export const defaultLanguage = 'en';
export const defaultNamespace = 'common';
export const languagePreferenceKey = 'marketplace-language';

export const supportedLanguages = {
  en: { name: 'English', locale: 'en', resources: en },
  lt: { name: 'Lietuvių', locale: 'lt-LT', resources: lt },
  ru: { name: 'Русский', locale: 'ru-RU', resources: ru },
} as const;

export function isSupportedLanguage(
  value: string | null,
): value is keyof typeof supportedLanguages {
  return value !== null && Object.hasOwn(supportedLanguages, value);
}

export function resolveLanguage(value: string | null) {
  return isSupportedLanguage(value) ? value : defaultLanguage;
}

export function localeForLanguage(value: string) {
  return supportedLanguages[resolveLanguage(value)].locale;
}
