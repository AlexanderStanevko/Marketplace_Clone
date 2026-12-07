import type { ComponentProps } from 'react';

export type ArtworkProps = Omit<ComponentProps<'img'>, 'src' | 'alt' | 'onError'> & {
  path: string;
  alt: string;
};
