import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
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
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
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
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

const configured =
  typeof window.isJWFirebaseConfigured === 'function' &&
  window.isJWFirebaseConfigured();

let app = null;
let auth = null;
let db = null;
let currentUser = null;
let authResolved = !configured;

const authListeners = new Set();

if (configured) {
  app = initializeApp(window.JW_FIREBASE_CONFIG);
  auth = getAuth(app);
  db = getFirestore(app);

  onAuthStateChanged(auth, (user) => {
    currentUser = user || null;
    authResolved = true;
    for (const cb of authListeners) {
      try {
        cb(currentUser);
      } catch (err) {
        console.error('Auth listener error:', err);
      }
    }
    window.dispatchEvent(
      new CustomEvent('jw:auth-changed', { detail: { user: currentUser } })
    );
  });
}

function formatFirebaseError(error) {
  const code = error?.code || '';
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
      return 'Firestore permission denied. Make sure you published firestore.rules in Firebase Console.';
    default:
      return error?.message || 'Something went wrong. Please try again.';
  }
}

function requireConfigured() {
  if (!configured || !auth || !db) {
    throw new Error(
      'Firebase is not configured yet. Paste your firebaseConfig keys into js/jw-firebase-config.js.'
    );
  }
}

function clampString(value, maxLen) {
  return String(value || '').trim().slice(0, maxLen);
}

function sanitizeCart(cart) {
  if (!Array.isArray(cart)) return [];
  return cart
    .slice(0, 50)
    .filter((entry) => entry && typeof entry.id === 'string' && Number(entry.qty) > 0)
    .map((entry) => ({
      id: clampString(entry.id, 80),
      variant: clampString(entry.variant || 'Standard', 60),
      qty: Math.min(99, Math.max(1, Math.floor(Number(entry.qty)))),
    }));
}

function sanitizeWishlist(wishlist) {
  if (!Array.isArray(wishlist)) return [];
  return [...new Set(wishlist.filter((id) => typeof id === 'string' && id.trim()))].slice(
    0,
    100
  );
}

function mergeCarts(remoteCart, localCart) {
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

function mergeWishlists(remoteWishlist, localWishlist) {
  return sanitizeWishlist([...(remoteWishlist || []), ...(localWishlist || [])]);
}

async function ensureUserDoc(user, initialCart = [], initialWishlist = []) {
  requireConfigured();
  const userRef = doc(db, 'users', user.uid);
  const snap = await getDoc(userRef);

  const displayName = clampString(
    user.displayName || (user.email ? user.email.split('@')[0] : 'Member'),
    120
  );
  const email = clampString(user.email || '', 200);

  if (!snap.exists()) {
    const payload = {
      uid: user.uid,
      displayName,
      email,
      cart: sanitizeCart(initialCart),
      wishlist: sanitizeWishlist(initialWishlist),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, payload);
    return payload;
  }

  const existing = snap.data();
  const mergedCart = mergeCarts(existing.cart, initialCart);
  const mergedWishlist = mergeWishlists(existing.wishlist, initialWishlist);

  const needsMerge =
    JSON.stringify(mergedCart) !== JSON.stringify(sanitizeCart(existing.cart)) ||
    JSON.stringify(mergedWishlist) !== JSON.stringify(sanitizeWishlist(existing.wishlist)) ||
    (displayName && existing.displayName !== displayName);

  if (needsMerge) {
    await updateDoc(userRef, {
      displayName: displayName || existing.displayName || 'Member',
      email: email || existing.email || '',
      cart: mergedCart,
      wishlist: mergedWishlist,
      updatedAt: serverTimestamp(),
    });
  }

  return {
    ...existing,
    displayName: displayName || existing.displayName,
    email: email || existing.email,
    cart: mergedCart,
    wishlist: mergedWishlist,
  };
}

async function saveUserCart(uid, cart) {
  requireConfigured();
  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, {
    cart: sanitizeCart(cart),
    updatedAt: serverTimestamp(),
  });
}

async function saveUserWishlist(uid, wishlist) {
  requireConfigured();
  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, {
    wishlist: sanitizeWishlist(wishlist),
    updatedAt: serverTimestamp(),
  });
}

