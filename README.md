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
- `functions/` — Cloudflare Pages Functions (`/api/upload` & `/media/*`) for authenticated Cloudflare R2 image uploads
- `src/types.ts` — TypeScript models for products, orders, hero banner, and cart
- `src/lib/firebaseConfig.ts` & `src/lib/firebase.ts` — Firebase Auth & Cloud Firestore integration (`jwpremium-67b0b`)
- `src/context/StoreContext.tsx` — App state, routing (`#/`, `#/login`, `#/admin`), cart/wishlist sync, and theme toggle
- `src/components/` — Storefront sections, product cards, Quick View, Cart drawer, Checkout, Search, and Wishlist dialogs
- `src/pages/AccountPage.tsx` — Sign In, Create Account, Google Sign-In, Password Reset, and Order History
- `src/pages/AdminPage.tsx` — Live Inventory CRUD, Orders management, Display Ordering, Hero Banner CMS, and Announcement Bar
- `firestore.rules` — Owner-strict & admin-gated Cloud Firestore security rules

## Cloudflare R2 Media Uploads (Optional CDN Setup)
On Cloudflare Pages, device image uploads automatically use `/api/upload` (storing WebP files in R2 and saving `https://` URLs in Firestore) when configured, and fall back to compressed inline WebP data URIs if not yet bound:
1. Create an R2 bucket (e.g. `jwpremium-media`) in the Cloudflare Dashboard.
2. Under **Workers & Pages → Settings → Bindings**, bind the bucket with variable name **`JW_MEDIA`**.
3. Under **Environment variables**, set **`FIREBASE_PROJECT_ID`** to `jwpremium-67b0b` (and optionally **`PUBLIC_MEDIA_BASE_URL`** if you attach a custom R2 domain like `https://media.yourdomain.com`).
