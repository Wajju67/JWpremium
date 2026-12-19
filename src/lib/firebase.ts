import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  addDoc,
  query,
  where,
  getDocs,
  onSnapshot,
  writeBatch,
  serverTimestamp,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import { FIREBASE_CONFIG, isFirebaseConfigured } from './firebaseConfig';
import {
  clampString,
  compressImageFile,
  parseImageList,
  resizeImageToBlob,
  sanitizeImageSource,
} from './format';
import type { RequestedOrderLine } from './order';
import {
  DEFAULT_PAYMENT_SETTINGS,
  isValidUpiId,
  normalizeUtr,
  sanitizePaymentSettings,
} from './payment';
import type {
  AdminAccessStatus,
  AnnouncementContent,
  CartItem,
  HeroCategory,
  HeroContent,
  HeroSlide,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PaymentSettings,
  PaymentStatus,
  Product,
  SavedAddress,
  ShippingAddress,
  StockStatus,
} from '../types';

const configured = isFirebaseConfigured();

let auth: Auth | null = null;
let db: Firestore | null = null;

if (configured) {
  const app: FirebaseApp = initializeApp(FIREBASE_CONFIG);
  auth = getAuth(app);
  db = getFirestore(app);
}

export function isConfigured(): boolean {
  return configured && Boolean(auth) && Boolean(db);
}

function requireReady(): { auth: Auth; db: Firestore } {
  if (!configured || !auth || !db) {
    throw new Error('Firebase is not configured yet.');
  }
  return { auth, db };
}

export function formatFirebaseError(error: unknown): string {
  const err = error as { code?: string; message?: string };
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact support for help.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please check your details and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 6 characters).';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled before completing.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups for this site.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Console (Authentication -> Settings -> Authorized domains).';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'permission-denied':
      return 'Firestore permission denied. Make sure firestore.rules are published in Firebase Console.';
    default:
      return err?.message || 'Something went wrong. Please try again.';
  }
}

function sanitizeCart(cart: CartItem[]): CartItem[] {
  if (!Array.isArray(cart)) return [];
  return cart
    .slice(0, 50)
    .filter((entry) => entry && typeof entry.id === 'string' && Number(entry.qty) > 0)
    .map((entry) => ({
      id: clampString(entry.id, 80),
      variant: clampString(entry.variant, 60) || 'Standard',
      qty: Math.min(99, Math.max(1, Math.floor(Number(entry.qty)))),
    }))
    .filter((entry) => entry.id.length > 0);
}

function sanitizeWishlist(wishlist: string[]): string[] {
  if (!Array.isArray(wishlist)) return [];
  return [
    ...new Set(
      wishlist
        .filter((id) => typeof id === 'string')
        .map((id) => clampString(id, 80))
        .filter(Boolean)
    ),
  ].slice(0, 100);
}

export function sanitizeSavedAddresses(addresses: SavedAddress[]): SavedAddress[] {
  if (!Array.isArray(addresses)) return [];
  const cleaned = addresses
    .slice(0, 10)
    .filter(
      (entry) =>
        entry &&
        typeof entry === 'object' &&
        typeof entry.street === 'string' &&
        entry.street.trim().length > 0
    )
    .map((entry, idx) => ({
      id: clampString(entry.id, 60) || `addr-${idx + 1}`,
      label: clampString(entry.label, 40) || 'Address',
      fullName: clampString(entry.fullName || '', 120),
      phone: clampString(entry.phone || '', 30),
      street: clampString(entry.street || '', 250),
      city: clampString(entry.city || '', 100),
      state: clampString(entry.state || '', 100),
      postalCode: clampString(entry.postalCode || '', 20),
      isDefault: Boolean(entry.isDefault),
    }));

  if (cleaned.length > 0) {
    let defaultIdx = cleaned.findIndex((a) => a.isDefault);
    if (defaultIdx === -1) defaultIdx = 0;
    return cleaned.map((a, idx) => ({ ...a, isDefault: idx === defaultIdx }));
  }

  return cleaned;
}

function mergeCarts(remoteCart: CartItem[], localCart: CartItem[]): CartItem[] {
  const merged = sanitizeCart(remoteCart).map((item) => ({ ...item }));
  for (const localItem of sanitizeCart(localCart)) {
    const existing = merged.find(
      (entry) => entry.id === localItem.id && entry.variant === localItem.variant
    );
    if (existing) {
      existing.qty = Math.max(existing.qty, localItem.qty);
    } else if (merged.length < 50) {
      merged.push(localItem);
    }
  }
  return merged;
}

function mergeWishlists(remoteWishlist: string[], localWishlist: string[]): string[] {
  return sanitizeWishlist([...(remoteWishlist || []), ...(localWishlist || [])]);
}

