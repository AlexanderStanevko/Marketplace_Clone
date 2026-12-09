import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { readPreference, writePreference } from '@/shared/config';

import {
  defaultLanguage,
  defaultNamespace,
  languagePreferenceKey,
  resolveLanguage,
  supportedLanguages,
} from './i18n.config';

export const i18n = createInstance();

await i18n.use(initReactI18next).init({
  resources: Object.fromEntries(
    Object.entries(supportedLanguages).map(([code, { resources }]) => [code, resources]),
  ),
  lng: resolveLanguage(readPreference(languagePreferenceKey)),
  fallbackLng: defaultLanguage,
  supportedLngs: Object.keys(supportedLanguages),
  defaultNS: defaultNamespace,
  interpolation: { escapeValue: false },
});

function updateDocumentLanguage(value: string) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = resolveLanguage(value);
  }
}

updateDocumentLanguage(i18n.language);
i18n.on('languageChanged', (value) => {
  const language = resolveLanguage(value);
  writePreference(languagePreferenceKey, language);
  updateDocumentLanguage(language);
});
