import type { ApiErrorCode } from '@/shared/api';
import { ApiError, clientErrorCodes, publicErrorCodes } from '@/shared/api';

import type { errors } from './locales/en/errors';

const errorKeys = {
  [publicErrorCodes.internal]: 'internal',
  [publicErrorCodes.notFound]: 'notFound',
  [publicErrorCodes.invalidQuery]: 'invalidQuery',
  [publicErrorCodes.serviceUnavailable]: 'serviceUnavailable',
  [publicErrorCodes.validation]: 'validation',
  [publicErrorCodes.invalidCredentials]: 'invalidCredentials',
  [publicErrorCodes.authenticationRequired]: 'authenticationRequired',
  [publicErrorCodes.csrfValidationFailed]: 'csrfValidationFailed',
  [publicErrorCodes.registrationFailed]: 'registrationFailed',
  [publicErrorCodes.rateLimited]: 'rateLimited',
  [publicErrorCodes.idempotencyConflict]: 'idempotencyConflict',
  [publicErrorCodes.idempotencyExpired]: 'idempotencyExpired',
  [publicErrorCodes.cartLimitExceeded]: 'cartLimitExceeded',
  [publicErrorCodes.cartOfferUnavailable]: 'cartOfferUnavailable',
  [publicErrorCodes.cartEmpty]: 'cartEmpty',
  [publicErrorCodes.cartChanged]: 'cartChanged',
  [publicErrorCodes.priceChanged]: 'priceChanged',
  [publicErrorCodes.insufficientStock]: 'insufficientStock',
  [publicErrorCodes.offerUnavailable]: 'offerUnavailable',
  [publicErrorCodes.checkoutQuoteExpired]: 'checkoutQuoteExpired',
  [publicErrorCodes.invalidCheckoutQuote]: 'invalidCheckoutQuote',
  [publicErrorCodes.paymentDeclined]: 'paymentDeclined',
  [clientErrorCodes.network]: 'network',
  [clientErrorCodes.unexpected]: 'unexpected',
  [clientErrorCodes.cartStorage]: 'cartStorage',
  [clientErrorCodes.cartBusy]: 'cartBusy',
} satisfies Record<ApiErrorCode, keyof typeof errors>;

export function getApiErrorKey(error: unknown) {
  return error instanceof ApiError ? errorKeys[error.code] : errorKeys[clientErrorCodes.unexpected];
}
