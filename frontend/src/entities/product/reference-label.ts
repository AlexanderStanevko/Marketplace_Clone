import type { TFunction } from 'i18next';

import { defaultLanguage } from '@/shared/i18n';

import type { Reference } from './product.types';

const referenceCodes = {
  platform: ['steam', 'console', 'universal', 'legacy'],
  region: ['global', 'europe', 'north-america', 'restricted'],
  genre: ['action', 'adventure', 'strategy'],
} as const;

const knownReferenceCodes = Object.values(referenceCodes).flat();

export function referenceLabel(reference: Reference, t: TFunction<'catalog'>) {
  const code = knownReferenceCodes.find((value) => value === reference.code);
  return code ? t(`references.${code}`) : reference.name;
}

export function snapshotReferenceLabel(
  name: string,
  kind: 'platform' | 'region',
  t: TFunction<'catalog'>,
) {
  const code = referenceCodes[kind].find(
    (candidate) => t(`references.${candidate}`, { lng: defaultLanguage }) === name,
  );
  return code ? t(`references.${code}`) : name;
}
