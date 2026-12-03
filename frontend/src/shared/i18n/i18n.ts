import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { defaultLanguage, defaultNamespace } from './i18n.config';
import { en } from './locales/en';

export const i18n = createInstance();

await i18n.use(initReactI18next).init({
  resources: { [defaultLanguage]: en },
  lng: defaultLanguage,
  fallbackLng: defaultLanguage,
  supportedLngs: [defaultLanguage],
  defaultNS: defaultNamespace,
  interpolation: { escapeValue: false },
});
