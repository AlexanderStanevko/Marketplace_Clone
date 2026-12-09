import { useTranslation } from 'react-i18next';

import { Artwork } from '@/shared/ui';

import type { ProductHeroProps } from './detail.types';
import { variantTrait } from './variant-trait';

import styles from './ProductHero.module.css';

export function ProductHero({ product, characteristics, variantNames }: ProductHeroProps) {
  const { t, i18n } = useTranslation('product');
  const { t: catalog } = useTranslation('catalog');
  const trait = variantTrait(characteristics, i18n.language, t);
  const facts = [
    { label: t('platform'), value: product.platform.name },
    { label: t('region'), value: product.region.name },
    ...(trait ? [trait] : []),
  ];

  return (
    <section className={styles.hero}>
      <Artwork
        className={styles.cover}
        path={product.imagePath}
        alt={product.imageAlt ?? t('cover', { name: product.name })}
      />
      <div className={styles.identity}>
        <p className={styles.type}>{catalog(`productType.${product.type}`)}</p>
        <div className={styles.title}>
          <h1>{product.name}</h1>
          {[...new Set(variantNames)]
            .filter((name) => name !== product.name)
            .map((name) => (
              <span key={name} aria-hidden="true">
                {name}
              </span>
            ))}
        </div>
      </div>
      <dl className={styles.facts}>
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
