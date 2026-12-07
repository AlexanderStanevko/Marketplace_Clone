import { minorUnitsPerEuro } from './product.constants';

export function formatMoney(
  { amountMinor, currency }: { amountMinor: number; currency: string },
  language: string,
) {
  return new Intl.NumberFormat(language, { style: 'currency', currency }).format(
    amountMinor / minorUnitsPerEuro,
  );
}
