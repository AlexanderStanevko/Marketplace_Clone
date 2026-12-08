import { ProductGrid } from '@/entities/product';
import type { ProductGridProps } from '@/entities/product';

import { QuickAdd } from './QuickAdd';

export function ShoppableProductGrid({
  products,
  layout,
}: Pick<ProductGridProps, 'products' | 'layout'>) {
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
          />
        )
      }
    />
  );
}
