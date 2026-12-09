import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { usePriceFormat } from '@/shared/currency';
import { localeForLanguage } from '@/shared/i18n';
import { Artwork } from '@/shared/ui';

import { productPath } from './product-path';
import { percentScale } from './product.constants';
import type { ProductCardProps } from './product.types';
import { referenceLabel } from './reference-label';

import styles from './ProductCard.module.css';

export function ProductCard({ product, layout = 'collection', artworkAction }: ProductCardProps) {
  const { t, i18n } = useTranslation('catalog');
  const language = localeForLanguage(i18n.language);
  const prices = usePriceFormat();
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
          {t('variant', {
            platform: referenceLabel(product.platform, t),
            region: referenceLabel(product.region, t),
          })}
        </p>
        <div className={styles.pricing}>
          {product.price ? (
            <>
              <strong className={styles.price}>{prices.display(product.price)}</strong>
              {product.referencePrice && (
                <s className={styles.reference}>{prices.display(product.referencePrice)}</s>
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
