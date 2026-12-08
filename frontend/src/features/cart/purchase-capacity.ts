import { cartLimits } from './cart-policy';
import type { CartItem, PurchaseCapacity } from './cart.types';

export function cartRowLimit(quantity: number, total: number) {
  return Math.min(cartLimits.perOffer, quantity + Math.max(0, cartLimits.units - total));
}

export function purchaseCapacity(
  items: CartItem[] | undefined,
  offerId: string | undefined,
  stock: number | undefined,
): PurchaseCapacity {
  if (!items || offerId === undefined || stock === undefined) {
    return { quantity: undefined, remaining: undefined, reason: undefined };
  }
  const quantity = items.find((item) => item.offerId === offerId)?.quantity ?? 0;
  const total = items.reduce((sum, item) => sum + item.quantity, 0);
  const checks = [
    { room: stock - quantity, reason: stock === 0 ? 'soldOut' : 'stockInCart' },
    { room: cartLimits.perOffer - quantity, reason: 'offerCap' },
    {
      room: quantity === 0 && items.length >= cartLimits.offers ? 0 : cartLimits.perOffer,
      reason: 'lineCap',
    },
    { room: cartLimits.units - total, reason: 'unitCap' },
  ] as const;
  return {
    quantity,
    remaining: Math.max(0, Math.min(...checks.map(({ room }) => room))),
    reason: checks.find(({ room }) => room <= 0)?.reason,
  };
}
