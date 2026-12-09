import { useTranslation } from 'react-i18next';

import { ShoppableProductGrid } from '@/features/cart';
import { ActionLink, Artwork, EmptyState, PackageIcon, RequestState } from '@/shared/ui';

import { bannerTitle } from './banner-title';
import {
  homepageSectionStatuses,
  homepageSectionTypes,
  homepageTitles,
} from './homepage.constants';
import type { HomepageSectionsProps } from './homepage.types';

import styles from './HomepageSections.module.css';

const defaultTitles = {
  [homepageSectionTypes.hero]: 'banners',
  [homepageSectionTypes.bestSellers]: 'bestSellers',
  [homepageSectionTypes.deals]: 'deals',
  [homepageSectionTypes.newArrivals]: 'newArrivals',
} as const;

const emptyCollections = {
  [homepageSectionTypes.bestSellers]: {
    title: 'emptyBestSellers',
    description: 'emptyBestSellersDescription',
    icon: 'M4 20h16M6 17v-4m6 4V8m6 9V4',
  },
  [homepageSectionTypes.deals]: {
    title: 'emptyDeals',
    description: 'emptyDealsDescription',
    icon: 'M3 4h8l10 10-7 7L4 11V4Zm4 4h.01',
  },
  [homepageSectionTypes.newArrivals]: {
    title: 'emptyNewArrivals',
    description: 'emptyNewArrivalsDescription',
    icon: null,
  },
} as const;

export function HomepageSections({ sections, catalogTo }: HomepageSectionsProps) {
  const { t } = useTranslation('homepage');
  const visible = sections.filter(
    (section) =>
      section.type !== homepageSectionTypes.hero ||
      section.status === homepageSectionStatuses.unavailable ||
      section.items.length > 0,
  );

  if (visible.length === 0) {
    return <RequestState kind="empty" message={t('empty')} />;
  }

  return (
    <div className={styles.sections}>
      {visible.map((section) => {
        const headingId = `section-${section.id}`;
        const heading = t(
          section.titleKey ? homepageTitles[section.titleKey] : defaultTitles[section.type],
        );

        if (section.status === homepageSectionStatuses.unavailable) {
          return (
            <section className={styles.section} key={section.id} aria-labelledby={headingId}>
              <h2 id={headingId}>{heading}</h2>
              <RequestState kind="empty" message={t('unavailable')} />
            </section>
          );
        }

        if (section.type === homepageSectionTypes.hero) {
          return (
            <section className={styles.section} key={section.id} aria-label={heading}>
              {section.items.map((banner) => (
                <article className={styles.banner} key={banner.id}>
                  <Artwork path={banner.imagePath} alt="" className={styles.bannerImage} />
                  <div className={styles.bannerCopy}>
                    <h2 className={styles.bannerTitle}>{bannerTitle(banner, t)}</h2>
                    {banner.description && <p>{banner.description}</p>}
                    {banner.targetPath === catalogTo && (
                      <ActionLink to={catalogTo}>{t('browse')}</ActionLink>
                    )}
                  </div>
                </article>
              ))}
            </section>
          );
        }

        const empty = emptyCollections[section.type];
        return (
          <section className={styles.section} key={section.id} aria-labelledby={headingId}>
            <h2 id={headingId}>{heading}</h2>
            {section.items.length > 0 ? (
              <ShoppableProductGrid products={section.items} layout="collection" />
            ) : (
              <EmptyState
                compact
                title={t(empty.title)}
                description={t(empty.description)}
                icon={
                  empty.icon ? (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d={empty.icon} />
                    </svg>
                  ) : (
                    <PackageIcon />
                  )
                }
              />
            )}
          </section>
        );
      })}
    </div>
  );
}
