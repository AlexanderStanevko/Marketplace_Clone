import type { ReactNode } from 'react';

import type { ProductSummary } from '@/entities/product';

export type ProductSearchProps = {
  catalogTo: string;
  icon: ReactNode;
};

export type SearchFormProps = ProductSearchProps & { initialQuery: string };

export type SuggestionPanelProps = {
  id: string;
  active: number;
  items: ProductSummary[];
  pending: boolean;
  error: Error | null;
  onSelect: (product: ProductSummary) => void;
  onRetry: () => void;
};
