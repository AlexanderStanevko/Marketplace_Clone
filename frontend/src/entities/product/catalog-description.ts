import type { TFunction } from 'i18next';

import { supportedLanguages } from '@/shared/i18n';

const sources = supportedLanguages.en.resources.product.demoDescriptions;

function isDemoItem(slug: string): slug is keyof typeof sources {
  return Object.hasOwn(sources, slug);
}

export function catalogDescription(slug: string, description: string, t: TFunction<'product'>) {
  return isDemoItem(slug) && sources[slug] === description
    ? t(`demoDescriptions.${slug}`)
    : description;
}
