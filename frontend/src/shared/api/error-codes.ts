export const publicErrorCodes = {
  internal: 'INTERNAL_ERROR',
  notFound: 'NOT_FOUND',
  invalidQuery: 'INVALID_QUERY',
  serviceUnavailable: 'SERVICE_UNAVAILABLE',
  validation: 'VALIDATION_ERROR',
  invalidCredentials: 'INVALID_CREDENTIALS',
  authenticationRequired: 'AUTHENTICATION_REQUIRED',
  csrfValidationFailed: 'CSRF_VALIDATION_FAILED',
  registrationFailed: 'REGISTRATION_FAILED',
  rateLimited: 'RATE_LIMIT_EXCEEDED',
  idempotencyConflict: 'IDEMPOTENCY_CONFLICT',
  idempotencyExpired: 'IDEMPOTENCY_EXPIRED',
  cartLimitExceeded: 'CART_LIMIT_EXCEEDED',
  cartOfferUnavailable: 'CART_OFFER_UNAVAILABLE',
} as const;

export const clientErrorCodes = {
  network: 'NETWORK_ERROR',
  unexpected: 'UNEXPECTED_RESPONSE',
  cartStorage: 'CART_STORAGE_UNAVAILABLE',
  cartBusy: 'CART_BUSY',
} as const;
