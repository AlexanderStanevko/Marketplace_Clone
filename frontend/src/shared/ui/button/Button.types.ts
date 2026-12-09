import type { ComponentProps } from 'react';
import type { LinkProps } from 'react-router';

export type ButtonVariant = 'primary' | 'quiet';

export type ButtonProps = ComponentProps<'button'> & {
  variant?: ButtonVariant;
  loading?: boolean;
};

export type ActionLinkProps = LinkProps & { variant?: ButtonVariant };
