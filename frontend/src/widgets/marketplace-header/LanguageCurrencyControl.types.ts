import type { LanguageCode } from '@/shared/i18n';

export type PreferenceDraft = { language: LanguageCode; currency: string };
export type PreferenceSelector = keyof PreferenceDraft;
