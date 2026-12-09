import { useEffect, useRef } from 'react';

export function useDisclosure() {
  const ref = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) {
      return;
    }
    function dismissOutside(event: Event) {
      if (root?.open && !event.composedPath().includes(root)) {
        root.open = false;
      }
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (!root?.open || event.key !== 'Escape' || event.defaultPrevented) {
        return;
      }
      event.preventDefault();
      root.open = false;
      summary.current?.focus({ preventScroll: true });
    }
    document.addEventListener('pointerdown', dismissOutside, true);
    document.addEventListener('focusin', dismissOutside);
    document.addEventListener('keydown', dismissOnEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside, true);
      document.removeEventListener('focusin', dismissOutside);
      document.removeEventListener('keydown', dismissOnEscape);
    };
  }, []);

  return { ref, summary };
}
