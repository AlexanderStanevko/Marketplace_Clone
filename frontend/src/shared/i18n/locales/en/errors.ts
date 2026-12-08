export const errors = {
  internal: 'The backend encountered an error.',
  notFound: 'The backend endpoint could not be found.',
  invalidQuery: 'The catalog request contains invalid options.',
  serviceUnavailable: 'Marketplace data is temporarily unavailable.',
  validation: 'Check the information you entered and try again.',
  invalidCredentials: 'The email or password is incorrect.',
  authenticationRequired: 'Sign in to continue.',
  csrfValidationFailed: 'The request could not be verified. Reload the page and try again.',
  registrationFailed: 'We could not create the account with those details.',
  rateLimited: 'Too many attempts. Try again later.',
  network: 'The backend could not be reached. Check the connection and try again.',
  unexpected: 'The request could not be completed. Try again.',
} as const;
