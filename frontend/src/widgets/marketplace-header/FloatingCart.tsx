import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { CartControl } from './CartControl';
import type { FloatingCartProps } from './MarketplaceHeader.types';

export function FloatingCart({ quantity, primaryRef, mainRef }: FloatingCartProps) {
  const linkRef = useRef<HTMLAnchorElement>(null);
  const [primaryOffscreen, setPrimaryOffscreen] = useState(false);
  const visible = quantity > 0 && primaryOffscreen;

  useEffect(() => {
    const primary = primaryRef.current;
    if (!primary || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) {
        setPrimaryOffscreen(!entry.isIntersecting);
      }
    });
    observer.observe(primary);
    return () => observer.disconnect();
  }, [primaryRef]);

  useLayoutEffect(() => {
    const link = linkRef.current;
    if (!link) {
      return;
    }
    // Return focus before CSS can hide the link, including with reduced motion.
    if (!visible && document.activeElement === link) {
      const target = primaryOffscreen ? mainRef.current : primaryRef.current;
      target?.focus({ preventScroll: true });
    }
    link.inert = !visible;
    link.tabIndex = visible ? 0 : -1;
    link.dataset.visible = String(visible);
  }, [visible, primaryOffscreen, mainRef, primaryRef]);

  return <CartControl quantity={quantity} linkRef={linkRef} floating />;
}
