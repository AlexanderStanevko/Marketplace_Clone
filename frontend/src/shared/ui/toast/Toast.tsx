import type { ToastProps } from './Toast.types';

import styles from './Toast.module.css';

export function Toast({ notice }: ToastProps) {
  return (
    <div className={styles.group}>
      <output aria-atomic="true">
        {notice?.tone === 'success' && <span className={styles.message}>{notice.message}</span>}
      </output>
      <div role="alert" aria-atomic="true">
        {notice?.tone === 'error' && (
          <p className={`${styles.message} ${styles.error}`}>{notice.message}</p>
        )}
      </div>
    </div>
  );
}
