import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { DEFAULT_ANNOUNCEMENT, DEFAULT_HERO, STARTER_PRODUCTS } from '../data/starterProducts';
import {
  ensureUserDoc,
  getAdminAccessStatus,
  isConfigured,
  sanitizeSavedAddresses,
  saveUserAddresses,
  saveUserCart,
  saveUserPhotoURL,
  saveUserWishlist,
  subscribeAnnouncementContent,
  subscribeAuth,
  subscribeCatalogProducts,
  subscribeHeroContent,
  updateUserDisplayName,
} from '../lib/firebase';
import type {
  AnnouncementContent,
  CartItem,
  ColorSchemePreference,
  HeroContent,
  Product,
  ProductCategory,
  RouteView,
  SavedAddress,
} from '../types';

const CART_KEY = 'jw_store_cart_v1';
const WISHLIST_KEY = 'jw_store_wishlist_v1';
const ADDRESSES_KEY = 'jw_store_addresses_v1';
const ANNOUNCEMENT_KEY = 'jw_store_announcement_v1';
const THEME_KEY = 'color-scheme';

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveStorage(key: string, val: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore storage failures
  }
}

function detectInitialRoute(): RouteView {
  const hash = window.location.hash.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  if (hash.startsWith('#/admin') || path.endsWith('/admin') || path.endsWith('/admin.html')) {
    return 'admin';
  }
  if (
    hash.startsWith('#/profile') ||
    path.endsWith('/profile') ||
    path.endsWith('/profile.html')
  ) {
    return 'profile';
  }
  if (
    hash.startsWith('#/login') ||
    hash.startsWith('#/account') ||
    path.endsWith('/login') ||
    path.endsWith('/login.html')
  ) {
    return 'account';
  }
  return 'store';
}

function readStoredTheme(): ColorSchemePreference {
  try {
    const val = localStorage.getItem(THEME_KEY);
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // ignore
  }
  return 'system';
}

function applyThemeMeta(pref: ColorSchemePreference): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = pref === 'system' ? 'light dark' : pref;
  }
}

