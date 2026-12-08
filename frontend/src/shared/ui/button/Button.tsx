import type { ButtonProps } from './Button.types';

import styles from './Button.module.css';

export function Button({
  children,
  className,
  disabled,
  loading = false,
  type = 'button',
  variant = 'primary',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || props['aria-busy']}
      className={[styles.button, styles[variant], className].filter(Boolean).join(' ')}
    >
      <span className={styles.label}>{children}</span>
    </button>
  );
}