export function subscribeAuth(callback: (user: User | null) => void): () => void {
  if (!configured || !auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

const pendingSignUpNames = new Map<string, string>();
const userDocSyncQueue = new Map<string, Promise<unknown>>();

export function getPendingSignUpName(email?: string | null): string {
  const key = (email || '').trim().toLowerCase();
  return key ? pendingSignUpNames.get(key) || '' : '';
}

export interface EnsureUserDocOptions {
  preferredDisplayName?: string;
  forceDisplayName?: boolean;
}

async function performEnsureUserDoc(
  user: User,
  initialCart: CartItem[] = [],
  initialWishlist: string[] = [],
  options?: EnsureUserDocOptions
): Promise<{
  cart: CartItem[];
  wishlist: string[];
  displayName: string;
  photoURL: string;
  addresses: SavedAddress[];
}> {
  const { db: firestore } = requireReady();
  const userRef = doc(firestore, 'users', user.uid);
  const snap = await getDoc(userRef);

  const preferredName = clampString(
    options?.preferredDisplayName || getPendingSignUpName(user.email) || '',
    120
  );
  const authDisplayName = clampString(
    preferredName || user.displayName || (user.email ? user.email.split('@')[0] : 'Member'),
    120
  );
  const authPhoto = sanitizeImageSource(user.photoURL || '', 150000, '');
  const email = clampString(user.email || '', 200);

  if (!snap.exists()) {
    const cleanCart = sanitizeCart(initialCart);
    const cleanWishlist = sanitizeWishlist(initialWishlist);
    await setDoc(userRef, {
      uid: user.uid,
      displayName: authDisplayName,
      photoURL: authPhoto,
      email,
      cart: cleanCart,
      wishlist: cleanWishlist,
      addresses: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      cart: cleanCart,
      wishlist: cleanWishlist,
      displayName: authDisplayName,
      photoURL: authPhoto,
      addresses: [],
    };
  }

  const existing = snap.data() as {
    displayName?: string;
    photoURL?: string;
    email?: string;
    cart?: CartItem[];
    wishlist?: string[];
    addresses?: SavedAddress[];
  };
  const mergedCart = mergeCarts(existing.cart || [], initialCart);
  const mergedWishlist = mergeWishlists(existing.wishlist || [], initialWishlist);
  const shouldOverrideName =
    Boolean(options?.forceDisplayName && preferredName) &&
    existing.displayName !== preferredName;
  const resolvedName = clampString(
    (shouldOverrideName ? preferredName : existing.displayName) || authDisplayName || 'Member',
    120
  );
  const resolvedPhoto =
    typeof existing.photoURL === 'string'
      ? sanitizeImageSource(existing.photoURL, 150000, '')
      : authPhoto;
  const cleanAddresses = sanitizeSavedAddresses(existing.addresses || []);

  const needsMerge =
    JSON.stringify(mergedCart) !== JSON.stringify(sanitizeCart(existing.cart || [])) ||
    JSON.stringify(mergedWishlist) !==
      JSON.stringify(sanitizeWishlist(existing.wishlist || [])) ||
    (!existing.displayName && Boolean(authDisplayName)) ||
    shouldOverrideName;

  if (needsMerge) {
    await updateDoc(userRef, {
      displayName: resolvedName,
      email: email || existing.email || '',
      cart: mergedCart,
      wishlist: mergedWishlist,
      updatedAt: serverTimestamp(),
    });
  }

  return {
    cart: mergedCart,
    wishlist: mergedWishlist,
    displayName: resolvedName,
    photoURL: resolvedPhoto,
    addresses: cleanAddresses,
  };
}

export async function ensureUserDoc(
  user: User,
  initialCart: CartItem[] = [],
  initialWishlist: string[] = [],
  options?: EnsureUserDocOptions
): Promise<{
  cart: CartItem[];
  wishlist: string[];
  displayName: string;
  photoURL: string;
  addresses: SavedAddress[];
}> {
  const previous = userDocSyncQueue.get(user.uid) || Promise.resolve();
  const task = previous
    .catch(() => undefined)
    .then(() => performEnsureUserDoc(user, initialCart, initialWishlist, options));
  userDocSyncQueue.set(user.uid, task);
  try {
    return await task;
  } finally {
    if (userDocSyncQueue.get(user.uid) === task) {
      userDocSyncQueue.delete(user.uid);
    }
  }
}

export async function saveUserCart(uid: string, cart: CartItem[]): Promise<void> {
  const { db: firestore } = requireReady();
  await updateDoc(doc(firestore, 'users', uid), {
    cart: sanitizeCart(cart),
    updatedAt: serverTimestamp(),
  });
}

export async function saveUserWishlist(uid: string, wishlist: string[]): Promise<void> {
  const { db: firestore } = requireReady();
  await updateDoc(doc(firestore, 'users', uid), {
    wishlist: sanitizeWishlist(wishlist),
    updatedAt: serverTimestamp(),
  });
}

export async function updateUserDisplayName(user: User, nextName: string): Promise<string> {
  const { auth: firebaseAuth, db: firestore } = requireReady();
  const cleanName = clampString(nextName, 120);
  if (!cleanName) {
    throw new Error('Display name cannot be empty.');
  }
  const activeUser = firebaseAuth.currentUser || user;
  await updateProfile(activeUser, { displayName: cleanName });
  await updateDoc(doc(firestore, 'users', user.uid), {
    displayName: cleanName,
    updatedAt: serverTimestamp(),
  });
  return cleanName;
}

export async function saveUserPhotoURL(user: User, nextPhotoURL: string): Promise<string> {
  const { auth: firebaseAuth, db: firestore } = requireReady();
  const cleanPhoto = nextPhotoURL.trim() ? sanitizeImageSource(nextPhotoURL, 150000, '') : '';
  if (nextPhotoURL.trim() && !cleanPhoto) {
    throw new Error('Please choose a valid image file or URL.');
  }
  await updateDoc(doc(firestore, 'users', user.uid), {
    photoURL: cleanPhoto,
    updatedAt: serverTimestamp(),
  });
  if (!cleanPhoto || (!cleanPhoto.startsWith('data:') && cleanPhoto.length <= 2000)) {
    const activeUser = firebaseAuth.currentUser || user;
    await updateProfile(activeUser, { photoURL: cleanPhoto }).catch(() => {});
  }
  return cleanPhoto;
}

export async function saveUserAddresses(
  uid: string,
  addresses: SavedAddress[]
): Promise<SavedAddress[]> {
  const { db: firestore } = requireReady();
  const clean = sanitizeSavedAddresses(addresses);
  await updateDoc(doc(firestore, 'users', uid), {
    addresses: clean,
    updatedAt: serverTimestamp(),
  });
  return clean;
}

export async function signInEmail(email: string, password: string): Promise<User> {
  const { auth: firebaseAuth } = requireReady();
  const cred = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
  await ensureUserDoc(cred.user);
  return cred.user;
}

export async function signUpEmail(name: string, email: string, password: string): Promise<User> {
  const { auth: firebaseAuth } = requireReady();
  const trimmedEmail = email.trim();
  const emailKey = trimmedEmail.toLowerCase();
  const cleanName = clampString(name, 120);
  if (cleanName && emailKey) {
    pendingSignUpNames.set(emailKey, cleanName);
  }
  try {
    const cred = await createUserWithEmailAndPassword(firebaseAuth, trimmedEmail, password);
    if (cleanName) {
      await updateProfile(cred.user, { displayName: cleanName });
    }
    await ensureUserDoc(cred.user, [], [], {
      preferredDisplayName: cleanName,
      forceDisplayName: Boolean(cleanName),
    });
    return cred.user;
  } finally {
    if (emailKey) {
      pendingSignUpNames.delete(emailKey);
    }
  }
}

export async function signInGoogle(): Promise<User> {
  const { auth: firebaseAuth } = requireReady();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(firebaseAuth, provider);
  await ensureUserDoc(cred.user);
  return cred.user;
}

export async function resetPassword(email: string): Promise<void> {
  const { auth: firebaseAuth } = requireReady();
  await sendPasswordResetEmail(firebaseAuth, email.trim());
}

export async function logout(): Promise<void> {
  const { auth: firebaseAuth } = requireReady();
  await signOut(firebaseAuth);
}

export interface CreateOrderResult {
  orderId: string;
  subtotal: number;
  codFee: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentUtr?: string;
}

/**
 * Places an order through the trusted `/api/orders` server endpoint.
 * The server verifies the Firebase Auth ID token, reads current catalog prices/stock,
 * recalculates item names, variant prices, bundle discounts, COD fees, and subtotal,
 * validates payment settings/UTR, deducts stock, and creates the order atomically
 * inside a server-side Firestore transaction.
 */
export async function createOrder(
  user: User,
  payload: {
    shippingAddress: ShippingAddress;
    items: RequestedOrderLine[];
    expectedSubtotal?: number;
    paymentMethod: PaymentMethod;
    paymentUtr?: string;
  }
): Promise<CreateOrderResult> {
  const { auth: firebaseAuth } = requireReady();

  const rawItems = (Array.isArray(payload.items) ? payload.items : [])
    .filter((item) => item && typeof item.id === 'string' && Number(item.qty) > 0)
    .slice(0, 50)
    .map((item) => ({
      id: clampString(item.id, 80),
      variant: clampString(item.variant, 60) || 'Standard',
      qty: Math.min(99, Math.max(1, Math.floor(Number(item.qty)))),
    }))
    .filter((item) => item.id.length > 0);

  if (rawItems.length === 0) {
    throw new Error(
      'Your shopping bag is empty. Please add at least one item before placing an order.'
    );
  }

  const cleanAddress: ShippingAddress = {
    fullName: clampString(payload.shippingAddress.fullName, 120),
    phone: clampString(payload.shippingAddress.phone, 30),
    street: clampString(payload.shippingAddress.street, 250),
    city: clampString(payload.shippingAddress.city, 100),
    state: clampString(payload.shippingAddress.state, 100),
    postalCode: clampString(payload.shippingAddress.postalCode, 20),
  };

  const paymentMethod: PaymentMethod = payload.paymentMethod === 'upi' ? 'upi' : 'cod';
  const paymentUtr = paymentMethod === 'upi' ? normalizeUtr(payload.paymentUtr) : undefined;

  const activeUser = firebaseAuth.currentUser || user;
  const idToken = await activeUser.getIdToken();
  const endpoint = import.meta.env.VITE_CREATE_ORDER_URL || '/api/orders';

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      shippingAddress: cleanAddress,
      items: rawItems,
      expectedSubtotal: payload.expectedSubtotal,
      paymentMethod,
      ...(paymentUtr ? { paymentUtr } : {}),
    }),
  });

  const contentType = res.headers.get('content-type') || '';
  const body = contentType.includes('application/json')
    ? ((await res.json().catch(() => null)) as {
        orderId?: string;
        subtotal?: number;
        codFee?: number;
        paymentMethod?: PaymentMethod;
        paymentStatus?: PaymentStatus;
        paymentUtr?: string;
        error?: string;
        code?: string;
      } | null)
    : null;

  if (res.ok && body?.orderId) {
    return {
      orderId: body.orderId,
      subtotal: Number(body.subtotal ?? payload.expectedSubtotal ?? 0),
      codFee: Number(body.codFee ?? 0),
      paymentMethod: body.paymentMethod === 'upi' ? 'upi' : paymentMethod,
      paymentStatus:
        body.paymentStatus ||
        (paymentMethod === 'upi' ? 'pending_verification' : 'cod_pending'),
      ...(body.paymentUtr ? { paymentUtr: body.paymentUtr } : paymentUtr ? { paymentUtr } : {}),
    };
  }

  if (res.status === 404 || res.status === 405 || !contentType.includes('application/json')) {
    throw new Error(
      'Order API endpoint (/api/orders) is unavailable on this host. Serve the app via Cloudflare Pages with FIREBASE_SERVICE_ACCOUNT_JSON configured.'
    );
  }

  throw new Error(body?.error || 'Could not place your order. Please try again.');
}

