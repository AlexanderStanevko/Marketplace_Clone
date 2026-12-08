import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { Artwork } from '@/shared/ui';

import { formatMoney } from './format-money';
import { productPath } from './product-path';
import { percentScale } from './product.constants';
import type { ProductCardProps } from './product.types';

import styles from './ProductCard.module.css';

export function ProductCard({ product, layout = 'collection', artworkAction }: ProductCardProps) {
  const { t, i18n } = useTranslation('catalog');
  const language = i18n.language;
  const discount = product.discountPercent
    ? new Intl.NumberFormat(language, { style: 'percent' }).format(
        product.discountPercent / percentScale,
      )
    : null;

  const Heading = layout === 'catalog' ? 'h2' : 'h3';
  const to = productPath(product.slug);

  return (
    <article className={styles.card} data-layout={layout}>
      <div className={styles.artwork}>
        <Artwork
          className={styles.cover}
          path={product.imagePath}
          alt={product.imageAlt ?? t('coverAlt', { name: product.name })}
          loading="lazy"
          decoding="async"
        />
        {artworkAction && <div className={styles.artworkAction}>{artworkAction}</div>}
      </div>
      <div className={styles.body}>
        <Heading className={styles.name}>
          {to ? (
            <Link to={to} className={styles.productLink}>
              {product.name}
            </Link>
          ) : (
            product.name
          )}
        </Heading>
        <p className={styles.meta}>
          {t('variant', { platform: product.platform.name, region: product.region.name })}
        </p>
        <div className={styles.pricing}>
          {product.price ? (
            <>
              <strong className={styles.price}>{formatMoney(product.price, language)}</strong>
              {product.referencePrice && (
                <s className={styles.reference}>{formatMoney(product.referencePrice, language)}</s>
              )}
              {discount && (
                <span className={styles.discount}>{t('discount', { percent: discount })}</span>
              )}
            </>
          ) : (
            <span className={styles.unavailable}>{t('unavailable')}</span>
          )}
        </div>
      </div>
    </article>
  );
}
