import { queryOptions } from '@tanstack/react-query';

import { isProductSummary } from '@/entities/product';
import {
  ApiError,
  clientErrorCodes,
  getJSON,
  isRecord,
  isUuid,
  marketplaceKeys,
} from '@/shared/api';

import {
  homepageSectionStatuses,
  homepageSectionTypes,
  homepageTitles,
  maxHomepageSectionItems,
  maxHomepageSections,
} from './homepage.constants';
import type { Banner, HomepageResponse, Section } from './homepage.types';

const homepagePath = '/homepage';
const homepageFreshnessMs = 60_000;
const sectionTypes = new Set<unknown>(Object.values(homepageSectionTypes));
const titleKeys = new Set<unknown>(Object.keys(homepageTitles));
const targetPath = /^\/(?:products(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)?)?$/;

export const homepageQuery = queryOptions({
  queryKey: [marketplaceKeys.homepage],
  queryFn: async ({ signal }) => parseHomepage(await getJSON(homepagePath, signal)),
  staleTime: homepageFreshnessMs,
  retry: false,
});

export function parseHomepage(value: unknown): HomepageResponse {
  if (
    !isRecord(value) ||
    !Array.isArray(value.sections) ||
    value.sections.length > maxHomepageSections ||
    !value.sections.every(isSection)
  ) {
    throw new ApiError(clientErrorCodes.unexpected);
  }
  return { sections: value.sections };
}

function isSection(value: unknown): value is Section {
  if (
    !isRecord(value) ||
    !isUuid(value.id) ||
    typeof value.code !== 'string' ||
    (value.titleKey !== null && !titleKeys.has(value.titleKey)) ||
    (value.status !== homepageSectionStatuses.ready &&
      value.status !== homepageSectionStatuses.unavailable) ||
    !Array.isArray(value.items) ||
    value.items.length > maxHomepageSectionItems ||
    (value.status === homepageSectionStatuses.unavailable && value.items.length !== 0) ||
    !sectionTypes.has(value.type)
  ) {
    return false;
  }

  return value.type === homepageSectionTypes.hero
    ? value.items.every(isBanner)
    : value.items.every(isProductSummary);
}

function isBanner(value: unknown): value is Banner {
  return (
    isRecord(value) &&
    isUuid(value.id) &&
    typeof value.title === 'string' &&
    (value.description === null || typeof value.description === 'string') &&
    typeof value.imagePath === 'string' &&
    typeof value.targetPath === 'string' &&
    targetPath.test(value.targetPath)
  );
}
