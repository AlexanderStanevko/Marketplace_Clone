import type { ComponentProps } from 'react';

export type ButtonVariant = 'primary' | 'quiet';

export type ButtonProps = ComponentProps<'button'> & {
  variant?: ButtonVariant;
  loading?: boolean;
};
