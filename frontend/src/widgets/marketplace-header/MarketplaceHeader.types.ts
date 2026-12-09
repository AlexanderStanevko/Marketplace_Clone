import type { RefObject } from 'react';

export type MarketplaceHeaderProps = {
  homeTo: string;
  catalogTo: string;
  cartQuantity: number;
  cartRef: RefObject<HTMLAnchorElement | null>;
};

export type CartControlProps = {
  quantity: number;
  linkRef: RefObject<HTMLAnchorElement | null>;
  floating?: boolean;
};

export type FloatingCartProps = {
  quantity: number;
  primaryRef: RefObject<HTMLAnchorElement | null>;
  mainRef: RefObject<HTMLElement | null>;
};
