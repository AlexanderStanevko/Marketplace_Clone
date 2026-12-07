import type { ReactNode } from 'react';

import type { ButtonProps } from '../button/Button.types';

export type IconButtonProps = Omit<ButtonProps, 'children' | 'variant' | 'aria-label'> & {
  icon: ReactNode;
  label: string;
  collapseLabelOnNarrowViewport?: boolean;
};