async function signInEmail(email, password) {
  requireConfigured();
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  await ensureUserDoc(cred.user);
  return cred.user;
}

async function signUpEmail(name, email, password) {
  requireConfigured();
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = clampString(name, 120);
  if (cleanName) {
    await updateProfile(cred.user, { displayName: cleanName });
  }
  await ensureUserDoc(cred.user);
  return cred.user;
}

async function signInGoogle() {
  requireConfigured();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  await ensureUserDoc(cred.user);
  return cred.user;
}

async function resetPassword(email) {
  requireConfigured();
  await sendPasswordResetEmail(auth, email.trim());
}

async function logout() {
  requireConfigured();
  await signOut(auth);
}

async function createOrder(user, { shippingAddress, items, subtotal }) {
  requireConfigured();
  if (!user) throw new Error('You must be signed in to place an order.');

  const cleanAddress = {
    fullName: clampString(shippingAddress.fullName, 120),
    phone: clampString(shippingAddress.phone, 30),
    street: clampString(shippingAddress.street, 250),
    city: clampString(shippingAddress.city, 100),
    state: clampString(shippingAddress.state, 100),
    postalCode: clampString(shippingAddress.postalCode, 20),
  };

  const orderDoc = {
    userId: user.uid,
    customerName: clampString(user.displayName || cleanAddress.fullName, 120),
    customerEmail: clampString(user.email || '', 200),
    shippingAddress: cleanAddress,
    items: items.slice(0, 50).map((item) => ({
      id: clampString(item.id, 80),
      name: clampString(item.name, 120),
      variant: clampString(item.variant, 60),
      qty: Math.max(1, Math.floor(Number(item.qty))),
      unitPrice: Number(item.unitPrice),
    })),
    subtotal: Number(subtotal),
    currency: 'INR',
    status: 'placed',
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, 'orders'), orderDoc);
  await saveUserCart(user.uid, []);
  return docRef.id;
}

async function getUserOrders(uid) {
  requireConfigured();
  const q = query(collection(db, 'orders'), where('userId', '==', uid));
  const snapshot = await getDocs(q);
  const orders = [];
  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    const createdMillis =
      data.createdAt && typeof data.createdAt.toMillis === 'function'
        ? data.createdAt.toMillis()
        : 0;
    orders.push({ id: docSnap.id, ...data, createdMillis });
  });
  orders.sort((a, b) => b.createdMillis - a.createdMillis);
  return orders;
}

async function getAdminAccessStatus(uid) {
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
    if (err?.code === 'permission-denied') {
      return { isAdmin: false, reason: 'rules-not-published' };
    }
    return {
      isAdmin: false,
      reason: 'error',
      message: formatFirebaseError(err),
    };
  }
}

async function checkIsAdmin(uid) {
  const result = await getAdminAccessStatus(uid);
  return result.isAdmin;
}

function normalizeStockStatus(status, stockCount) {
  if (status === 'out_of_stock' || status === 'low_stock' || status === 'in_stock') {
    return status;
  }
  if (typeof stockCount === 'number' && stockCount <= 0) {
    return 'out_of_stock';
  }
  return 'in_stock';
}

function sanitizeImageSource(value, maxLen = 150000, fallback = '') {
  const clean = String(value || '').trim();
  if (!clean) return fallback;
  if (clean.startsWith('data:')) {
    if (!/^data:image\/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$/i.test(clean)) {
      return fallback;
    }
    return clean.length <= maxLen ? clean : fallback;
  }
  return clean.slice(0, Math.min(500, maxLen));
}

function sanitizeProductImages(imagesInput, fallbackImage) {
  const rawList = Array.isArray(imagesInput)
    ? imagesInput
    : String(imagesInput || '')
        .split(/[\n,]/)
        .map((s) => s.trim());

  const seen = new Set();
  const clean = [];
  for (const entry of rawList) {
    const val = sanitizeImageSource(entry, 150000, '');
    if (val && !seen.has(val)) {
      seen.add(val);
      clean.push(val);
    }
    if (clean.length >= 10) break;
  }

  const fallback = sanitizeImageSource(fallbackImage || 'images/jw-jacket-1.jpg', 150000, 'images/jw-jacket-1.jpg');
  if (clean.length === 0 && fallback) {
    clean.push(fallback);
  }
  return clean;
}

