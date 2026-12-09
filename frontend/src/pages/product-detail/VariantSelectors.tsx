import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { catalogPath, productPath, referenceLabel } from '@/entities/product';
import { localeForLanguage } from '@/shared/i18n';

import type { VariantSelectorsProps } from './detail.types';
import { variantTrait } from './variant-trait';

import styles from './VariantSelectors.module.css';

export function VariantSelectors({
  product,
  characteristics,
  variants,
  hasMoreVariants,
  activeSlug,
}: VariantSelectorsProps) {
  const { t, i18n } = useTranslation('product');
  const { t: catalog } = useTranslation('catalog');
  const locale = localeForLanguage(i18n.language);
  const choices = [{ ...product, ...characteristics }, ...variants].sort((a, b) =>
    a.slug.localeCompare(b.slug),
  );

  return (
    <section className={styles.variants}>
      <h2>{t('variants')}</h2>
      <ul>
        {choices.map((variant) => {
          const to = productPath(variant.slug);
          const trait = variantTrait(variant, locale, t);
          const current = variant.slug === activeSlug;
          const platform = referenceLabel(variant.platform, catalog);
          const region = referenceLabel(variant.region, catalog);
          const label = trait?.value ?? platform;
          const context = trait ? catalog('variant', { platform, region }) : region;
          const details = (
            <>
              <strong>{label}</strong>
              <span>{context}</span>
            </>
          );
          return (
            <li key={variant.id}>
              {current ? (
                <span className={styles.choice} aria-current="page">
                  {details}
                  <span className={styles.current}>{t('currentVariant')}</span>
                </span>
              ) : (
                to && (
                  <Link className={styles.choice} to={to}>
                    {details}
                  </Link>
                )
              )}
            </li>
          );
        })}
      </ul>
      {hasMoreVariants && <Link to={catalogPath}>{t('moreVariants')}</Link>}
    </section>
  );
}
