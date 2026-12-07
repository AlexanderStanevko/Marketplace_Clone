import { percentScale } from '@/entities/product';
import type { Money } from '@/entities/product';

export function offerDiscount(price: Money, reference: Money | null) {
  if (
    !reference ||
    reference.currency !== price.currency ||
    reference.amountMinor <= price.amountMinor
  ) {
    return null;
  }
  const savings = reference.amountMinor - price.amountMinor;
  return Math.floor((savings * percentScale) / reference.amountMinor);
}
