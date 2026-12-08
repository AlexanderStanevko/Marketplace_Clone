import { ProductGrid } from '@/entities/product';
import type { ProductGridProps } from '@/entities/product';

import { purchaseCapacity } from './purchase-capacity';
import { QuickAdd } from './QuickAdd';
import { usePurchaseCart } from './use-cart';

export function ShoppableProductGrid({
  products,
  layout,
}: Pick<ProductGridProps, 'products' | 'layout'>) {
  const cart = usePurchaseCart();
  return (
    <ProductGrid
      products={products}
      layout={layout}
      renderArtworkAction={(product) =>
        product.available &&
        product.lowestPricedOfferId && (
          <QuickAdd
            key={product.lowestPricedOfferId}
            offerId={product.lowestPricedOfferId}
            name={product.name}
            cartStatus={cart.status}
            capacity={purchaseCapacity(
              cart.items,
              product.lowestPricedOfferId,
              product.lowestPricedOfferAvailableQuantity ?? undefined,
            )}
          />
        )
      }
    />
  );
}
