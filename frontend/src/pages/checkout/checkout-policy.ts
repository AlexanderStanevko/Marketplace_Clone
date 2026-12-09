import { accountQueryNamespace, publicErrorCodes } from '@/shared/api';

export const defaultPaymentSimulation = 'SUCCESS';
export const paymentOptions = [defaultPaymentSimulation, 'DECLINE'] as const;
export const checkoutAttemptKey = (owner: string) =>
  [accountQueryNamespace, owner, 'checkout-attempt'] as const;
export const checkoutMutationPolicy = {
  networkMode: 'always',
  gcTime: 0,
  retry: false,
} as const;
export const checkoutQuotePolicy = {
  staleTime: Infinity,
  gcTime: 0,
  retry: false,
  retryOnMount: false,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  networkMode: 'always',
} as const;
export const quoteRenewalErrors: ReadonlySet<unknown> = new Set([
  publicErrorCodes.cartEmpty,
  publicErrorCodes.cartChanged,
  publicErrorCodes.priceChanged,
  publicErrorCodes.insufficientStock,
  publicErrorCodes.offerUnavailable,
  publicErrorCodes.checkoutQuoteExpired,
  publicErrorCodes.invalidCheckoutQuote,
]);
