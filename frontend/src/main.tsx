import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@/shared/styles/index.css';
import { App } from '@/app';

const root = document.getElementById('root');

if (!root) {
  throw new Error('Missing application root element');
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
