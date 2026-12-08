import { ApiError, clientErrorCodes } from '@/shared/api';

import { cartStorage } from './cart-policy';
import type { CartItem, GuestSnapshot, PendingCart } from './cart.types';
import { decodeGuest, decodePending, encodeStorage } from './storage-codec';

const initial: GuestSnapshot = {
  items: [],
  pending: null,
  unreadable: false,
  invalidPending: false,
};
let snapshot = initial;
const listeners = new Set<() => void>();
let lastGuest: string | null | undefined;
let lastPending: string | null | undefined;

export function emptyCartStorage() {
  return initial;
}

export function readCartStorage() {
  try {
    const guest = localStorage.getItem(cartStorage.guest);
    const pending = localStorage.getItem(cartStorage.pending);
    if (guest !== lastGuest || pending !== lastPending || snapshot.unreadable) {
      lastGuest = guest;
      lastPending = pending;
      const intent = decodePending(pending);
      snapshot = {
        items: decodeGuest(guest),
        pending: intent,
        unreadable: false,
        invalidPending: pending !== null && intent === null,
      };
    }
  } catch {
    // Keep the last known state, and require durable storage before starting an account retry.
    if (!snapshot.unreadable) {
      snapshot = { ...snapshot, unreadable: true };
    }
  }
  return snapshot;
}

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

function storageChanged(event: StorageEvent) {
  if (event.key === null || event.key === cartStorage.guest || event.key === cartStorage.pending) {
    readCartStorage();
    notify();
  }
}

export function subscribeCart(listener: () => void) {
  if (listeners.size === 0) {
    window.addEventListener('storage', storageChanged);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener('storage', storageChanged);
    }
  };
}

export function writeGuest(items: CartItem[], durable = false) {
  try {
    localStorage.setItem(cartStorage.guest, encodeStorage({ items }));
    readCartStorage();
  } catch {
    if (durable) {
      throw new ApiError(clientErrorCodes.cartStorage);
    }
    snapshot = { ...snapshot, items, unreadable: true };
  }
  notify();
}

export function writePending(pending: PendingCart | null) {
  try {
    if (pending) {
      localStorage.setItem(cartStorage.pending, encodeStorage(pending));
    } else {
      localStorage.removeItem(cartStorage.pending);
    }
  } catch {
    throw new ApiError(clientErrorCodes.cartStorage);
  }
  readCartStorage();
  notify();
}

export function exclusiveCart<T>(work: () => Promise<T>, wait?: AbortSignal) {
  if (!navigator.locks) {
    return Promise.reject(new ApiError(clientErrorCodes.cartStorage));
  }
  const options = wait ? { signal: wait } : { ifAvailable: true };
  return navigator.locks
    .request(cartStorage.lock, options, (lock) => {
      if (!lock) {
        throw new ApiError(clientErrorCodes.cartBusy);
      }
      return work();
    })
    .catch((error: unknown) => {
      if (wait?.aborted && error === wait.reason) {
        throw new ApiError(clientErrorCodes.cartBusy);
      }
      throw error;
    });
}
