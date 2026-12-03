const defaultProxyTarget = 'http://127.0.0.1:8080';

export const apiProxyPrefix = '/api';
export const apiBaseURL = `${apiProxyPrefix}/v1`;
export const requestTimeoutMs = 5_000;

export function getProxyTarget(value: string | undefined) {
  const target = URL.parse(value ?? defaultProxyTarget);
  if (
    !target ||
    (target.protocol !== 'http:' && target.protocol !== 'https:') ||
    target.username ||
    target.password ||
    target.pathname !== '/' ||
    target.search ||
    target.hash
  ) {
    throw new Error('API_PROXY_TARGET must be an HTTP(S) origin');
  }
  return target.origin;
}
