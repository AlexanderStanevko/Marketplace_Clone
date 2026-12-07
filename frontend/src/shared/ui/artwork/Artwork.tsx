import { useState } from 'react';

import { isArtworkPath } from './artwork-path';
import type { ArtworkProps } from './Artwork.types';

const fallbackPath = '/images/demo-placeholder.png';

export function Artwork({ path, alt, ...props }: ArtworkProps) {
  const [failedPath, setFailedPath] = useState<string>();
  const source = isArtworkPath(path) && failedPath !== path ? path : fallbackPath;

  return (
    <img
      {...props}
      src={source}
      alt={alt}
      onError={() => {
        if (source !== fallbackPath) {
          setFailedPath(path);
        }
      }}
    />
  );
}
