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
- `public/images/` — Optimized WebP product and editorial photos (`jw-*.webp`)
- `functions/` — Cloudflare Pages Functions (`/api/orders`, `/api/upload`, & `/media/*`) for trusted server-side checkout and authenticated Cloudflare R2 image uploads
- `src/types.ts` — TypeScript models for products, orders, hero banner, and cart
- `src/lib/firebaseConfig.ts` & `src/lib/firebase.ts` — Firebase Auth & Cloud Firestore integration (`jwpremium-67b0b`)
- `src/context/StoreContext.tsx` — App state, routing (`#/`, `#/login`, `#/admin`), cart/wishlist sync, and theme toggle
- `src/components/` — Storefront sections, product cards, Quick View, Cart drawer, Checkout, Search, and Wishlist dialogs
- `src/pages/AccountPage.tsx` — Sign In, Create Account, Google Sign-In, Password Reset, and Order History
- `src/pages/AdminPage.tsx` — Live Inventory CRUD, Orders management, Display Ordering, Hero Banner CMS, and Announcement Bar
- `firestore.rules` — Owner-strict & admin-gated Cloud Firestore security rules (denies direct client `orders` creates and `products` stock edits)

## Cloudflare Pages Setup (Checkout API & R2 Media Uploads)
On Cloudflare Pages:
1. **Server-side Checkout (`/api/orders`)**: In Firebase Console (**Project Settings → Service accounts → Generate new private key**), download a service account JSON, then add it as an encrypted secret named **`FIREBASE_SERVICE_ACCOUNT_JSON`** under Cloudflare **Workers & Pages → Settings → Environment variables** (and set **`FIREBASE_PROJECT_ID`** to `jwpremium-67b0b`).
2. **R2 Media Uploads (`/api/upload` & `/media/*`, optional)**: Create an R2 bucket (e.g. `jwpremium-media`), bind it under **Workers & Pages → Settings → Bindings** with variable name **`JW_MEDIA`**, and optionally set **`PUBLIC_MEDIA_BASE_URL`** if you attach a custom R2 domain. Without `JW_MEDIA`, image uploads automatically fall back to compressed inline WebP data URIs.
