# J&W Website — Simple Guide (No Coding Needed)

## 1. How to Preview Your Website
- Double-click **`index.html`** in this folder to open it in your browser (Chrome, Firefox, Safari, or Edge).
- Everything works out of the box: category filters (`All`, `Jackets`, `Watches`), price sorting, product Quick View with sizes/straps, Search, Wishlist, and the Shopping Bag drawer.
- To edit the **Sign in** page, use `login.html`, `css/jw-login.css`, and `js/jw-login.js`. It is a front-end preview only; authentication is not connected.

---

## 2. How to Replace Test Images With Your Real Product Photos
Every image currently used on the website lives inside the **`images/`** folder with clear names.  
When you finish taking your product photos, simply **save your new photo with the same filename** inside `images/` (replacing the test image):

### Banners & Categories
| Filename in `images/` | Where It Appears | Recommended Shape |
|---|---|---|
| `jw-hero-banner.jpg` | Top main hero banner | Wide landscape (16:9) |
| `jw-cat-jackets.jpg` | "Shop by Category — Jackets" card | Landscape (4:3) |
| `jw-cat-watches.jpg` | "Shop by Category — Watches" card | Landscape (4:3) |
| `jw-editorial-craft.jpg` | "The J&W Standard" craft section | Landscape (4:3) |

### Jackets
| Filename in `images/` | Product Name | Recommended Shape |
|---|---|---|
| `jw-jacket-1.jpg` | Noir Atelier Moto Jacket | Portrait (3:4) |
| `jw-jacket-2.jpg` | Savile Camel Wool Overcoat | Portrait (3:4) |
| `jw-jacket-3.jpg` | Highland Waxed Field Jacket | Portrait (3:4) |
| `jw-jacket-4.jpg` | Verona Espresso Suede Bomber | Portrait (3:4) |

### Watches
| Filename in `images/` | Product Name | Recommended Shape |
|---|---|---|
| `jw-watch-1.jpg` | Chrono-01 Steel Black | Portrait (3:4) |
| `jw-watch-2.jpg` | Aurelia Sunburst Dress Watch | Portrait (3:4) |
| `jw-watch-3.jpg` | Meridian Field GMT | Portrait (3:4) |
| `jw-watch-4.jpg` | Eclipse Gunmetal Automatic | Portrait (3:4) |

---

## 3. How to Change Product Names, Prices, or Add More Items
1. Open **`js/jw-products.js`** in any text editor (Notepad, VS Code, TextEdit).
2. Each product looks like a small labeled block (`name`, `subtitle`, `price`, `image`, `variants`, `description`).
3. Prices are displayed in Indian rupees (INR); edit the numeric prices in rupees, save the file, and refresh your browser.

## 4. How to Change Your Email / Store Details
Open **`index.html`** and search for `hello@jw-atelier.com` to replace it with your real business email.

---

## 5. How to Connect Your Free Firebase Backend (Auth + Firestore)

Your website already includes the code for **Email/Password Sign Up & Sign In**, **Google Sign-In**, **Password Reset**, **Cloud-Synced Bag & Wishlist**, and **Saved Orders & Order History**.

To activate it (takes ~5 minutes, no coding needed):

1. **Create a Free Firebase Project**
   - Go to **[console.firebase.google.com](https://console.firebase.google.com/)** and click **Create a project** (for example, `jwpremium-store`).
2. **Register Your Website & Paste Your Keys**
   - In your project overview, click the **Web (`</>`)** icon, name it `JWpremium`, and click **Register app**.
   - Copy the `firebaseConfig` values (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).
   - Open **`js/jw-firebase-config.js`** and replace each `PASTE_YOUR_...` placeholder with your values.
3. **Enable Login Methods & Authorize Your Domain**
   - In Firebase Console, go to **Build → Authentication → Sign-in method**.
   - Enable **Email/Password** and **Google**.
   - Go to **Authentication → Settings → Authorized domains** → click **Add domain** and add **`wajju67.github.io`** (plus `localhost` if testing locally).
4. **Create Cloud Firestore & Publish Security Rules**
   - Go to **Build → Firestore Database → Create database** (choose your nearest region, e.g., `asia-south1`, and start in production mode).
   - Open the **Rules** tab in Firestore, paste the contents of **`firestore.rules`**, and click **Publish**.
5. **Commit & Push to GitHub**
   - Push your updated files to GitHub (`JWpremium`), and your live site at `https://wajju67.github.io/JWpremium/` will now save real users, bags, wishlists, and orders!

