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
  collection,
  addDoc,
  query,
  where,
  getDocs,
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
  formatError: formatFirebaseError,
};

window.dispatchEvent(new CustomEvent('jw:firebase-ready'));
