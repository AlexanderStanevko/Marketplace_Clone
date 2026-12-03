export const publicErrorCodes = {
  internal: 'INTERNAL_ERROR',
  notFound: 'NOT_FOUND',
} as const;

export const clientErrorCodes = {
  network: 'NETWORK_ERROR',
  unexpected: 'UNEXPECTED_RESPONSE',
} as const;
