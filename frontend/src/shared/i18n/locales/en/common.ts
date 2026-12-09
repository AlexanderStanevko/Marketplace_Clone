export const common = {
  requests: {
    loading: 'Loading marketplace data…',
    retry: 'Try again',
  },
  notFound: {
    title: 'Page not found',
    documentTitle: 'Page not found | {{brand}}',
    description: 'This address doesn’t match a page in the marketplace.',
    back: 'Go to the marketplace',
  },
  preferences: {
    title: 'Language and currency',
    language: 'Language',
    currency: 'Display currency',
    searchCurrency: 'Find a currency',
    noCurrencies: 'No matching currencies',
    apply: 'Apply preferences',
    notice: 'Estimated conversions · ECB rates for {{date}}. Payments are in EUR.',
    original: '{{original}} ({{estimate}})',
    approximate: '≈ {{amount}}',
  },
} as const;
