import type { CartLine } from '@/features/cart';

import type { paymentOptions } from './checkout-policy';

export type PaymentSimulation = (typeof paymentOptions)[number];

export interface CheckoutLine {
  offerId: string;
  quantity: number;
  unitPriceMinor: number;
  productName: string;
  seller: string;
}

export interface CheckoutQuote {
  quoteToken: string;
  expiresAt: string;
  cartVersion: number;
  totalMinor: number;
  currency: 'EUR';
  items: CheckoutLine[];
}

export interface CheckoutAttempt {
  key: string;
  quoteToken: string;
  paymentSimulation: PaymentSimulation;
}

export interface QuoteSummaryProps {
  quote: CheckoutQuote | undefined;
  cartItems: CartLine[] | undefined;
  loading: boolean;
}

export interface PaymentOptionsProps {
  disabled: boolean;
  payment: PaymentSimulation;
  onChange: (payment: PaymentSimulation) => void;
}
