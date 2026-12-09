import { useState } from 'react';

import type { OfferSelectionProps, OfferSelectionState } from './detail.types';
import { DetailContent } from './DetailContent';
import { OfferList } from './OfferList';
import { ProductHero } from './ProductHero';
import { PurchasePanel } from './PurchasePanel';
import { VariantSelectors } from './VariantSelectors';

import styles from './ProductDetailPage.module.css';

export function OfferSelection({ detail, preview }: OfferSelectionProps) {
  const { product, characteristics, variants, hasMoreVariants, offers, hasMoreOffers } = detail;
  const [selection, setSelection] = useState<OfferSelectionState>({ productId: product.id });
  const offerId = selection.productId === product.id ? selection.offerId : undefined;
  const selected =
    offerId === undefined
      ? offers.find((offer) => offer.purchasable)
      : offers.find((offer) => offer.id === offerId && offer.purchasable);
  const selectionLost = offerId !== undefined && !selected;
  const minimum = product.price?.amountMinor;
  const pricesVary =
    minimum !== undefined &&
    offers.some(({ purchasable, price }) => purchasable && price.amountMinor > minimum);

  if (selection.productId !== product.id) {
    setSelection({ productId: product.id });
  } else if (offerId && selectionLost) {
    setSelection({ productId: product.id, offerId: null });
  }

  return (
    <div className={styles.layout}>
      <div className={styles.intro}>
        <ProductHero
          product={preview ? { ...product, ...preview } : product}
          characteristics={preview ?? characteristics}
          variantNames={[product.name, ...variants.map((variant) => variant.name)]}
        />
        <VariantSelectors
          product={product}
          characteristics={characteristics}
          variants={variants}
          hasMoreVariants={hasMoreVariants}
          activeSlug={preview?.slug ?? product.slug}
        />
      </div>
      <PurchasePanel
        product={product}
        selected={selected}
        selectionLost={selectionLost}
        pending={!!preview}
        pricesVary={pricesVary}
        hasOffers={offers.length > 0}
      />
      <OfferList
        offers={offers}
        hasMore={hasMoreOffers}
        selectedId={selected?.id}
        onSelect={(next) => setSelection({ productId: product.id, offerId: next })}
        pending={!!preview}
      />
      <DetailContent detail={detail} pending={!!preview} />
    </div>
  );
}
