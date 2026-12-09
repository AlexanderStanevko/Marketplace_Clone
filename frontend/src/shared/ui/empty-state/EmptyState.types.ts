import type { ReactNode } from 'react';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon: ReactNode;
  headingLevel?: 1 | 2;
  compact?: boolean;
  children?: ReactNode;
}
