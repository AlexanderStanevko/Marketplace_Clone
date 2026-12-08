export const cartPath = '/cart';
export const cartLimits = { perOffer: 10, offers: 50, units: 100 } as const;
export const cartStorage = {
  guest: 'marketplace-guest-cart',
  pending: 'marketplace-cart-operation',
  lock: 'marketplace-cart-write',
  channel: 'marketplace-cart',
  version: 1,
  maxBytes: 8192,
  // Keep the browser deadline slightly inside the server's 24-hour replay window.
  retryWindowMs: 23 * 60 * 60_000 + 59 * 60_000,
} as const;
export const cartQueryPolicy = { staleTime: 10_000, retry: false } as const;
export const quickAddConfirmationMs = 1800;
export const cartIssues = [
  'AVAILABLE',
  'OFFER_NOT_FOUND',
  'PRODUCT_UNAVAILABLE',
  'SELLER_UNAVAILABLE',
  'OFFER_UNAVAILABLE',
  'OUT_OF_STOCK',
  'INSUFFICIENT_STOCK',
  'OFFER_LIMIT',
  'DISTINCT_LIMIT',
  'TOTAL_LIMIT',
] as const;
export const availableIssue = cartIssues[0];
