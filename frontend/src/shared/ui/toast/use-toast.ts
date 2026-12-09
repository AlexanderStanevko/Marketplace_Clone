import { useEffect, useState } from 'react';

import type { ToastNotice } from './Toast.types';

const toastDurationMs = 2500;

export function useToast() {
  const [notice, setNotice] = useState<ToastNotice>();
  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = window.setTimeout(() => setNotice(undefined), toastDurationMs);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return { notice, announce: setNotice };
}
