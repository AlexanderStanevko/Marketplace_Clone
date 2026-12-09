import { afterEach, describe, expect, it, vi } from 'vitest';

import { i18n } from './i18n';
import {
  defaultLanguage,
  languagePreferenceKey,
  resolveLanguage,
  supportedLanguages,
} from './i18n.config';

function strings(tree: object, prefix = ''): [string, string][] {
  return Object.entries(tree).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'string' ? [[path, value]] : strings(value, path);
  });
}

const english = strings(supportedLanguages.en.resources);
const pluralSuffix = /_(?:one|few|many|other)$/u;
const tokens = (phrase: string) =>
  [...phrase.matchAll(/\{\{(\w+)\}\}/gu)].map((match) => match[1]).sort();

describe('marketplace locales', () => {
  afterEach(async () => {
    await i18n.changeLanguage(defaultLanguage);
    vi.unstubAllGlobals();
  });

  it('covers every English translation and the additional locale plural forms', () => {
    for (const [language, entry] of Object.entries(supportedLanguages)) {
      const translated = new Map(strings(entry.resources));
      for (const [path, original] of english) {
        const phrase = translated.get(path);
        expect(phrase, `${language}: ${path}`).toBeTruthy();
        expect(tokens(phrase ?? '')).toEqual(tokens(original));
        if (path.endsWith('_other')) {
          for (const plural of new Intl.PluralRules(entry.locale).resolvedOptions()
            .pluralCategories) {
            const pluralForm = path.replace(pluralSuffix, `_${plural}`);
            expect(translated.get(pluralForm), `${language}: ${pluralForm}`).toBeTruthy();
            expect(tokens(translated.get(pluralForm) ?? '')).toEqual(tokens(original));
          }
        }
      }
    }
  });

  it('updates the document language and persists each supported choice', async () => {
    const setItem = vi.fn();
    const root = { lang: 'en' };
    vi.stubGlobal('localStorage', { setItem });
    vi.stubGlobal('document', { documentElement: root });

    await i18n.changeLanguage('lt');

    expect(i18n.t('shell:catalog')).toBe('Katalogas');
    expect(root.lang).toBe('lt');
    expect(setItem).toHaveBeenLastCalledWith(languagePreferenceKey, 'lt');

    await i18n.changeLanguage('ru');

    expect(i18n.t('search:count', { count: 22 })).toBe('22 подсказки');
    expect(root.lang).toBe('ru');
    expect(setItem).toHaveBeenLastCalledWith(languagePreferenceKey, 'ru');
  });

  it('falls back to English for invalid preferences even when storage is inaccessible', async () => {
    vi.stubGlobal('localStorage', {
      setItem: () => {
        throw new Error('inaccessible storage');
      },
    });

    expect(resolveLanguage('unknown')).toBe('en');
    expect(resolveLanguage(null)).toBe('en');
    await i18n.changeLanguage('lt');
    expect(i18n.t('shell:catalog')).toBe('Katalogas');
  });
});