function mapOrderDoc(
  id: string,
  rawData: unknown
): OrderRecord {
  const data = rawData as Omit<OrderRecord, 'id' | 'createdMillis'> & {
    createdAt?: { toMillis?: () => number };
  };
  const createdMillis =
    data.createdAt && typeof data.createdAt.toMillis === 'function'
      ? data.createdAt.toMillis()
      : 0;
  const paymentMethod: PaymentMethod | undefined =
    data.paymentMethod === 'upi' || data.paymentMethod === 'cod'
      ? data.paymentMethod
      : undefined;
  const validPaymentStatuses: PaymentStatus[] = [
    'pending_verification',
    'paid',
    'cod_pending',
    'failed',
    'refunded',
  ];
  const paymentStatus: PaymentStatus | undefined =
    data.paymentStatus && validPaymentStatuses.includes(data.paymentStatus)
      ? data.paymentStatus
      : undefined;

  return {
    id,
    userId: data.userId,
    customerName: data.customerName,
    customerEmail: data.customerEmail,
    shippingAddress: data.shippingAddress,
    items: data.items || [],
    subtotal: Number(data.subtotal || 0),
    currency: 'INR',
    status: data.status || 'placed',
    ...(paymentMethod ? { paymentMethod } : {}),
    ...(paymentStatus ? { paymentStatus } : {}),
    ...(typeof data.paymentUtr === 'string' && data.paymentUtr ? { paymentUtr: data.paymentUtr } : {}),
    ...(typeof data.paymentUpiId === 'string' && data.paymentUpiId
      ? { paymentUpiId: data.paymentUpiId }
      : {}),
    ...(typeof data.codFee === 'number' && Number.isFinite(data.codFee)
      ? { codFee: data.codFee }
      : {}),
    createdMillis,
  };
}

