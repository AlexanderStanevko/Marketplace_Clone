import type { ProductSummary } from '@/entities/product';

import type {
  homepageSectionStatuses,
  homepageSectionTypes,
  homepageTitles,
} from './homepage.constants';

type TitleKey = keyof typeof homepageTitles;
type SectionType = (typeof homepageSectionTypes)[keyof typeof homepageSectionTypes];
type HeroSectionType = typeof homepageSectionTypes.hero;
export type Banner = {
  id: string;
  title: string;
  description: string | null;
  imagePath: string;
  targetPath: string;
};
type SectionBase = {
  id: string;
  code: string;
  titleKey: TitleKey | null;
  status: (typeof homepageSectionStatuses)[keyof typeof homepageSectionStatuses];
};
export type Section = SectionBase &
  (
    | { type: HeroSectionType; items: Banner[] }
    | { type: Exclude<SectionType, HeroSectionType>; items: ProductSummary[] }
  );
export type HomepageResponse = { sections: Section[] };
export type HomepageSectionsProps = HomepageResponse & { catalogTo: string };
