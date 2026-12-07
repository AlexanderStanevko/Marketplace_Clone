import { useState } from 'react';

import type { ArtworkProps } from './Artwork.types';

const fallbackPath = '/images/demo-placeholder.png';
const rasterPath =
  /^\/images\/(?:[A-Za-z0-9][A-Za-z0-9_-]*\/)*[A-Za-z0-9][A-Za-z0-9_.-]*\.(?:png|jpe?g|webp|avif)$/;

export function Artwork({ path, alt, ...props }: ArtworkProps) {
  const [failedPath, setFailedPath] = useState<string>();
  const source = rasterPath.test(path) && failedPath !== path ? path : fallbackPath;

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
