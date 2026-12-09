import type { TranslationResources } from '../resources.types';

export const common = {
  requests: {
    loading: 'Загружаем данные…',
    retry: 'Повторить попытку',
  },
  notFound: {
    title: 'Страница не найдена',
    documentTitle: 'Страница не найдена | {{brand}}',
    description: 'На площадке нет страницы по этому адресу.',
    back: 'Вернуться на площадку',
  },
  preferences: {
    title: 'Язык и валюта',
    language: 'Язык',
    currency: 'Валюта отображения',
    searchCurrency: 'Найти валюту',
    noCurrencies: 'Валюты не найдены',
    apply: 'Применить настройки',
    notice: 'Примерные суммы по курсу ЕЦБ за {{date}}. Оплата в евро.',
    original: '{{original}} ({{estimate}})',
    approximate: '≈ {{amount}}',
  },
} satisfies TranslationResources['common'];
