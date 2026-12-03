import 'i18next';
import type { defaultNamespace } from './i18n.config';
import type { en } from './locales/en';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof defaultNamespace;
    resources: typeof en;
    strictKeyChecks: true;
  }
}
