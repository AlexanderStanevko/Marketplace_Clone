import { useId } from 'react';

import type { EmptyStateProps } from './EmptyState.types';

import styles from './EmptyState.module.css';

export function EmptyState({
  title,
  description,
  icon,
  headingLevel = 2,
  children,
}: EmptyStateProps) {
  const titleId = useId();
  const Heading = headingLevel === 1 ? 'h1' : 'h2';

  return (
    <section className={styles.state} aria-labelledby={titleId}>
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <Heading id={titleId}>{title}</Heading>
      <p>{description}</p>
      {children}
    </section>
  );
}
