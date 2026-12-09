import type { TranslationResources } from '../resources.types';

export const homepage = {
  title: 'Skaitmeninių žaidimų prekyvietė',
  banners: 'Rekomenduojama',
  demoBanners: {
    neonHarbor: 'Atraskite „Neon Harbor“',
    archived: 'Ankstesnė peržiūra',
    upcoming: 'Netrukus pasirodys',
  },
  bestSellers: 'Populiariausios prekės',
  deals: 'Nuolaidos',
  newArrivals: 'Naujienos',
  browse: 'Naršyti katalogą',
  empty: 'Šiuo metu pristatomų kolekcijų nėra.',
  emptyBestSellers: 'Nėra naujausių populiariausių prekių',
  emptyBestSellersDescription: 'Čia bus rodomos populiarios prekės.',
  emptyDeals: 'Šiuo metu nuolaidų nėra',
  emptyDealsDescription: 'Užsukite vėliau ir peržiūrėkite naujus pasiūlymus.',
  emptyNewArrivals: 'Naujienų dar nėra',
  emptyNewArrivalsDescription: 'Čia bus rodomos naujos prekės.',
  unavailable: 'Ši kolekcija laikinai nepasiekiama.',
} satisfies TranslationResources['homepage'];
