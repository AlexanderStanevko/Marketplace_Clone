import type { cartIssues } from './cart-policy';

export interface CartItem {
  offerId: string;
  quantity: number;
}

export type PurchaseCapacity = {
  quantity: number | undefined;
  remaining: number | undefined;
  reason: 'soldOut' | 'stockInCart' | 'offerCap' | 'lineCap' | 'unitCap' | undefined;
};

export type PurchaseCartStatus = 'pending' | 'cartStatusUnavailable' | 'checkingCart' | 'ready';

export interface CartProduct {
  slug: string;
  name: string;
  platform: string;
  region: string;
  imageUrl: string;
}

export type CartIssue = (typeof cartIssues)[number];

export interface CartLine extends CartItem {
  product: CartProduct | null;
  seller: string | null;
  unitPriceMinor: number | null;
  initialPriceMinor: number | null;
  lineTotalMinor: number | null;
  priceChanged: boolean;
  availableQuantity: number;
  availability: CartIssue;
}

export interface CartState {
  items: CartLine[];
  ownerId: string | null;
  version: number;
  currency: 'EUR';
  quantity: number;
  subtotalMinor: number;
}

export interface MergeLine {
  offerId: string;
  accepted: number;
  rejected: number;
  reason: CartIssue | null;
}

export interface CartView {
  cart: CartState;
  merge: MergeLine[];
}

export interface PendingCart {
  owner: string;
  key: string;
  operation: 'add' | 'merge';
  items: CartItem[];
  created: number;
  review?: true;
}

export interface GuestSnapshot {
  items: CartItem[];
  pending: PendingCart | null;
  unreadable: boolean;
  invalidPending: boolean;
}

export type CartChange =
  | { kind: 'add'; offerId: string }
  | { kind: 'set'; offerId: string; quantity: number }
  | { kind: 'remove'; offerId: string }
  | { kind: 'clear' }
  | { kind: 'retry' | 'merge' | 'review' };
