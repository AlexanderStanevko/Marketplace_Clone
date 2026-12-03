import type { clientErrorCodes, publicErrorCodes } from './error-codes';

export type PublicErrorCode = (typeof publicErrorCodes)[keyof typeof publicErrorCodes];
export type ApiErrorCode =
  | PublicErrorCode
  | (typeof clientErrorCodes)[keyof typeof clientErrorCodes];
