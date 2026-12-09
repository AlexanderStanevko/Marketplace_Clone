import { useId } from 'react';

import type { EmptyStateProps } from './EmptyState.types';

import styles from './EmptyState.module.css';

export function EmptyState({
  title,
  description,
  icon,
  headingLevel = 2,
  compact = false,
  children,
}: EmptyStateProps) {
  const titleId = useId();
  const Panel = compact ? 'div' : 'section';
  const Heading = headingLevel === 1 ? 'h1' : 'h2';

  return (
    <Panel
      className={compact ? `${styles.state} ${styles.compact}` : styles.state}
      aria-labelledby={compact ? undefined : titleId}
    >
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      {compact ? <p className={styles.title}>{title}</p> : <Heading id={titleId}>{title}</Heading>}
      {description && <p className={styles.description}>{description}</p>}
      {children}
    </Panel>
  );
}
