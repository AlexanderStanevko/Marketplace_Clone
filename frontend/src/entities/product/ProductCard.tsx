import { useTranslation } from 'react-i18next';

import { Artwork } from '@/shared/ui';

import { percentScale } from './product.constants';
import type { Money, ProductCardProps } from './product.types';

import styles from './ProductCard.module.css';

const minorUnitsPerEuro = 100;

function formatMoney(money: Money, language: string) {
  return new Intl.NumberFormat(language, { style: 'currency', currency: money.currency }).format(
    money.amountMinor / minorUnitsPerEuro,
  );
}

export function ProductCard({ product, layout = 'collection' }: ProductCardProps) {
  const { t, i18n } = useTranslation('catalog');
  const language = i18n.language;
  const discount = product.discountPercent
    ? new Intl.NumberFormat(language, { style: 'percent' }).format(
        product.discountPercent / percentScale,
      )
    : null;

  const Heading = layout === 'catalog' ? 'h2' : 'h3';

  return (
    <article className={styles.card} data-layout={layout}>
      <Artwork
        className={styles.cover}
        path={product.imagePath}
        alt={product.imageAlt ?? t('coverAlt', { name: product.name })}
        loading="lazy"
        decoding="async"
      />
      <div className={styles.body}>
        <Heading className={styles.name}>{product.name}</Heading>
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
