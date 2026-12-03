export const errors = {
  internal: 'The backend encountered an error.',
  methodNotAllowed: 'The backend does not support this request method.',
  notFound: 'The backend endpoint could not be found.',
  network: 'The backend could not be reached. Check the connection and try again.',
  unexpected: 'The health check could not be completed. Try again.',
} as const;
