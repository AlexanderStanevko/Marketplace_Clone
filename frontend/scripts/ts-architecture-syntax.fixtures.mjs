import assert from 'node:assert/strict';
import { test } from 'node:test';

import { inspectTypeScript } from './ts-architecture-syntax.mjs';

test('routes literal module references through the FSD import rule', () => {
  const result = inspectTypeScript(
    'features/cart/model/use-cart.ts',
    `
    import { request } from '@/shared/api';
    export { handle } from './handle';
    import alias = require('@/pages/home/internal');
    type Response = import('@/widgets/summary/internal').Response;
    const fetch = import(\`@/entities/offer\`);
    const shared = require('../../shared/api');
  `,
  );

  assert.deepEqual(result.imports, [
    '@/shared/api',
    './handle',
    '@/pages/home/internal',
    '@/widgets/summary/internal',
    '@/entities/offer',
    '../../shared/api',
  ]);
});

test('reports literal JSX expressions and local types while allowing localized and dynamic values', () => {
  const source = `
    interface Props {}
    export const view = <section title={'English'}>
      <p>{ready ? 'Ready' : 'Waiting'}</p>
      <img alt={details.alt} />
      <span>{t('marketplaceTitle')}</span>
      <button type={'button'}>{label}</button>
    </section>;
  `;
  const { violations } = inspectTypeScript('pages/home/ui/Home.tsx', source);
  assert.deepEqual(violations, [
    'move named types into the owning type or model file',
    'translate static JSX copy through the shared locale',
    'translate static JSX copy through the shared locale',
  ]);
});

test('checks static copy returned by logical expressions', () => {
  const { violations } = inspectTypeScript(
    'pages/home/ui/Home.tsx',
    `
    export const view = <section>
      <p>{ready && 'Ready'}</p>
      <p>{title || 'Fallback'}</p>
      <p>{'Default' ?? title}</p>
      <p>{'feature' && title}</p>
      <p>{value + 1}</p>
    </section>;
  `,
  );
  assert.deepEqual(
    violations,
    Array(3).fill('translate static JSX copy through the shared locale'),
  );
});
