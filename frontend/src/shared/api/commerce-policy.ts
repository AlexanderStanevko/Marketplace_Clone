export const accountQueryNamespace = 'account';
export const idempotencyHeader = 'Idempotency-Key';
export const settlementCurrency = 'EUR';
export const euroFractionDigits = 2;
export const minorUnitsPerEuro = 10 ** euroFractionDigits;
export const maxMoneyMinor = 1_000_000_000;
export const cartLimits = { perOffer: 10, offers: 50, units: 100 } as const;
