import type { PurchaseCapacity, PurchaseCartStatus } from './cart.types';

export type QuickAddProps = {
  offerId: string;
  name: string;
  capacity: PurchaseCapacity;
  cartStatus: PurchaseCartStatus;
};
