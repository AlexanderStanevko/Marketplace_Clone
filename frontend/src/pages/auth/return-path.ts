import { checkoutPath, orderPath, ordersPath, purchaseSuccessPath } from '@/entities/order';
import { catalogPath, productPath } from '@/entities/product';
import { cartPath } from '@/features/cart';
import { isUuid } from '@/shared/api';

export function safeReturnPath(value: string | null) {
  if (!value || /[\\%\p{Cc}]/u.test(value.split('?')[0] ?? '')) {
    return '/';
  }
  const [pathname] = value.split('?');
  if (['/', catalogPath, cartPath, checkoutPath, ordersPath].some((path) => path === pathname)) {
    return value;
  }
  const id = pathname?.split('/').at(-1);
  if (isUuid(id) && (pathname === orderPath(id) || pathname === purchaseSuccessPath(id))) {
    return value;
  }
  const prefix = catalogPath + '/';
  if (pathname?.startsWith(prefix) && productPath(pathname.slice(prefix.length)) === pathname) {
    return value;
  }
  return '/';
}
