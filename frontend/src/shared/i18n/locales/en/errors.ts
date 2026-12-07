export const errors = {
  internal: 'The backend encountered an error.',
  notFound: 'The backend endpoint could not be found.',
  invalidQuery: 'The catalog request contains invalid options.',
  serviceUnavailable: 'Marketplace data is temporarily unavailable.',
  network: 'The backend could not be reached. Check the connection and try again.',
  unexpected: 'The request could not be completed. Try again.',
} as const;
