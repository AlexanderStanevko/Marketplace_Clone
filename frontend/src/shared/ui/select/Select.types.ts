import type { ReactNode } from 'react';

export type SelectOption<T extends string> = {
  value: T;
  label: string;
  code?: string;
  language?: string;
};

export type SelectProps<T extends string> = {
  label: string;
  value: T;
  options: readonly SelectOption<T>[];
  icon: ReactNode;
  className?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (value: T) => void;
  search?: { label: string; empty: string; locale: string };
};

export type SelectPopupProps<T extends string> = Pick<
  SelectProps<T>,
  'label' | 'value' | 'options' | 'search'
> & {
  id: string;
  onSelect: (value: T) => void;
  onDismiss: () => void;
};
