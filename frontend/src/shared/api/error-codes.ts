export const publicErrorCodes = {
  internal: 'INTERNAL_ERROR',
  methodNotAllowed: 'METHOD_NOT_ALLOWED',
  notFound: 'NOT_FOUND',
} as const;

export const clientErrorCodes = {
  network: 'NETWORK_ERROR',
  unexpected: 'UNEXPECTED_RESPONSE',
} as const;
