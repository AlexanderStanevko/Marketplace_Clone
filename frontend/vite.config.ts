import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

import { apiProxyPrefix, getProxyTarget } from './src/shared/config/index.ts';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  server: {
    host: '127.0.0.1',
    proxy: {
      [apiProxyPrefix]: {
        target: getProxyTarget(loadEnv(mode, process.cwd(), 'API_').API_PROXY_TARGET),
      },
    },
    open: true,
  },
}));