interface StoreContextValue {
  route: RouteView;
  navigate: (view: RouteView, sectionId?: string) => void;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  displayName: string;
  photoURL: string;
  savedAddresses: SavedAddress[];
  defaultAddress: SavedAddress | null;
  updateDisplayName: (nextName: string) => Promise<void>;
  updateProfilePhoto: (nextPhotoURL: string) => Promise<void>;
  saveAddress: (address: Omit<SavedAddress, 'id'> & { id?: string }) => Promise<void>;
  deleteAddress: (addressId: string) => Promise<void>;
  setDefaultAddress: (addressId: string) => Promise<void>;
  products: Product[];
  catalogLoaded: boolean;
  hero: HeroContent;
  announcement: AnnouncementContent;
  announcementReady: boolean;
  cart: CartItem[];
  wishlist: string[];
  activeCategory: 'all' | ProductCategory;
  setActiveCategory: (cat: 'all' | ProductCategory) => void;
  jumpToCategory: (cat: 'all' | ProductCategory) => void;
  addToCart: (productId: string, variant?: string) => void;
  updateCartQty: (index: number, delta: number) => void;
  removeCartItem: (index: number) => void;
  clearCartLocalOnly: () => void;
  toggleWishlist: (productId: string) => void;
  quickViewProductId: string | null;
  openQuickView: (id: string) => void;
  closeQuickView: () => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  wishlistOpen: boolean;
  setWishlistOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  checkoutOpen: boolean;
  setCheckoutOpen: (open: boolean) => void;
  toastMessage: string;
  showToast: (msg: string) => void;
  themePref: ColorSchemePreference;
  toggleTheme: () => void;
  setThemePreference: (pref: ColorSchemePreference) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<RouteView>(detectInitialRoute);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isConfigured());
  const [isAdmin, setIsAdmin] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>(() =>
    sanitizeSavedAddresses(loadStorage<SavedAddress[]>(ADDRESSES_KEY, []))
  );

  const [products, setProducts] = useState<Product[]>(STARTER_PRODUCTS);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [hero, setHero] = useState<HeroContent>(DEFAULT_HERO);
  const [announcement, setAnnouncement] = useState<AnnouncementContent>(() =>
    loadStorage<AnnouncementContent>(ANNOUNCEMENT_KEY, DEFAULT_ANNOUNCEMENT)
  );
  const [announcementReady, setAnnouncementReady] = useState<boolean>(() => {
    if (!isConfigured()) return true;
    try {
      return Boolean(localStorage.getItem(ANNOUNCEMENT_KEY));
    } catch {
      return false;
    }
  });

  const [cart, setCart] = useState<CartItem[]>(() => loadStorage<CartItem[]>(CART_KEY, []));
  const [wishlist, setWishlist] = useState<string[]>(() =>
    loadStorage<string[]>(WISHLIST_KEY, [])
  );
  const [activeCategory, setActiveCategory] = useState<'all' | ProductCategory>('all');

  const [quickViewProductId, setQuickViewProductId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [themePref, setThemePref] = useState<ColorSchemePreference>(readStoredTheme);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(''), 2800);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Keep color-scheme meta & cross-tab storage in sync
  useEffect(() => {
    applyThemeMeta(themePref);
  }, [themePref]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY) {
        setThemePref(readStoredTheme());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setThemePreference = useCallback((pref: ColorSchemePreference) => {
    setThemePref(pref);
    try {
      if (pref === 'system') {
        localStorage.removeItem(THEME_KEY);
      } else {
        localStorage.setItem(THEME_KEY, pref);
      }
    } catch {
      // ignore
    }
    applyThemeMeta(pref);
  }, []);

  const toggleTheme = useCallback(() => {
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const currentlyDark = themePref === 'dark' || (themePref === 'system' && systemDark);
    const target: 'light' | 'dark' = currentlyDark ? 'light' : 'dark';
    const systemMatchesTarget = (target === 'dark') === systemDark;
    setThemePreference(systemMatchesTarget ? 'system' : target);
  }, [themePref, setThemePreference]);

  // Hash route sync & dynamic document title
  useEffect(() => {
    const onHashChange = () => {
      const next = detectInitialRoute();
      setRoute(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (route === 'admin') {
      document.title = 'Admin Console | J&W';
    } else if (route === 'profile') {
      document.title = 'Your Profile | J&W';
    } else if (route === 'account') {
      document.title = 'Account & Orders | J&W';
    } else {
      document.title = 'J&W — Minimal Outerwear & Precision Horology';
    }
  }, [route]);

  const navigate = useCallback((view: RouteView, sectionId?: string) => {
    setRoute(view);
    if (view === 'admin') {
      window.location.hash = '#/admin';
      window.scrollTo({ top: 0 });
    } else if (view === 'profile') {
      window.location.hash = '#/profile';
      window.scrollTo({ top: 0 });
    } else if (view === 'account') {
      window.location.hash = '#/login';
      window.scrollTo({ top: 0 });
    } else {
      window.location.hash = sectionId ? `#${sectionId}` : '#/';
      if (sectionId) {
        window.requestAnimationFrame(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }, []);

  const jumpToCategory = useCallback(
    (cat: 'all' | ProductCategory) => {
      setActiveCategory(cat);
      setRoute('store');
      window.location.hash = '#/shop';
      window.requestAnimationFrame(() => {
        document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
      });
    },
    []
  );

  // Subscribe to Firebase Auth & sync user cart/wishlist/profile/addresses/admin role
  useEffect(() => {
    const unsub = subscribeAuth(async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setIsAdmin(false);
        setDisplayName('');
        setPhotoURL('');
        setSavedAddresses(sanitizeSavedAddresses(loadStorage<SavedAddress[]>(ADDRESSES_KEY, [])));
        return;
      }

      const fallbackName = nextUser.displayName || (nextUser.email ? nextUser.email.split('@')[0] : 'Member');
      const fallbackPhoto = nextUser.photoURL || '';
      setDisplayName(fallbackName);
      setPhotoURL(fallbackPhoto);

      if (!isConfigured()) {
        setIsAdmin(false);
        return;
      }

      try {
        const [synced, adminStatus] = await Promise.all([
          ensureUserDoc(
            nextUser,
            loadStorage<CartItem[]>(CART_KEY, []),
            loadStorage<string[]>(WISHLIST_KEY, [])
          ),
          getAdminAccessStatus(nextUser.uid),
        ]);
        setCart(synced.cart);
        saveStorage(CART_KEY, synced.cart);
        setWishlist(synced.wishlist);
        saveStorage(WISHLIST_KEY, synced.wishlist);
        setDisplayName(synced.displayName || fallbackName);
        setPhotoURL(synced.photoURL);
        setSavedAddresses(synced.addresses);
        saveStorage(ADDRESSES_KEY, synced.addresses);
        setIsAdmin(adminStatus.isAdmin);
      } catch (err) {
        console.warn('Firestore user sync warning:', err);
      }
    });
    return unsub;
  }, []);

  // Subscribe to live Firestore catalog & hero
  useEffect(() => {
    if (!isConfigured()) {
      setCatalogLoaded(true);
      return;
    }

    const unsubProducts = subscribeCatalogProducts(
      (items) => {
        setProducts(items.length > 0 ? items : STARTER_PRODUCTS);
        setCatalogLoaded(true);
      },
      () => {
        setCatalogLoaded(true);
      }
    );

    const unsubHero = subscribeHeroContent((remoteHero) => {
      setHero(remoteHero ? { ...DEFAULT_HERO, ...remoteHero } : DEFAULT_HERO);
    });

    const fallbackTimer = window.setTimeout(() => {
      setAnnouncementReady(true);
    }, 1500);

    const unsubAnnouncement = subscribeAnnouncementContent(
      (remoteAnn) => {
        window.clearTimeout(fallbackTimer);
        const next = remoteAnn ? { ...DEFAULT_ANNOUNCEMENT, ...remoteAnn } : DEFAULT_ANNOUNCEMENT;
        setAnnouncement(next);
        saveStorage(ANNOUNCEMENT_KEY, next);
        setAnnouncementReady(true);
      },
      () => {
        window.clearTimeout(fallbackTimer);
        setAnnouncementReady(true);
      }
    );

    return () => {
      window.clearTimeout(fallbackTimer);
      unsubProducts();
      unsubHero();
      unsubAnnouncement();
    };
  }, []);

  const persistCart = useCallback(
    (nextCart: CartItem[]) => {
      setCart(nextCart);
      saveStorage(CART_KEY, nextCart);
      if (user && isConfigured()) {
        saveUserCart(user.uid, nextCart).catch((err) =>
          console.warn('Failed to sync bag:', err)
        );
      }
    },
    [user]
  );

  const persistWishlist = useCallback(
    (nextWishlist: string[]) => {
      setWishlist(nextWishlist);
      saveStorage(WISHLIST_KEY, nextWishlist);
      if (user && isConfigured()) {
        saveUserWishlist(user.uid, nextWishlist).catch((err) =>
          console.warn('Failed to sync wishlist:', err)
        );
      }
    },
    [user]
  );

  const addToCart = useCallback(
    (productId: string, variant?: string) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      if (product.stockStatus === 'out_of_stock' || product.stockCount <= 0) {
        showToast(`"${product.name}" is currently out of stock.`);
        return;
      }

      const chosen = variant || product.variants[0] || 'Standard';
      const next = cart.map((item) => ({ ...item }));
      const existing = next.find((e) => e.id === productId && e.variant === chosen);
      if (existing) {
        existing.qty = Math.min(99, existing.qty + 1);
      } else {
        next.push({ id: productId, variant: chosen, qty: 1 });
      }
      persistCart(next);
      showToast(`Added "${product.name}" (${chosen}) to bag`);
    },
    [products, cart, persistCart, showToast]
  );

  const updateCartQty = useCallback(
    (index: number, delta: number) => {
      const next = cart.map((item) => ({ ...item }));
      const item = next[index];
      if (!item) return;
      item.qty += delta;
      if (item.qty <= 0) {
        next.splice(index, 1);
      }
      persistCart(next);
    },
    [cart, persistCart]
  );

  const removeCartItem = useCallback(
    (index: number) => {
      const next = cart.filter((_, i) => i !== index);
      persistCart(next);
    },
    [cart, persistCart]
  );

  const clearCartLocalOnly = useCallback(() => {
    setCart([]);
    saveStorage(CART_KEY, []);
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      const exists = wishlist.includes(productId);
      const next = exists
        ? wishlist.filter((id) => id !== productId)
        : [...wishlist, productId];
      persistWishlist(next);
      showToast(
        exists
          ? `Removed "${product.name}" from saved items`
          : `Saved "${product.name}" to wishlist`
      );
    },
    [products, wishlist, persistWishlist, showToast]
  );

  const defaultAddress = useMemo(
    () => savedAddresses.find((addr) => addr.isDefault) || savedAddresses[0] || null,
    [savedAddresses]
  );

  const persistAddresses = useCallback(
    async (candidate: SavedAddress[]): Promise<SavedAddress[]> => {
      const normalized = sanitizeSavedAddresses(candidate);
      if (user && isConfigured()) {
        const saved = await saveUserAddresses(user.uid, normalized);
        setSavedAddresses(saved);
        saveStorage(ADDRESSES_KEY, saved);
        return saved;
      }
      setSavedAddresses(normalized);
      saveStorage(ADDRESSES_KEY, normalized);
      return normalized;
    },
    [user]
  );

  const updateDisplayName = useCallback(
    async (nextName: string) => {
      const trimmed = nextName.trim();
      if (!trimmed) {
        throw new Error('Display name cannot be empty.');
      }
      if (user && isConfigured()) {
        const saved = await updateUserDisplayName(user, trimmed);
        setDisplayName(saved);
        showToast('Display name updated');
        return;
      }
      setDisplayName(trimmed);
      showToast('Display name updated');
    },
    [user, showToast]
  );

  const updateProfilePhoto = useCallback(
    async (nextPhotoURL: string) => {
      if (user && isConfigured()) {
        const saved = await saveUserPhotoURL(user, nextPhotoURL);
        setPhotoURL(saved);
        showToast(saved ? 'Profile picture updated' : 'Profile picture removed');
        return;
      }
      setPhotoURL(nextPhotoURL.trim());
      showToast(nextPhotoURL.trim() ? 'Profile picture updated' : 'Profile picture removed');
    },
    [user, showToast]
  );

  const saveAddress = useCallback(
    async (input: Omit<SavedAddress, 'id'> & { id?: string }) => {
      const id =
        input.id ||
        (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `addr-${Date.now()}`);
      const makeDefault = Boolean(input.isDefault) || savedAddresses.length === 0;
      const entry: SavedAddress = {
        ...input,
        id,
        isDefault: makeDefault,
      };
      const exists = savedAddresses.some((a) => a.id === id);
      const nextRaw = exists
        ? savedAddresses.map((a) =>
            a.id === id ? entry : { ...a, isDefault: makeDefault ? false : a.isDefault }
          )
        : [
            ...savedAddresses.map((a) => ({
              ...a,
              isDefault: makeDefault ? false : a.isDefault,
            })),
            entry,
          ];
      await persistAddresses(nextRaw);
      showToast(exists ? 'Address updated' : 'Address saved');
    },
    [savedAddresses, persistAddresses, showToast]
  );

  const deleteAddress = useCallback(
    async (addressId: string) => {
      const nextRaw = savedAddresses.filter((a) => a.id !== addressId);
      await persistAddresses(nextRaw);
      showToast('Address removed');
    },
    [savedAddresses, persistAddresses, showToast]
  );

  const setDefaultAddress = useCallback(
    async (addressId: string) => {
      const nextRaw = savedAddresses.map((a) => ({
        ...a,
        isDefault: a.id === addressId,
      }));
      await persistAddresses(nextRaw);
      showToast('Default address updated');
    },
    [savedAddresses, persistAddresses, showToast]
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      route,
      navigate,
      user,
      authReady,
      isAdmin,
      displayName,
      photoURL,
      savedAddresses,
      defaultAddress,
      updateDisplayName,
      updateProfilePhoto,
      saveAddress,
      deleteAddress,
      setDefaultAddress,
      products,
      catalogLoaded,
      hero,
      announcement,
      announcementReady,
      cart,
      wishlist,
      activeCategory,
      setActiveCategory,
      jumpToCategory,
      addToCart,
      updateCartQty,
      removeCartItem,
      clearCartLocalOnly,
      toggleWishlist,
      quickViewProductId,
      openQuickView: (id: string) => setQuickViewProductId(id),
      closeQuickView: () => setQuickViewProductId(null),
      cartOpen,
      setCartOpen,
      wishlistOpen,
      setWishlistOpen,
      searchOpen,
      setSearchOpen,
      checkoutOpen,
      setCheckoutOpen,
      toastMessage,
      showToast,
      themePref,
      toggleTheme,
      setThemePreference,
    }),
    [
      route,
      navigate,
      user,
      authReady,
      isAdmin,
      displayName,
      photoURL,
      savedAddresses,
      defaultAddress,
      updateDisplayName,
      updateProfilePhoto,
      saveAddress,
      deleteAddress,
      setDefaultAddress,
      products,
      catalogLoaded,
      hero,
      announcement,
      announcementReady,
      cart,
      wishlist,
      activeCategory,
      jumpToCategory,
      addToCart,
      updateCartQty,
      removeCartItem,
      clearCartLocalOnly,
      toggleWishlist,
      quickViewProductId,
      cartOpen,
      wishlistOpen,
      searchOpen,
      checkoutOpen,
      toastMessage,
      showToast,
      themePref,
      toggleTheme,
      setThemePreference,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