function sanitizeProductPayload(input, docId) {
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

  const variantsRaw = Array.isArray(input.variants)
    ? input.variants
    : String(input.variants || '')
        .split(',')
        .map((v) => v.trim());
  const variants = variantsRaw
    .map((v) => clampString(v, 60))
    .filter(Boolean)
    .slice(0, 20);
  if (variants.length === 0) {
    variants.push(category === 'watches' ? 'Standard Strap' : 'Standard');
  }

  const highlightsRaw = Array.isArray(input.highlights)
    ? input.highlights
    : String(input.highlights || '')
        .split('\n')
        .map((h) => h.trim());
  const highlights = highlightsRaw
    .map((h) => clampString(h, 200))
    .filter(Boolean)
    .slice(0, 15);

  const parsedSort = Number(input.sortOrder);
  const sortOrder = Number.isFinite(parsedSort)
    ? Math.min(100000, Math.max(0, Math.floor(parsedSort)))
    : 0;

  const images = sanitizeProductImages(input.images, input.image);
  const primaryImage = images[0] || 'images/jw-jacket-1.jpg';

  return {
    id: clampString(docId || input.id, 80),
    category,
    categoryLabel,
    badge: clampString(input.badge || '', 40),
    name: clampString(input.name, 120),
    subtitle: clampString(input.subtitle || '', 180),
    price,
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

function mapProductSnapshot(snapshot) {
  const items = [];
  snapshot.forEach((docSnap) => {
    const data = docSnap.data() || {};
    const createdMillis =
      data.createdAt && typeof data.createdAt.toMillis === 'function'
        ? data.createdAt.toMillis()
        : 0;
    const images = sanitizeProductImages(data.images, data.image);
    items.push({
      ...data,
      id: data.id || docSnap.id,
      image: images[0] || data.image || 'images/jw-jacket-1.jpg',
      images,
      stockStatus: normalizeStockStatus(data.stockStatus, data.stockCount),
      stockCount: typeof data.stockCount === 'number' ? data.stockCount : 12,
      sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
      createdMillis,
    });
  });
  items.sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return b.createdMillis - a.createdMillis;
  });
  return items;
}

async function getCatalogProducts() {
  requireConfigured();
  const snapshot = await getDocs(collection(db, 'products'));
  return mapProductSnapshot(snapshot);
}

function subscribeCatalogProducts(onData, onError) {
  requireConfigured();
  return onSnapshot(
    collection(db, 'products'),
    (snapshot) => {
      onData(mapProductSnapshot(snapshot));
    },
    (err) => {
      if (typeof onError === 'function') onError(err);
    }
  );
}

