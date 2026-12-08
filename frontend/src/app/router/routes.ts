import { catalogPath, productRoute } from '@/entities/product';
import { signInPath, signUpPath } from '@/entities/session';

export const routes = {
  home: '/',
  catalog: catalogPath,
  product: productRoute,
  signIn: signInPath,
  signUp: signUpPath,
  notFound: '*',
} as const;