export async function getUserOrders(uid: string): Promise<OrderRecord[]> {
  const { db: firestore } = requireReady();
  const q = query(collection(firestore, 'orders'), where('userId', '==', uid));
  const snapshot = await getDocs(q);
  const orders: OrderRecord[] = [];
  snapshot.forEach((docSnap) => {
    orders.push(mapOrderDoc(docSnap.id, docSnap.data()));
  });
  orders.sort((a, b) => b.createdMillis - a.createdMillis);
  return orders;
}

export function subscribeUserOrders(
  uid: string,
  onData: (orders: OrderRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const { db: firestore } = requireReady();
  const q = query(collection(firestore, 'orders'), where('userId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const orders: OrderRecord[] = [];
      snapshot.forEach((docSnap) => {
        orders.push(mapOrderDoc(docSnap.id, docSnap.data()));
      });
      orders.sort((a, b) => b.createdMillis - a.createdMillis);
      onData(orders);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function getAdminAccessStatus(uid?: string): Promise<AdminAccessStatus> {
  if (!configured || !db || !uid) {
    return { isAdmin: false, reason: 'not-signed-in' };
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    if (snap.exists()) {
      return { isAdmin: true, reason: 'ok' };
    }
    return { isAdmin: false, reason: 'missing-admin-doc' };
  } catch (err) {
    const fbErr = err as { code?: string };
    if (fbErr?.code === 'permission-denied') {
      return { isAdmin: false, reason: 'rules-not-published' };
    }
    return {
      isAdmin: false,
      reason: 'error',
      message: formatFirebaseError(err),
    };
  }
}

function normalizeStockStatus(status: unknown, stockCount?: number): StockStatus {
  if (status === 'out_of_stock' || status === 'low_stock' || status === 'in_stock') {
    return status;
  }
  if (typeof stockCount === 'number' && stockCount <= 0) {
    return 'out_of_stock';
  }
  return 'in_stock';
}

function sanitizeProductImages(imagesInput: unknown, fallbackImage?: string): string[] {
  const rawList = parseImageList(imagesInput);

  const seen = new Set<string>();
  const clean: string[] = [];
  for (const entry of rawList) {
    const val = sanitizeImageSource(entry, 150000, '');
    if (val && !seen.has(val)) {
      seen.add(val);
      clean.push(val);
    }
    if (clean.length >= 10) break;
  }

  const fallback = sanitizeImageSource(
    fallbackImage || 'images/jw-jacket-1.webp',
    150000,
    'images/jw-jacket-1.webp'
  );
  if (clean.length === 0 && fallback) {
    clean.push(fallback);
  }
  return clean;
}

function sanitizeVariantPrices(
  rawPrices: unknown,
  variants: string[]
): Record<string, number> {
  if (!rawPrices || typeof rawPrices !== 'object') return {};
  const map: Record<string, number> = {};
  const input = rawPrices as Record<string, unknown>;
  for (const variant of variants.slice(0, 20)) {
    if (!Object.prototype.hasOwnProperty.call(input, variant)) continue;
    const raw = input[variant];
    if (raw === '' || raw === null || raw === undefined) continue;
    const num = Number(raw);
    if (Number.isFinite(num) && num >= 0) {
      map[variant] = Math.min(10000000, Math.round(num * 100) / 100);
    }
  }
  return map;
}

function sanitizeProductPayload(input: Partial<Product> & { id: string }, docId: string): Product {
  const category = input.category === 'watches' ? 'watches' : 'jackets';
  const categoryLabel =
    clampString(input.categoryLabel, 40) || (category === 'watches' ? 'Watch' : 'Jacket');
  const parsedPrice = Number(input.price);
  const price = Number.isFinite(parsedPrice)
    ? Math.min(10000000, Math.max(0, Math.round(parsedPrice * 100) / 100))
    : 0;
  const parsedCount = Number(input.stockCount);
  const stockCount = Number.isFinite(parsedCount)
    ? Math.min(100000, Math.max(0, Math.floor(parsedCount)))
    : 12;
  const stockStatus = normalizeStockStatus(input.stockStatus, stockCount);

  const variants = (Array.isArray(input.variants) ? input.variants : [])
    .map((v) => clampString(v, 60))
    .filter(Boolean)
    .slice(0, 20);
  if (variants.length === 0) {
    variants.push(category === 'watches' ? 'Standard Strap' : 'Standard');
  }

  const variantPrices = sanitizeVariantPrices(input.variantPrices, variants);

  const highlights = (Array.isArray(input.highlights) ? input.highlights : [])
    .map((h) => clampString(h, 200))
    .filter(Boolean)
    .slice(0, 15);

  const parsedSort = Number(input.sortOrder);
  const sortOrder = Number.isFinite(parsedSort)
    ? Math.min(100000, Math.max(0, Math.floor(parsedSort)))
    : 0;

  const images = sanitizeProductImages(input.images, input.image);
  const primaryImage = images[0] || 'images/jw-jacket-1.webp';

  return {
    id: clampString(docId || input.id, 80),
    category,
    categoryLabel,
    badge: clampString(input.badge || '', 40),
    name: clampString(input.name || '', 120),
    subtitle: clampString(input.subtitle || '', 180),
    price,
    variantPrices,
    stockStatus,
    stockCount,
    image: primaryImage,
    images,
    variants,
    variantLabel:
      clampString(input.variantLabel, 60) ||
      (category === 'watches' ? 'Select Strap' : 'Select Size'),
    description: clampString(input.description || '', 1500),
    highlights,
    sortOrder,
  };
}

function mapProductDoc(docId: string, rawData: unknown): Product {
  const data = rawData as Partial<Product> & {
    createdAt?: { toMillis?: () => number };
  };
  const createdMillis =
    data.createdAt && typeof data.createdAt.toMillis === 'function'
      ? data.createdAt.toMillis()
      : 0;
  const images = sanitizeProductImages(data.images, data.image);
  const variants =
    Array.isArray(data.variants) && data.variants.length > 0 ? data.variants : ['Standard'];
  return {
    id: data.id || docId,
    category: data.category === 'watches' ? 'watches' : 'jackets',
    categoryLabel: data.categoryLabel || (data.category === 'watches' ? 'Watch' : 'Jacket'),
    badge: data.badge || '',
    name: data.name || 'Untitled Piece',
    subtitle: data.subtitle || '',
    price: Number(data.price || 0),
    variantPrices: sanitizeVariantPrices(data.variantPrices, variants),
    stockStatus: normalizeStockStatus(data.stockStatus, data.stockCount),
    stockCount: typeof data.stockCount === 'number' ? data.stockCount : 12,
    image: images[0] || data.image || 'images/jw-jacket-1.webp',
    images,
    variants,
    variantLabel: data.variantLabel || 'Select Option',
    description: data.description || '',
    highlights: Array.isArray(data.highlights) ? data.highlights : [],
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
    createdMillis,
  };
}

export function subscribeCatalogProducts(
  onData: (products: Product[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const { db: firestore } = requireReady();
  return onSnapshot(
    collection(firestore, 'products'),
    (snapshot) => {
      const items: Product[] = [];
      snapshot.forEach((docSnap) => {
        items.push(mapProductDoc(docSnap.id, docSnap.data()));
      });
      items.sort((a, b) => {
        if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
        return (b.createdMillis || 0) - (a.createdMillis || 0);
      });
      onData(items);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function upsertProduct(
  productInput: Partial<Product> & { id: string },
  isNew = false
): Promise<Product> {
  const { db: firestore } = requireReady();
  const docId = clampString(productInput.id, 80);
  if (!docId) throw new Error('Product ID is required.');

  const clean = sanitizeProductPayload(productInput, docId);
  const productRef = doc(firestore, 'products', docId);

  if (isNew) {
    const existingSnap = await getDoc(productRef);
    if (existingSnap.exists()) {
      throw new Error('A product with this ID already exists.');
    }
    await setDoc(productRef, {
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    const { id: _immutableId, ...updatable } = clean;
    await updateDoc(productRef, {
      ...updatable,
      updatedAt: serverTimestamp(),
    });
  }
  return clean;
}

export async function updateProductFields(
  productId: string,
  patch: Partial<Pick<Product, 'price' | 'stockCount' | 'stockStatus'>>
): Promise<void> {
  const { db: firestore } = requireReady();
  const cleanId = clampString(productId, 80);
  if (!cleanId) throw new Error('Product ID is required.');

  const updatePayload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if ('price' in patch) {
    const parsedPrice = Number(patch.price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      throw new Error('Price must be 0 or greater.');
    }
    updatePayload.price = Math.min(10000000, Math.round(parsedPrice * 100) / 100);
  }
  if ('stockCount' in patch) {
    const parsedCount = Number(patch.stockCount);
    if (!Number.isFinite(parsedCount) || parsedCount < 0) {
      throw new Error('Stock quantity must be 0 or greater.');
    }
    updatePayload.stockCount = Math.min(100000, Math.floor(parsedCount));
  }
  if ('stockStatus' in patch) {
    updatePayload.stockStatus = normalizeStockStatus(
      patch.stockStatus,
      updatePayload.stockCount as number | undefined
    );
  }

  await updateDoc(doc(firestore, 'products', cleanId), updatePayload);
}

export async function deleteProduct(productId: string): Promise<void> {
  const { db: firestore } = requireReady();
  const cleanId = clampString(productId, 80);
  if (!cleanId) throw new Error('Product ID is required.');
  await deleteDoc(doc(firestore, 'products', cleanId));
}

export async function seedDefaultProducts(defaultProducts: Product[]): Promise<number> {
  const { db: firestore } = requireReady();
  let imported = 0;

  for (let i = 0; i < defaultProducts.length; i += 1) {
    const item = defaultProducts[i];
    const cleanId = clampString(item.id, 80);
    if (!cleanId) continue;

    const ref = doc(firestore, 'products', cleanId);
    const existing = await getDoc(ref);
    if (existing.exists()) continue;

    const clean = sanitizeProductPayload(
      {
        ...item,
        stockStatus: item.stockStatus || 'in_stock',
        stockCount: typeof item.stockCount === 'number' ? item.stockCount : 12,
        sortOrder: i + 1,
      },
      cleanId
    );
    await setDoc(ref, {
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    imported += 1;
  }

  return imported;
}

export async function saveProductOrder(orderedIds: string[]): Promise<void> {
  const { db: firestore } = requireReady();
  const cleanIds = orderedIds.map((id) => clampString(id, 80)).filter(Boolean);
  for (let offset = 0; offset < cleanIds.length; offset += 450) {
    const batch = writeBatch(firestore);
    const slice = cleanIds.slice(offset, offset + 450);
    slice.forEach((id, idx) => {
      batch.update(doc(firestore, 'products', id), {
        sortOrder: offset + idx + 1,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  }
}

export function subscribeAllOrders(
  onData: (orders: OrderRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const { db: firestore } = requireReady();
  return onSnapshot(
    collection(firestore, 'orders'),
    (snapshot) => {
      const orders: OrderRecord[] = [];
      snapshot.forEach((docSnap) => {
        orders.push(mapOrderDoc(docSnap.id, docSnap.data()));
      });
      orders.sort((a, b) => b.createdMillis - a.createdMillis);
      onData(orders);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const { db: firestore } = requireReady();
  const cleanId = clampString(orderId, 120);
  if (!cleanId) throw new Error('Order ID is required.');
  await updateDoc(doc(firestore, 'orders', cleanId), { status });
}

export async function updateOrderPaymentStatus(
  orderId: string,
  paymentStatus: PaymentStatus
): Promise<void> {
  const { db: firestore } = requireReady();
  const cleanId = clampString(orderId, 120);
  if (!cleanId) throw new Error('Order ID is required.');
  const allowed: PaymentStatus[] = [
    'pending_verification',
    'paid',
    'cod_pending',
    'failed',
    'refunded',
  ];
  if (!allowed.includes(paymentStatus)) {
    throw new Error('Invalid payment status.');
  }
  await updateDoc(doc(firestore, 'orders', cleanId), { paymentStatus });
}

function sanitizeHeroCategory(cat: unknown): HeroCategory {
  return cat === 'all' || cat === 'jackets' || cat === 'watches' ? cat : 'jackets';
}

function sanitizeHeroSlide(raw: Partial<HeroSlide>, index: number): HeroSlide {
  return {
    id: clampString(raw.id, 60) || `hero-${index + 1}`,
    eyebrow: clampString(raw.eyebrow || '', 80),
    titleLine1: clampString(raw.titleLine1, 100) || 'Architectural Jackets.',
    titleLine2: clampString(raw.titleLine2 || '', 100),
    subtitle: clampString(raw.subtitle || '', 400),
    image: sanitizeImageSource(raw.image, 260000, 'images/jw-hero-banner.webp'),
    imageAlt: clampString(raw.imageAlt || '', 250),
    primaryCtaLabel: clampString(raw.primaryCtaLabel, 50) || 'Shop Jackets',
    primaryCtaCategory: sanitizeHeroCategory(raw.primaryCtaCategory),
    secondaryCtaLabel: clampString(raw.secondaryCtaLabel || '', 50),
    secondaryCtaCategory: sanitizeHeroCategory(raw.secondaryCtaCategory || 'watches'),
  };
}

function normalizeHeroContent(raw: Partial<HeroContent>): HeroContent {
  const hasBannersField = Array.isArray(raw.banners) && raw.banners.length > 0;
  const fallbackSlide2: Partial<HeroSlide> = {
    id: 'hero-2',
    eyebrow: 'Release 02 · Heritage Tailoring',
    titleLine1: 'Cashmere Wool.',
    titleLine2: 'Rose-Bronze Craft.',
    subtitle:
      'Double-faced camel overcoats tailored for crisp mornings, paired with sapphire-crystal mechanical chronographs.',
    image: 'images/jw-hero-banner-2.webp',
    imageAlt:
      'Tailored camel virgin wool overcoat draped beside a rose-bronze mechanical chronograph watch on limestone',
    primaryCtaLabel: 'Explore Watches',
    primaryCtaCategory: 'watches',
    secondaryCtaLabel: 'Shop Jackets',
    secondaryCtaCategory: 'jackets',
  };
  const slidesInput = hasBannersField
    ? (raw.banners as HeroSlide[]).slice(0, 8)
    : [raw, fallbackSlide2];
  const banners = slidesInput.map((slide, idx) => sanitizeHeroSlide(slide, idx));
  const primary = banners[0];
  const rawSeconds = Number(raw.autoRotateSeconds);
  const autoRotateSeconds = Number.isFinite(rawSeconds)
    ? Math.min(30, Math.max(0, Math.round(rawSeconds)))
    : 4;

  return {
    eyebrow: primary.eyebrow,
    titleLine1: primary.titleLine1,
    titleLine2: primary.titleLine2,
    subtitle: primary.subtitle,
    image: primary.image,
    imageAlt: primary.imageAlt,
    primaryCtaLabel: primary.primaryCtaLabel,
    primaryCtaCategory: primary.primaryCtaCategory,
    secondaryCtaLabel: primary.secondaryCtaLabel,
    secondaryCtaCategory: primary.secondaryCtaCategory,
    autoRotateSeconds,
    banners,
  };
}

export function subscribeHeroContent(
  onData: (hero: HeroContent | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const { db: firestore } = requireReady();
  return onSnapshot(
    doc(firestore, 'siteContent', 'hero'),
    (snap) => {
      onData(snap.exists() ? normalizeHeroContent(snap.data() as Partial<HeroContent>) : null);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function saveHeroContent(heroInput: HeroContent): Promise<HeroContent> {
  const { db: firestore } = requireReady();
  const payload = normalizeHeroContent(heroInput);
  if (JSON.stringify(payload).length > 900000) {
    throw new Error(
      'Combined hero banner data exceeds Firestore size limits. Use image URLs/presets or fewer large uploaded photos.'
    );
  }
  await setDoc(doc(firestore, 'siteContent', 'hero'), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
  return payload;
}

export async function resetHeroContent(): Promise<void> {
  const { db: firestore } = requireReady();
  await deleteDoc(doc(firestore, 'siteContent', 'hero'));
}

function sanitizeHexColor(value: unknown): string {
  const clean = String(value ?? '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(clean) ? clean : '';
}

export function subscribeAnnouncementContent(
  onData: (announcement: AnnouncementContent | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const { db: firestore } = requireReady();
  return onSnapshot(
    doc(firestore, 'siteContent', 'announcement'),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const raw = snap.data() as Partial<AnnouncementContent>;
      onData({
        text: clampString(raw.text || '', 180),
        backgroundColor: sanitizeHexColor(raw.backgroundColor),
        textColor: sanitizeHexColor(raw.textColor),
        visible: raw.visible !== false,
      });
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function saveAnnouncementContent(
  input: AnnouncementContent
): Promise<AnnouncementContent> {
  const { db: firestore } = requireReady();
  const cleanText =
    clampString(input.text || '', 180) ||
    'Complimentary express shipping on orders over ₹15,000 · Jackets & Horology';
  if (input.visible !== false && !clampString(input.text || '', 180)) {
    throw new Error('Announcement text cannot be empty.');
  }
  const payload: AnnouncementContent = {
    text: cleanText,
    backgroundColor: sanitizeHexColor(input.backgroundColor),
    textColor: sanitizeHexColor(input.textColor),
    visible: input.visible !== false,
  };
  await setDoc(doc(firestore, 'siteContent', 'announcement'), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
  return payload;
}

export async function resetAnnouncementContent(): Promise<void> {
  const { db: firestore } = requireReady();
  await deleteDoc(doc(firestore, 'siteContent', 'announcement'));
}

export function subscribePaymentSettings(
  onData: (settings: PaymentSettings | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const { db: firestore } = requireReady();
  return onSnapshot(
    doc(firestore, 'siteContent', 'payment'),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(sanitizePaymentSettings(snap.data() as Partial<PaymentSettings>));
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function savePaymentSettings(
  input: PaymentSettings
): Promise<PaymentSettings> {
  const { db: firestore } = requireReady();
  const rawUpiId = clampString(input.upiId || '', 120);
  if (input.upiEnabled && !rawUpiId) {
    throw new Error('Enter a valid UPI ID (e.g. yourname@okicici) before enabling UPI payments.');
  }
  if (rawUpiId && !isValidUpiId(rawUpiId)) {
    throw new Error('Please enter a valid UPI ID format (e.g. yourstore@upi or name@okhdfcbank).');
  }
  if (!input.upiEnabled && !input.codEnabled) {
    throw new Error('At least one payment method (UPI or Cash on Delivery) must stay enabled.');
  }
  const payload = sanitizePaymentSettings({
    ...input,
    upiId: rawUpiId,
    upiPayeeName: clampString(input.upiPayeeName || '', 80) || DEFAULT_PAYMENT_SETTINGS.upiPayeeName,
  });
  await setDoc(doc(firestore, 'siteContent', 'payment'), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
  return payload;
}

export async function resetPaymentSettings(): Promise<void> {
  const { db: firestore } = requireReady();
  await deleteDoc(doc(firestore, 'siteContent', 'payment'));
}

export async function subscribeNewsletter(email: string): Promise<string> {
  const { db: firestore } = requireReady();
  const normalized = clampString(email, 200).toLowerCase();
  if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(normalized)) {
    throw new Error('Please enter a valid email address.');
  }
  await addDoc(collection(firestore, 'newsletter'), {
    email: normalized,
    createdAt: serverTimestamp(),
  });
  return normalized;
}

export type MediaFolder = 'products' | 'hero' | 'avatars';

export interface UploadMediaOptions {
  maxWidth?: number;
  quality?: number;
  fallbackMaxWidth?: number;
  fallbackMaxBytes?: number;
}

/**
 * Resize an image to WebP and upload it to the Cloudflare Pages / R2 endpoint (`/api/upload`).
 * Falls back to compressed base64 data URIs when running without the R2 endpoint (e.g. local Vite dev
 * or before the `JW_MEDIA` R2 binding is connected in Cloudflare Pages).
 */
export async function uploadMediaImage(
  folder: MediaFolder,
  file: File,
  options: UploadMediaOptions = {}
): Promise<{ src: string; storage: 'r2' | 'inline' }> {
  const { auth: firebaseAuth } = requireReady();
  const activeUser = firebaseAuth.currentUser;
  if (!activeUser) {
    throw new Error('Please sign in before uploading images.');
  }

  const maxWidth = options.maxWidth ?? (folder === 'avatars' ? 512 : 1400);
  const quality = options.quality ?? 0.84;
  const fallbackMaxWidth = options.fallbackMaxWidth ?? (folder === 'avatars' ? 360 : 900);
  const fallbackMaxBytes = options.fallbackMaxBytes ?? (folder === 'avatars' ? 90000 : 120000);

  const blob = await resizeImageToBlob(file, maxWidth, quality);
  const endpoint = import.meta.env.VITE_MEDIA_UPLOAD_URL || '/api/upload';

  try {
    const idToken = await activeUser.getIdToken();
    const formData = new FormData();
    const ext = blob.type === 'image/jpeg' ? 'jpg' : 'webp';
    formData.append('folder', folder);
    formData.append('file', new File([blob], `upload.${ext}`, { type: blob.type }));

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${idToken}` },
      body: formData,
    });

    const contentType = res.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const body = isJson
      ? ((await res.json().catch(() => null)) as {
          url?: string;
          error?: string;
          code?: string;
        } | null)
      : null;

    if (res.ok && body?.url && body.url.startsWith('https://')) {
      return { src: body.url, storage: 'r2' };
    }

    if (res.status === 400 || res.status === 401 || res.status === 403) {
      throw new Error(body?.error || 'Image upload was rejected.');
    }

    // Fallback for local dev (`http://` origin) or when `/api/upload` / R2 binding isn't mounted yet
    const fallbackSrc = await compressImageFile(file, fallbackMaxWidth, fallbackMaxBytes);
    return { src: fallbackSrc, storage: 'inline' };
  } catch (err) {
    const isNetworkError =
      err instanceof TypeError ||
      (err instanceof Error && /failed to fetch|networkerror|load failed/i.test(err.message));
    if (!isNetworkError) {
      throw err;
    }
    const fallbackSrc = await compressImageFile(file, fallbackMaxWidth, fallbackMaxBytes);
    return { src: fallbackSrc, storage: 'inline' };
  }
}
