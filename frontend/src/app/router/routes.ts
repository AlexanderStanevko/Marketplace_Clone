import { catalogPath, productRoute } from '@/entities/product';
import { signInPath, signUpPath } from '@/entities/session';
import { cartPath } from '@/features/cart';

export const routes = {
  home: '/',
  catalog: catalogPath,
  product: productRoute,
  signIn: signInPath,
  signUp: signUpPath,
  cart: cartPath,
  checkout: checkoutPath,
  success: successRoute,
  orders: ordersPath,
  order: orderRoute,
  notFound: '*',
} as const;
import { checkoutPath, orderRoute, ordersPath, successRoute } from '@/entities/order';
