import { useId } from 'react';

import type { InputProps } from './Input.types';

import styles from './Input.module.css';

export function Input({
  'aria-describedby': description,
  'aria-invalid': invalid,
  className,
  error,
  hideLabel = false,
  id,
  label,
  leadingIcon,
  trailingAction,
  ...props
}: InputProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [description, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={styles.field}>
      <label className={hideLabel ? styles.hiddenLabel : styles.label} htmlFor={fieldId}>
        {label}
      </label>
      <div className={styles.control}>
        {leadingIcon && (
          <span className={styles.icon} aria-hidden="true">
            {leadingIcon}
          </span>
        )}
        <input
          {...props}
          id={fieldId}
          className={[styles.input, className].filter(Boolean).join(' ')}
          aria-describedby={describedBy}
          aria-invalid={error ? true : invalid}
        />
        {trailingAction && <div className={styles.trailingAction}>{trailingAction}</div>}
      </div>
      {error && (
        <p className={styles.error} id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
