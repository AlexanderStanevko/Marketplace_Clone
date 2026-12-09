import type { TFunction } from 'i18next';

import type { Reference } from './product.types';

const knownReferenceCodes = [
  'steam',
  'console',
  'universal',
  'global',
  'europe',
  'north-america',
  'action',
  'adventure',
  'strategy',
] as const;

export function referenceLabel(reference: Reference, t: TFunction<'catalog'>) {
  const code = knownReferenceCodes.find((value) => value === reference.code);
  return code ? t(`references.${code}`) : reference.name;
}
