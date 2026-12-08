import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { ShoppableProductGrid } from '@/features/cart';
import { Artwork, RequestState } from '@/shared/ui';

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

export function HomepageSections({ sections, catalogTo }: HomepageSectionsProps) {
  const { t } = useTranslation('homepage');
  const visible = sections.filter(
    (section) => section.status === homepageSectionStatuses.unavailable || section.items.length > 0,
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
                    <h2 className={styles.bannerTitle}>{banner.title}</h2>
                    {banner.description && <p>{banner.description}</p>}
                    {banner.targetPath === catalogTo && (
                      <Link className={styles.browse} to={catalogTo}>
                        {t('browse')}
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </section>
          );
        }

        return (
          <section className={styles.section} key={section.id} aria-labelledby={headingId}>
            <h2 id={headingId}>{heading}</h2>
            <ShoppableProductGrid products={section.items} layout="collection" />
          </section>
        );
      })}
    </div>
  );
}
