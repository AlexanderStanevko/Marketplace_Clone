import type { TranslationResources } from '../resources.types';

export const homepage = {
  title: 'Площадка цифровых игр',
  banners: 'Избранное',
  demoBanners: {
    neonHarbor: 'Откройте для себя Neon Harbor',
    archived: 'Архивный анонс',
    upcoming: 'Скоро в каталоге',
  },
  bestSellers: 'Хиты продаж',
  deals: 'Скидки',
  newArrivals: 'Новинки',
  browse: 'Открыть каталог',
  empty: 'Сейчас здесь нет подборок.',
  emptyBestSellers: 'Пока нет хитов продаж',
  emptyBestSellersDescription: 'Здесь появятся популярные товары.',
  emptyDeals: 'Активных скидок нет',
  emptyDealsDescription: 'Загляните позже, чтобы увидеть новые предложения.',
  emptyNewArrivals: 'Новинок пока нет',
  emptyNewArrivalsDescription: 'Здесь появятся новые товары.',
  unavailable: 'Подборка временно недоступна.',
} satisfies TranslationResources['homepage'];
