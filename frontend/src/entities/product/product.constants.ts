export { maxMoneyMinor, settlementCurrency } from '@/shared/api';
export const productTypes = ['GAME', 'DLC', 'GIFT_CARD', 'SUBSCRIPTION', 'SOFTWARE'] as const;
export const percentScale = 100;
export const euroFractionDigits = 2;
export const minorUnitsPerEuro = 10 ** euroFractionDigits;
