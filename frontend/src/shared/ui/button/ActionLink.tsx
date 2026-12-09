import { Link } from 'react-router';

import type { ActionLinkProps } from './Button.types';

import styles from './Button.module.css';

export function ActionLink({ className, variant = 'primary', ...props }: ActionLinkProps) {
  return (
    <Link
      {...props}
      className={[styles.button, styles[variant], className].filter(Boolean).join(' ')}
    />
  );
}
