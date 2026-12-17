# J&W — Jackets & Horology (React + TypeScript + Firebase)

A clean, minimal modern eCommerce storefront built from scratch with **React 19**, **TypeScript**, **Vite**, modern layered **CSS (`light-dark()`)**, **Firebase Authentication**, and **Cloud Firestore**.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

This generates the static production bundle inside `dist/` (ready for **Cloudflare Pages / Workers** or **GitHub Pages**).

## Project Structure
- `public/images/` — Product and editorial photos (`jw-*.jpg`)
- `src/types.ts` — TypeScript models for products, orders, hero banner, and cart
- `src/lib/firebaseConfig.ts` & `src/lib/firebase.ts` — Firebase Auth & Cloud Firestore integration (`jwpremium-67b0b`)
- `src/context/StoreContext.tsx` — App state, routing (`#/`, `#/login`, `#/admin`), cart/wishlist sync, and theme toggle
- `src/components/` — Storefront sections, product cards, Quick View, Cart drawer, Checkout, Search, and Wishlist dialogs
- `src/pages/AccountPage.tsx` — Sign In, Create Account, Google Sign-In, Password Reset, and Order History
- `src/pages/AdminPage.tsx` — Live Inventory CRUD, Orders management, Display Ordering, and Hero Banner CMS
- `firestore.rules` — Owner-strict & admin-gated Cloud Firestore security rules
