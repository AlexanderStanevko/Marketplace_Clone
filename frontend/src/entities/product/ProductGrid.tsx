import type { ProductGridProps } from './product.types';
import { ProductCard } from './ProductCard';

import styles from './ProductGrid.module.css';

export function ProductGrid({ products, layout, renderArtworkAction }: ProductGridProps) {
  return (
    <ul className={styles[layout]}>
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard
            product={product}
            layout={layout}
            artworkAction={renderArtworkAction?.(product)}
          />
        </li>
      ))}
    </ul>
  );
}
