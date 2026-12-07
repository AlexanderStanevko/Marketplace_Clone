export const publicErrorCodes = {
  internal: 'INTERNAL_ERROR',
  notFound: 'NOT_FOUND',
  invalidQuery: 'INVALID_QUERY',
  serviceUnavailable: 'SERVICE_UNAVAILABLE',
} as const;

export const clientErrorCodes = {
  network: 'NETWORK_ERROR',
  unexpected: 'UNEXPECTED_RESPONSE',
} as const;
