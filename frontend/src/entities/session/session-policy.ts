export const identityLimits = {
  email: 254,
  displayName: 100,
  minPassword: 15,
  maxPassword: 128,
} as const;
export const accountQueryNamespace = 'account';
export const csrfHeader = 'X-CSRF-Token';
export const sessionQueryPolicy = {
  staleTime: 30_000,
  gcTime: 10 * 60_000,
  retry: false,
  refetchOnMount: true,
  refetchOnWindowFocus: true,
  refetchOnReconnect: true,
} as const;
export const authMutationPolicy = {
  scope: { id: 'identity-session' },
  networkMode: 'always',
  gcTime: 0,
  retry: false,
} as const;
