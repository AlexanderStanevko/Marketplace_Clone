import { useState } from 'react';

import type { OfferSelectionProps } from './detail.types';
import { DetailContent } from './DetailContent';
import { OfferList } from './OfferList';
import { ProductHero } from './ProductHero';
import { PurchasePanel } from './PurchasePanel';
import { VariantSelectors } from './VariantSelectors';

import styles from './ProductDetailPage.module.css';

export function OfferSelection({ detail }: OfferSelectionProps) {
  const { product, characteristics, variants, hasMoreVariants, offers, hasMoreOffers } = detail;
  const [offerId, setOfferId] = useState<string | null>();
  const selected =
    offerId === undefined
      ? offers.find((offer) => offer.purchasable)
      : offers.find((offer) => offer.id === offerId && offer.purchasable);
  const selectionLost = offerId !== undefined && !selected;

  if (offerId && selectionLost) {
    setOfferId(null);
  }

  return (
    <div className={styles.layout}>
      <div className={styles.intro}>
        <ProductHero product={product} characteristics={characteristics} />
        <VariantSelectors
          product={product}
          characteristics={characteristics}
          variants={variants}
          hasMoreVariants={hasMoreVariants}
        />
      </div>
      <PurchasePanel product={product} selected={selected} selectionLost={selectionLost} />
      <OfferList
        offers={offers}
        hasMore={hasMoreOffers}
        selectedId={selected?.id}
        onSelect={setOfferId}
      />
      <DetailContent detail={detail} />
    </div>
  );
}
