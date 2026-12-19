import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { User } from 'firebase/auth';
import { DEFAULT_ANNOUNCEMENT, DEFAULT_HERO, STARTER_PRODUCTS } from '../data/starterProducts';
import { applyCartQtyDelta, tryAppendToCartDraft } from '../lib/cart';
import {
  ensureUserDoc,
  getAdminAccessStatus,
  getPendingSignUpName,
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
  PolicyTopic,
  Product,
  ProductCategory,
  RouteView,
  SavedAddress,
} from '../types';

const CART_KEY = 'jw_store_cart_v1';
const WISHLIST_KEY = 'jw_store_wishlist_v1';
const ADDRESSES_KEY = 'jw_store_addresses_v1';
const LAST_UID_KEY = 'jw_last_uid_v1';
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

function removeStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage failures
  }
}

function detectInitialRoute(): RouteView {
  const hash = window.location.hash.toLowerCase();
  const path = window.location.pathname;
  const lowerPath = path.toLowerCase();

  if (hash.startsWith('#/admin')) return 'admin';
  if (hash.startsWith('#/profile')) return 'profile';
  if (hash.startsWith('#/login') || hash.startsWith('#/account')) return 'account';

  const normalizeDirectPath = (view: Exclude<RouteView, 'store'>, hashRoute: string): RouteView => {
    const basePath = path.replace(/\/(?:admin|profile|login|account)(?:\.html)?\/?$/i, '/');
    try {
      window.history.replaceState(null, '', `${basePath}${window.location.search}${hashRoute}`);
    } catch {
      // Ignore history restrictions
    }
    return view;
  };

  if (/\/admin(?:\.html)?\/?$/.test(lowerPath)) {
    return normalizeDirectPath('admin', '#/admin');
  }
  if (/\/profile(?:\.html)?\/?$/.test(lowerPath)) {
    return normalizeDirectPath('profile', '#/profile');
  }
  if (/\/(?:login|account)(?:\.html)?\/?$/.test(lowerPath)) {
    return normalizeDirectPath('account', '#/login');
  }
  return 'store';
}

