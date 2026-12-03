import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from '@/app';
import { i18n } from '@/shared/i18n';

const root = document.getElementById('root');

if (!root) {
  throw new Error('Missing application root element');
}

document.title = i18n.t('marketplaceTitle', { ns: 'common' });
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