async function upsertProduct(productInput, isNew = false) {
  requireConfigured();
  const docId = clampString(productInput.id, 80);
  if (!docId) throw new Error('Product ID is required.');

  const clean = sanitizeProductPayload(productInput, docId);
  const productRef = doc(db, 'products', docId);

  if (isNew) {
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

async function updateProductFields(productId, patch) {
  requireConfigured();
  const cleanId = clampString(productId, 80);
  if (!cleanId) throw new Error('Product ID is required.');

  const updatePayload = { updatedAt: serverTimestamp() };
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
    updatePayload.stockStatus = normalizeStockStatus(patch.stockStatus, updatePayload.stockCount);
  }

  await updateDoc(doc(db, 'products', cleanId), updatePayload);
}

async function deleteProduct(productId) {
  requireConfigured();
  const cleanId = clampString(productId, 80);
  if (!cleanId) throw new Error('Product ID is required.');
  await deleteDoc(doc(db, 'products', cleanId));
}

async function seedDefaultProducts(defaultProducts) {
  requireConfigured();
  if (!Array.isArray(defaultProducts) || defaultProducts.length === 0) return 0;

  let imported = 0;
  for (let i = 0; i < defaultProducts.length; i += 1) {
    const item = defaultProducts[i];
    const cleanId = clampString(item.id, 80);
    if (!cleanId) continue;

    const ref = doc(db, 'products', cleanId);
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

function subscribeAllOrders(onData, onError) {
  requireConfigured();
  return onSnapshot(
    collection(db, 'orders'),
    (snapshot) => {
      const orders = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() || {};
        const createdMillis =
          data.createdAt && typeof data.createdAt.toMillis === 'function'
            ? data.createdAt.toMillis()
            : 0;
        orders.push({ id: docSnap.id, ...data, createdMillis });
      });
      orders.sort((a, b) => b.createdMillis - a.createdMillis);
      onData(orders);
    },
    (err) => {
      if (typeof onError === 'function') onError(err);
    }
  );
}

async function updateOrderStatus(orderId, status) {
  requireConfigured();
  const cleanId = clampString(orderId, 120);
  const allowed = ['placed', 'processing', 'shipped', 'delivered', 'cancelled'];
  if (!cleanId) throw new Error('Order ID is required.');
  if (!allowed.includes(status)) throw new Error('Invalid order status.');
  await updateDoc(doc(db, 'orders', cleanId), { status });
}

async function saveProductOrder(orderedIds) {
  requireConfigured();
  if (!Array.isArray(orderedIds) || orderedIds.length === 0) return;

  const cleanIds = orderedIds.map((id) => clampString(id, 80)).filter(Boolean);
  for (let offset = 0; offset < cleanIds.length; offset += 450) {
    const batch = writeBatch(db);
    const slice = cleanIds.slice(offset, offset + 450);
    slice.forEach((id, idx) => {
      batch.update(doc(db, 'products', id), {
        sortOrder: offset + idx + 1,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  }
}

function sanitizeHeroCategory(cat) {
  return cat === 'all' || cat === 'jackets' || cat === 'watches' ? cat : 'jackets';
}

function subscribeHeroContent(onData, onError) {
  requireConfigured();
  return onSnapshot(
    doc(db, 'siteContent', 'hero'),
    (snap) => {
      onData(snap.exists() ? snap.data() : null);
    },
    (err) => {
      if (typeof onError === 'function') onError(err);
    }
  );
}

async function saveHeroContent(heroInput) {
  requireConfigured();
  const payload = {
    eyebrow: clampString(heroInput.eyebrow || '', 80),
    titleLine1: clampString(heroInput.titleLine1 || 'Tailored Outerwear.', 100),
    titleLine2: clampString(heroInput.titleLine2 || '', 100),
    subtitle: clampString(heroInput.subtitle || '', 400),
    image: sanitizeImageSource(heroInput.image, 260000, 'images/jw-hero-banner.jpg'),
    imageAlt: clampString(heroInput.imageAlt || '', 250),
    primaryCtaLabel: clampString(heroInput.primaryCtaLabel || 'Shop Jackets', 50),
    primaryCtaCategory: sanitizeHeroCategory(heroInput.primaryCtaCategory),
    secondaryCtaLabel: clampString(heroInput.secondaryCtaLabel || '', 50),
    secondaryCtaCategory: sanitizeHeroCategory(heroInput.secondaryCtaCategory || 'watches'),
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'siteContent', 'hero'), payload);
  return payload;
}

async function resetHeroContent() {
  requireConfigured();
  await deleteDoc(doc(db, 'siteContent', 'hero'));
}

function onAuthReady(callback) {
  authListeners.add(callback);
  if (authResolved) {
    callback(currentUser);
  }
  return () => authListeners.delete(callback);
}

window.JWFirebase = {
  isConfigured: () => configured,
  getCurrentUser: () => currentUser,
  onAuthChange: onAuthReady,
  signInEmail,
  signUpEmail,
  signInGoogle,
  resetPassword,
  logout,
  ensureUserDoc,
  saveUserCart,
  saveUserWishlist,
  createOrder,
  getUserOrders,
  subscribeAllOrders,
  updateOrderStatus,
  checkIsAdmin,
  getAdminAccessStatus,
  getCatalogProducts,
  subscribeCatalogProducts,
  upsertProduct,
  updateProductFields,
  saveProductOrder,
  deleteProduct,
  seedDefaultProducts,
  subscribeHeroContent,
  saveHeroContent,
  resetHeroContent,
  formatError: formatFirebaseError,
};

window.dispatchEvent(new CustomEvent('jw:firebase-ready'));
