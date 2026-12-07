import type { ComponentProps, ReactNode } from 'react';

export type InputProps = ComponentProps<'input'> & {
  label: string;
  error?: string | undefined;
  leadingIcon?: ReactNode;
  trailingAction?: ReactNode;
};
