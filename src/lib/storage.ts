export const CART_KEY = 'jw_store_cart_v1';
export const WISHLIST_KEY = 'jw_store_wishlist_v1';
export const ADDRESSES_KEY = 'jw_store_addresses_v1';
export const LAST_UID_KEY = 'jw_last_uid_v1';
export const ANNOUNCEMENT_KEY = 'jw_store_announcement_v1';
export const THEME_KEY = 'color-scheme';

export function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveStorage(key: string, val: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore storage failures
  }
}

export function removeStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage failures
  }
}
