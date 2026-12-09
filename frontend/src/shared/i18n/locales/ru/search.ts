import type { TranslationResources } from '../resources.types';

export const search = {
  landmark: 'Поиск по площадке',
  label: 'Поиск',
  placeholder: 'Игры, подарочные карты и другое',
  clear: 'Очистить поиск',
  invalid: 'Введите корректный запрос длиной не более {{count}} символов.',
  loading: 'Ищем товары…',
  empty: 'Подходящих подсказок нет.',
  count_one: '{{count}} подсказка',
  count_few: '{{count}} подсказки',
  count_many: '{{count}} подсказок',
  count_other: '{{count}} подсказки',
  list: 'Предлагаемые товары',
  retry: 'Повторить попытку',
  viewAll: 'Показать все результаты',
} satisfies TranslationResources['search'];
