import { useTranslation } from 'react-i18next';

import { Artwork } from '@/shared/ui';

import type { ProductHeroProps } from './detail.types';
import { variantTrait } from './variant-trait';

import styles from './ProductHero.module.css';

export function ProductHero({ product, characteristics }: ProductHeroProps) {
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
        <h1>{product.name}</h1>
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
