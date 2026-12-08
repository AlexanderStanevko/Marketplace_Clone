import { catalogPath, productPath } from '@/entities/product';
import { cartPath } from '@/features/cart';

export function safeReturnPath(value: string | null) {
  if (!value || /[\\%\p{Cc}]/u.test(value.split('?')[0] ?? '')) {
    return '/';
  }
  const [pathname] = value.split('?');
  if (pathname === '/' || pathname === catalogPath || pathname === cartPath) {
    return value;
  }
  const prefix = catalogPath + '/';
  if (pathname?.startsWith(prefix) && productPath(pathname.slice(prefix.length)) === pathname) {
    return value;
  }
  return '/';
}
