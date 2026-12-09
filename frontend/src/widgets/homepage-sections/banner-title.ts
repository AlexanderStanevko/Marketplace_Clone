import type { TFunction } from 'i18next';

import { defaultLanguage } from '@/shared/i18n';

import type { Banner } from './homepage.types';

const demoBannerKeys = {
  '00000015-0000-4000-8000-000000000001': 'demoBanners.neonHarbor',
  '00000015-0000-4000-8000-000000000002': 'demoBanners.archived',
  '00000015-0000-4000-8000-000000000003': 'demoBanners.upcoming',
} as const;

function isDemoBanner(id: string): id is keyof typeof demoBannerKeys {
  return Object.hasOwn(demoBannerKeys, id);
}

export function bannerTitle(banner: Banner, t: TFunction<'homepage'>) {
  if (!isDemoBanner(banner.id)) {
    return banner.title;
  }
  const key = demoBannerKeys[banner.id];
  return t(key, { lng: defaultLanguage }) === banner.title ? t(key) : banner.title;
}
