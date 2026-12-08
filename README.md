# J&W Website — Simple Guide (No Coding Needed)

## 1. How to Preview Your Website
- Double-click **`index.html`** in this folder to open it in your browser (Chrome, Firefox, Safari, or Edge).
- Everything works out of the box: category filters (`All`, `Jackets`, `Watches`), price sorting, product Quick View with sizes/straps, Search, Wishlist, and the Shopping Bag drawer.
- The **Sign in** page is a front-end preview only; authentication is not connected.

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
