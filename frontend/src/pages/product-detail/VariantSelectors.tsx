import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { catalogPath, productPath } from '@/entities/product';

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
  const choices = [{ ...product, ...characteristics }, ...variants].sort((a, b) =>
    a.slug.localeCompare(b.slug),
  );

  return (
    <section className={styles.variants}>
      <h2>{t('variants')}</h2>
      <ul>
        {choices.map((variant) => {
          const to = productPath(variant.slug);
          const trait = variantTrait(variant, i18n.language, t);
          const current = variant.slug === activeSlug;
          const label = trait?.value ?? variant.platform.name;
          const context = trait
            ? catalog('variant', { platform: variant.platform.name, region: variant.region.name })
            : variant.region.name;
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
