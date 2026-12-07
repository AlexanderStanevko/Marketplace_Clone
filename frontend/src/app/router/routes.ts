import { catalogPath, productRoute } from '@/entities/product';

export const routes = {
  home: '/',
  catalog: catalogPath,
  product: productRoute,
  notFound: '*',
} as const;
