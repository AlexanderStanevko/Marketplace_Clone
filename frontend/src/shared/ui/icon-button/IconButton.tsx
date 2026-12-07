import { Button } from '../button/Button';
import type { IconButtonProps } from './IconButton.types';

import styles from './IconButton.module.css';

export function IconButton({
  icon,
  label,
  collapseLabelOnNarrowViewport,
  ...props
}: IconButtonProps) {
  return (
    <Button {...props} variant="quiet">
      <span className={styles.content}>
        <span aria-hidden="true" className={styles.icon}>
          {icon}
        </span>
        <span className={collapseLabelOnNarrowViewport ? styles.collapsibleLabel : undefined}>
          {label}
        </span>
      </span>
    </Button>
  );
}
