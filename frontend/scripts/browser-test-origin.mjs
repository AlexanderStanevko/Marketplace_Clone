import assert from 'node:assert/strict';

const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

export function requireLoopbackOrigin(origin) {
  const target = new URL(origin);
  assert.ok(
    (target.protocol === 'http:' || target.protocol === 'https:') &&
      loopbackHosts.has(target.hostname) &&
      target.origin === origin,
    'Use a loopback HTTP or HTTPS origin backed by a disposable database',
  );
  return target;
}
