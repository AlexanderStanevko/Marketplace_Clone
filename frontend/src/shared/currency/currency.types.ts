export type ExchangeRates = {
  baseCurrency: 'EUR';
  publicationDate: string | null;
  rates: Record<string, number>;
};

export type CurrencyPreference = {
  currency: string;
  rates: ExchangeRates | undefined;
  setCurrency: (value: string) => void;
};

export type DisplayMoney = { amountMinor: number; currency: string };