function detectInitialProductId(): string | null {
  const hash = window.location.hash;
  const match = /^#\/product\/([^/?#]+)/i.exec(hash);
  if (!match) return null;
  try {
    const decoded = decodeURIComponent(match[1]).trim();
    return decoded || null;
  } catch {
    return match[1].trim() || null;
  }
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
  hasCloudCatalog: boolean;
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
  addMultipleToCart: (entries: Array<{ productId: string; variant?: string }>) => boolean;
  updateCartQty: (index: number, delta: number) => void;
  removeCartItem: (index: number) => void;
  clearCart: () => void;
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
  activePolicy: PolicyTopic | null;
  openPolicy: (topic: PolicyTopic) => void;
  closePolicy: () => void;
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
  const [hasCloudCatalog, setHasCloudCatalog] = useState(false);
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

  const userRef = useRef<User | null>(user);
  const productsRef = useRef<Product[]>(products);
  const cartRef = useRef<CartItem[]>(cart);
  const wishlistRef = useRef<string[]>(wishlist);
  const hadSignedInRef = useRef(false);
  const authSyncSeqRef = useRef(0);
  const preQuickViewHashRef = useRef('');

  useEffect(() => {
    userRef.current = user;
    productsRef.current = products;
  }, [user, products]);

  const [quickViewProductId, setQuickViewProductId] = useState<string | null>(detectInitialProductId);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [activePolicy, setActivePolicy] = useState<PolicyTopic | null>(null);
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
      setRoute(detectInitialRoute());
      setQuickViewProductId(detectInitialProductId());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const activeProduct = quickViewProductId
      ? products.find((p) => p.id === quickViewProductId)
      : null;
    if (activeProduct) {
      document.title = `${activeProduct.name} | J&W`;
    } else if (route === 'admin') {
      document.title = 'Admin Console | J&W';
    } else if (route === 'profile') {
      document.title = 'Your Profile | J&W';
    } else if (route === 'account') {
      document.title = 'Account & Orders | J&W';
    } else {
      document.title = 'J&W — Tailored Outerwear & Precision Horology';
    }
  }, [route, quickViewProductId, products]);

  const openQuickView = useCallback((id: string) => {
    const currentHash = window.location.hash;
    if (!currentHash.toLowerCase().startsWith('#/product/')) {
      preQuickViewHashRef.current = currentHash;
    }
    setQuickViewProductId(id);
    const nextHash = `#/product/${encodeURIComponent(id)}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  }, []);

  const closeQuickView = useCallback(() => {
    setQuickViewProductId(null);
    if (window.location.hash.toLowerCase().startsWith('#/product/')) {
      const prev = preQuickViewHashRef.current;
      const restoreHash =
        prev && !prev.toLowerCase().startsWith('#/product/') ? prev : '#/';
      try {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}${restoreHash}`
        );
      } catch {
        window.location.hash = restoreHash;
      }
      setRoute(detectInitialRoute());
    }
  }, []);

  useEffect(() => {
    if (!catalogLoaded || !quickViewProductId) return;
    if (!products.some((p) => p.id === quickViewProductId)) {
      closeQuickView();
      showToast('That product is no longer available.');
    }
  }, [catalogLoaded, products, quickViewProductId, closeQuickView, showToast]);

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
      const seq = ++authSyncSeqRef.current;
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        const wasSignedIn =
          hadSignedInRef.current || Boolean(loadStorage<string>(LAST_UID_KEY, ''));
        hadSignedInRef.current = false;
        setIsAdmin(false);
        setDisplayName('');
        setPhotoURL('');
        if (wasSignedIn) {
          removeStorage(CART_KEY);
          removeStorage(WISHLIST_KEY);
          removeStorage(ADDRESSES_KEY);
          removeStorage(LAST_UID_KEY);
          cartRef.current = [];
          wishlistRef.current = [];
          setCart([]);
          setWishlist([]);
          setSavedAddresses([]);
        } else if (isConfigured()) {
          removeStorage(ADDRESSES_KEY);
          setSavedAddresses([]);
        } else {
          setSavedAddresses(
            sanitizeSavedAddresses(loadStorage<SavedAddress[]>(ADDRESSES_KEY, []))
          );
        }
        return;
      }

      const previousUid = loadStorage<string>(LAST_UID_KEY, '');
      const switchedAccount = Boolean(previousUid && previousUid !== nextUser.uid);
      hadSignedInRef.current = true;
      saveStorage(LAST_UID_KEY, nextUser.uid);

      if (switchedAccount) {
        removeStorage(CART_KEY);
        removeStorage(WISHLIST_KEY);
        removeStorage(ADDRESSES_KEY);
        cartRef.current = [];
        wishlistRef.current = [];
        setCart([]);
        setWishlist([]);
        setSavedAddresses([]);
      }

      const pendingName = getPendingSignUpName(nextUser.email);
      const fallbackName =
        pendingName ||
        nextUser.displayName ||
        (nextUser.email ? nextUser.email.split('@')[0] : 'Member');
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
            switchedAccount ? [] : loadStorage<CartItem[]>(CART_KEY, []),
            switchedAccount ? [] : loadStorage<string[]>(WISHLIST_KEY, []),
            pendingName ? { preferredDisplayName: pendingName } : undefined
          ),
          getAdminAccessStatus(nextUser.uid),
        ]);
        if (authSyncSeqRef.current !== seq) return;
        cartRef.current = synced.cart;
        setCart(synced.cart);
        saveStorage(CART_KEY, synced.cart);
        wishlistRef.current = synced.wishlist;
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

  // Subscribe to live Firestore catalog, hero, and announcement bar
  useEffect(() => {
    if (!isConfigured()) {
      setCatalogLoaded(true);
      return;
    }

    const unsubProducts = subscribeCatalogProducts(
      (items) => {
        setHasCloudCatalog(items.length > 0);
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
        const next = remoteAnn
          ? { ...DEFAULT_ANNOUNCEMENT, ...remoteAnn }
          : DEFAULT_ANNOUNCEMENT;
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

  const persistCart = useCallback((nextCart: CartItem[]) => {
    cartRef.current = nextCart;
    setCart(nextCart);
    saveStorage(CART_KEY, nextCart);
    const activeUser = userRef.current;
    if (activeUser && isConfigured()) {
      saveUserCart(activeUser.uid, nextCart).catch((err) =>
        console.warn('Failed to sync bag:', err)
      );
    }
  }, []);

  const persistWishlist = useCallback((nextWishlist: string[]) => {
    wishlistRef.current = nextWishlist;
    setWishlist(nextWishlist);
    saveStorage(WISHLIST_KEY, nextWishlist);
    const activeUser = userRef.current;
    if (activeUser && isConfigured()) {
      saveUserWishlist(activeUser.uid, nextWishlist).catch((err) =>
        console.warn('Failed to sync wishlist:', err)
      );
    }
  }, []);

  // Remove orphaned cart/wishlist product IDs once the live catalog has loaded
  useEffect(() => {
    if (!catalogLoaded) return;
    const validIds = new Set(products.map((p) => p.id));

    const currentCart = cartRef.current;
    const prunedCart = currentCart.filter((entry) => validIds.has(entry.id));
    if (prunedCart.length !== currentCart.length) {
      persistCart(prunedCart);
    }

    const currentWishlist = wishlistRef.current;
    const prunedWishlist = currentWishlist.filter((id) => validIds.has(id));
    if (prunedWishlist.length !== currentWishlist.length) {
      persistWishlist(prunedWishlist);
    }
  }, [catalogLoaded, products, persistCart, persistWishlist]);

  const addToCart = useCallback(
    (productId: string, variant?: string) => {
      const product = productsRef.current.find((p) => p.id === productId);
      if (!product) return;

      const next = cartRef.current.map((item) => ({ ...item }));
      const outcome = tryAppendToCartDraft(next, product, variant);

      if (outcome.status === 'out_of_stock') {
        showToast(`"${product.name}" is currently out of stock.`);
        return;
      }
      if (outcome.status === 'capped') {
        showToast(
          `Only ${outcome.maxStock} of "${product.name}" available in stock.`
        );
        return;
      }

      persistCart(next);
      showToast(`Added "${product.name}" (${outcome.chosen}) to bag`);
    },
    [persistCart, showToast]
  );

  const addMultipleToCart = useCallback(
    (entries: Array<{ productId: string; variant?: string }>): boolean => {
      if (!Array.isArray(entries) || entries.length === 0) return false;
      const next = cartRef.current.map((item) => ({ ...item }));
      const addedNames: string[] = [];
      let blockedMessage = '';

      for (const entry of entries) {
        const product = productsRef.current.find((p) => p.id === entry.productId);
        if (!product) continue;
        const outcome = tryAppendToCartDraft(next, product, entry.variant);
        if (outcome.status === 'added') {
          addedNames.push(product.name);
        } else if (!blockedMessage) {
          blockedMessage =
            outcome.status === 'out_of_stock'
              ? `"${product.name}" is currently out of stock.`
              : `Only ${outcome.maxStock} of "${product.name}" available in stock.`;
        }
      }

      if (addedNames.length > 0) {
        persistCart(next);
        if (blockedMessage) {
          showToast(`Added ${addedNames.join(' & ')} (${blockedMessage})`);
        } else if (addedNames.length === 1) {
          showToast(`Added "${addedNames[0]}" to bag`);
        } else {
          showToast(`Added ${addedNames.length} items to bag`);
        }
        return true;
      }

      if (blockedMessage) {
        showToast(blockedMessage);
      }
      return false;
    },
    [persistCart, showToast]
  );

  const updateCartQty = useCallback(
    (index: number, delta: number) => {
      const outcome = applyCartQtyDelta(cartRef.current, index, delta, productsRef.current);
      if (outcome.status === 'noop') return;
      if (outcome.status === 'removed_orphan' || outcome.status === 'updated') {
        persistCart(outcome.cart);
        return;
      }
      if (outcome.status === 'out_of_stock') {
        showToast(`"${outcome.productName}" is currently out of stock.`);
        return;
      }
      if (outcome.status === 'capped') {
        showToast(`Only ${outcome.maxStock} of "${outcome.productName}" available in stock.`);
        if (outcome.cart) {
          persistCart(outcome.cart);
        }
      }
    },
    [persistCart, showToast]
  );

  const removeCartItem = useCallback(
    (index: number) => {
      const next = cartRef.current.filter((_, i) => i !== index);
      persistCart(next);
    },
    [persistCart]
  );

  const clearCart = useCallback(() => {
    persistCart([]);
    showToast('Shopping bag cleared');
  }, [persistCart, showToast]);

  const clearCartLocalOnly = useCallback(() => {
    cartRef.current = [];
    setCart([]);
    saveStorage(CART_KEY, []);
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      const product = productsRef.current.find((p) => p.id === productId);
      if (!product) return;
      const current = wishlistRef.current;
      const exists = current.includes(productId);
      const next = exists
        ? current.filter((id) => id !== productId)
        : [...current, productId];
      persistWishlist(next);
      showToast(
        exists
          ? `Removed "${product.name}" from saved items`
          : `Saved "${product.name}" to wishlist`
      );
    },
    [persistWishlist, showToast]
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
      hasCloudCatalog,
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
      addMultipleToCart,
      updateCartQty,
      removeCartItem,
      clearCart,
      clearCartLocalOnly,
      toggleWishlist,
      quickViewProductId,
      openQuickView,
      closeQuickView,
      cartOpen,
      setCartOpen,
      wishlistOpen,
      setWishlistOpen,
      searchOpen,
      setSearchOpen,
      checkoutOpen,
      setCheckoutOpen,
      activePolicy,
      openPolicy: (topic: PolicyTopic) => setActivePolicy(topic),
      closePolicy: () => setActivePolicy(null),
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
      hasCloudCatalog,
      catalogLoaded,
      hero,
      announcement,
      announcementReady,
      cart,
      wishlist,
      activeCategory,
      jumpToCategory,
      addToCart,
      addMultipleToCart,
      updateCartQty,
      removeCartItem,
      clearCart,
      clearCartLocalOnly,
      toggleWishlist,
      quickViewProductId,
      openQuickView,
      closeQuickView,
      cartOpen,
      wishlistOpen,
      searchOpen,
      checkoutOpen,
      activePolicy,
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
