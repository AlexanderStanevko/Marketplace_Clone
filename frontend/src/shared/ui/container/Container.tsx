import type { ContainerProps } from './Container.types';

import styles from './Container.module.css';

export function Container({ className, ...props }: ContainerProps) {
  return (
    <div {...props} className={className ? `${styles.container} ${className}` : styles.container} />
  );
}
