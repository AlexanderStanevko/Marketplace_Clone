import type { CartLine } from '@/features/cart';

export interface CartRowProps {
  line: CartLine;
  limit: number;
  disabled: boolean;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
}
