export function readPreference(key: string) {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function writePreference(key: string, value: string) {
  try {
    globalThis.localStorage?.setItem(key, value);
  } catch {
    // The preference remains active in memory when storage is unavailable.
  }
}
