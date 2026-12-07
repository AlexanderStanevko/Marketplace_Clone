export const homepageSectionTypes = {
  hero: 'HERO_BANNERS',
  bestSellers: 'BEST_SELLERS',
  deals: 'DEALS',
  newArrivals: 'NEW_ARRIVALS',
} as const;

export const homepageSectionStatuses = { ready: 'ready', unavailable: 'unavailable' } as const;

export const homepageTitles = {
  'homepage.bestSellers': 'bestSellers',
  'homepage.deals': 'deals',
  'homepage.newArrivals': 'newArrivals',
} as const;

export const maxHomepageSections = 48;
export const maxHomepageSectionItems = 48;
