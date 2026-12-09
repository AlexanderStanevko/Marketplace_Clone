import { useState } from 'react';

import { isArtworkPath } from './artwork-path';
import type { ArtworkProps } from './Artwork.types';

import styles from './Artwork.module.css';

export function Artwork({ path, alt, className, ...props }: ArtworkProps) {
  const [failedPath, setFailedPath] = useState<string>();
  if (!isArtworkPath(path) || failedPath === path) {
    return (
      <span className={[styles.empty, className].filter(Boolean).join(' ')} aria-hidden="true" />
    );
  }

  return (
    <img
      {...props}
      className={className}
      src={path}
      alt={alt}
      onError={() => setFailedPath(path)}
    />
  );
}
