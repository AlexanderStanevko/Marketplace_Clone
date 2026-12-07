import { useState } from 'react';

import { isArtworkPath } from '@/shared/ui';

import type { ProductBackdropProps } from './detail.types';

import styles from './ProductHero.module.css';

export function ProductBackdrop({ artwork, product }: ProductBackdropProps) {
  const [failedPaths, setFailedPaths] = useState<string[]>([]);
  const banner = artwork.find((image) => image.type === 'BANNER');
  const path = [banner?.path, product.imagePath].find(
    (candidate) => isArtworkPath(candidate) && !failedPaths.includes(candidate),
  );

  return path ? (
    <div className={styles.backdrop} aria-hidden="true">
      <img
        key={path}
        src={path}
        alt=""
        decoding="async"
        onError={() => setFailedPaths((failed) => [...failed, path])}
      />
    </div>
  ) : null;
}
