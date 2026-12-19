import React, { useState } from 'react';
import { FREE_SHIPPING_THRESHOLD, PAIRINGS } from '../data/starterProducts';
import { useStore } from '../context/StoreContext';
import { formatFirebaseError, isConfigured, subscribeNewsletter } from '../lib/firebase';
import { formatINR } from '../lib/format';

export const TrustStrip: React.FC = () => {
  const { openPolicy } = useStore();

  return (
    <section className="trust-strip" aria-label="Store guarantees">
      <div className="container trust-grid">
        <button type="button" className="trust-item" onClick={() => openPolicy('shipping')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <rect x="1" y="3" width="15" height="13" />
            <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
            <circle cx="5.5" cy="18.5" r="2.5" />
            <circle cx="18.5" cy="18.5" r="2.5" />
          </svg>
          <div>
            <strong>Express Shipping</strong>
            Complimentary over {formatINR(FREE_SHIPPING_THRESHOLD)}
          </div>
        </button>

        <button type="button" className="trust-item" onClick={() => openPolicy('warranty')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <polyline points="12 7 12 12 15 15" />
          </svg>
          <div>
            <strong>2-Year Warranty</strong>
            Movement &amp; sapphire glass
          </div>
        </button>

        <button type="button" className="trust-item" onClick={() => openPolicy('materials')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <div>
            <strong>Verified Materials</strong>
            Full-grain hides &amp; 316L steel
          </div>
        </button>

        <button type="button" className="trust-item" onClick={() => openPolicy('returns')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
          <div>
            <strong>30-Day Returns</strong>
            Seamless size exchanges
          </div>
        </button>
      </div>
    </section>
  );
};

export const CategoryShowcase: React.FC = () => {
  const { jumpToCategory } = useStore();

  return (
    <section className="section-pad" aria-labelledby="categories-heading">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="kicker">Two Disciplines</span>
            <h2 id="categories-heading" className="section-heading">
              Shop by Category
            </h2>
          </div>
        </div>

        <div className="category-grid">
          <article className="category-card">
            <img
              src="images/jw-cat-jackets.webp"
              alt="Tailored J&W leather and wool jackets hanging on minimalist rack"
              width={1200}
              height={900}
              loading="lazy"
            />
            <div className="category-body">
              <div>
                <h3>Jackets</h3>
                <p>Leather moto, wool overcoats, waxed field &amp; suede bombers</p>
              </div>
              <span className="btn btn-light btn-sm" aria-hidden="true">
                Explore
              </span>
            </div>
            <button
              type="button"
              className="category-card-trigger"
              aria-label="Explore Jackets"
              onClick={() => jumpToCategory('jackets')}
            />
          </article>

          <article className="category-card">
            <img
              src="images/jw-cat-watches.webp"
              alt="J&W stainless steel chronograph and bronze dress watch on travertine"
              width={1200}
              height={900}
              loading="lazy"
            />
            <div className="category-body">
              <div>
                <h3>Watches</h3>
                <p>Automatic chronographs, dress timepieces &amp; titanium GMTs</p>
              </div>
              <span className="btn btn-light btn-sm" aria-hidden="true">
                Explore
              </span>
            </div>
            <button
              type="button"
              className="category-card-trigger"
              aria-label="Explore Watches"
              onClick={() => jumpToCategory('watches')}
            />
          </article>
        </div>
      </div>
    </section>
  );
};

export const CraftSection: React.FC = () => {
  const { jumpToCategory } = useStore();

  return (
    <section id="about" className="section-pad craft-band" aria-labelledby="craft-heading">
      <div className="container craft-grid">
        <div className="craft-media">
          <img
            src="images/jw-editorial-craft.webp"
            alt="Leather tailoring tools and precision mechanical watchmaking components on workbench"
            width={1200}
            height={900}
            loading="lazy"
          />
        </div>

        <div>
          <span className="kicker">The J&amp;W Standard</span>
          <h2 id="craft-heading" className="section-heading">
            Built to Age With Character
          </h2>
          <p className="section-lead">
            A great jacket softens to your shoulders over years of travel. A regulated watch
            marks every hour in between. J&amp;W brings both disciplines together in small batches.
          </p>

          <div className="craft-specs">
            <div className="craft-spec-item">
              <span className="craft-num">01</span>
              <h4>Full-Grain Outerwear</h4>
              <p>Vegetable-tanned hides, cashmere-blend wools, and weather-sealed waxed cotton.</p>
            </div>
            <div className="craft-spec-item">
              <span className="craft-num">02</span>
              <h4>Sapphire &amp; 316L Steel</h4>
              <p>Anti-reflective sapphire crystal, brushed stainless cases, and regulated movements.</p>
            </div>
            <div className="craft-spec-item">
              <span className="craft-num">03</span>
              <h4>Small Batch Runs</h4>
              <p>Each seasonal drop is inspected piece-by-piece before dispatch.</p>
            </div>
            <div className="craft-spec-item">
              <span className="craft-num">04</span>
              <h4>Direct Atelier Pricing</h4>
              <p>Crafted without traditional retail markups so honest materials stay accessible.</p>
            </div>
          </div>

          <button type="button" className="btn btn-primary" onClick={() => jumpToCategory('all')}>
            View Full Collection
          </button>
        </div>
      </div>
    </section>
  );
};

export const PairingsSection: React.FC = () => {
  const { products, addMultipleToCart, setCartOpen } = useStore();

  return (
    <section id="pairings" className="section-pad" aria-labelledby="pairings-heading">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="kicker">Styled Sets</span>
            <h2 id="pairings-heading" className="section-heading">
              Signature J&amp;W Pairings
            </h2>
            <p className="section-lead">
              Pair an architectural jacket with its complementary timepiece in one tap.
            </p>
          </div>
        </div>

        <div className="pairings-grid">
          {PAIRINGS.map((pairing) => {
            const items = pairing.productIds
              .map((id) => products.find((p) => p.id === id))
              .filter((p): p is NonNullable<typeof p> => Boolean(p));

            if (items.length < 2) return null;

            const hasOutOfStock = items.some(
              (item) => item.stockStatus === 'out_of_stock' || item.stockCount <= 0
            );
            const liveOriginalSum = items.reduce((sum, item) => sum + Number(item.price || 0), 0);
            const saveAmount = Math.max(0, pairing.originalPrice - pairing.bundlePrice);
            const liveBundlePrice = Math.max(0, liveOriginalSum - saveAmount);

            return (
              <article key={pairing.id} className="pairing-card">
                <div className="pairing-thumbs">
                  {items.map((item) => (
                    <img
                      key={item.id}
                      src={item.image}
                      alt={item.name}
                      width={300}
                      height={400}
                      loading="lazy"
                    />
                  ))}
                </div>
                <div className="pairing-info">
                  <span className="kicker">{pairing.tag}</span>
                  <h3>{pairing.title}</h3>
                  <p>{pairing.description}</p>
                  <div className="pairing-price">
                    <strong>{formatINR(liveBundlePrice)}</strong>
                    {saveAmount > 0 ? <s>{formatINR(liveOriginalSum)}</s> : null}
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={hasOutOfStock}
                    onClick={() => {
                      const added = addMultipleToCart(
                        items.map((item) => ({ productId: item.id }))
                      );
                      if (added) {
                        setCartOpen(true);
                      }
                    }}
                  >
                    {hasOutOfStock ? 'Item Out of Stock' : 'Add Pairing to Bag'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export const NewsletterSection: React.FC = () => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setStatus('Please enter a valid email address.');
      return;
    }

    if (!isConfigured()) {
      setStatus(`Registered ${trimmed} (preview mode — connect Firebase to save signups).`);
      setEmail('');
      return;
    }

    setSubmitting(true);
    setStatus('Submitting...');
    try {
      const savedEmail = await subscribeNewsletter(trimmed);
      setStatus(`Registered ${savedEmail} for early access drops.`);
      setEmail('');
    } catch (err) {
      setStatus(formatFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section-pad" style={{ paddingTop: 0 }} aria-labelledby="newsletter-heading">
      <div className="container">
        <div className="newsletter-panel">
          <div>
            <span className="kicker">Private Dispatch</span>
            <h2 id="newsletter-heading">Early access to new jackets &amp; limited watch runs.</h2>
            <p>Receive release schedules, studio notes, and private member previews.</p>
          </div>

          <form className="newsletter-form" onSubmit={handleSubmit} noValidate>
            <label htmlFor="newsletter-email" className="visually-hidden">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              className="newsletter-input"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              required
            />
            <button type="submit" className="btn btn-light" disabled={submitting}>
              {submitting ? 'Joining...' : 'Join'}
            </button>
            <p className="newsletter-status" role="status" aria-live="polite">
              {status}
            </p>
          </form>
        </div>
      </div>
    </section>
  );
};

export const Footer: React.FC = () => {
  const {
    isAdmin,
    navigate,
    jumpToCategory,
    setCartOpen,
    setWishlistOpen,
    setSearchOpen,
    openPolicy,
    themePref,
    setThemePreference,
  } = useStore();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <button
              type="button"
              className="brand-mark"
              style={{ alignItems: 'flex-start' }}
              onClick={() => navigate('store')}
            >
              <span className="brand-wordmark">
                J<span className="amp">&amp;</span>W
              </span>
              <span className="brand-sub">Outerwear · Horology</span>
            </button>
            <p className="footer-desc">
              Modern outerwear and precision timepieces built in small batches with full-grain hides
              and sapphire-crystal engineering.
            </p>
          </div>

          <div className="footer-col">
            <h3>Shop</h3>
            <ul>
              <li>
                <button type="button" onClick={() => jumpToCategory('all')}>
                  All Pieces
                </button>
              </li>
              <li>
                <button type="button" onClick={() => jumpToCategory('jackets')}>
                  Jackets
                </button>
              </li>
              <li>
                <button type="button" onClick={() => jumpToCategory('watches')}>
                  Watches
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('store', 'pairings')}>
                  Signature Pairings
                </button>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h3>Account &amp; Store</h3>
            <ul>
              <li>
                <button type="button" onClick={() => navigate('account')}>
                  Account &amp; Orders
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setWishlistOpen(true)}>
                  Saved Wishlist
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setCartOpen(true)}>
                  Shopping Bag
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setSearchOpen(true)}>
                  Search Catalog
                </button>
              </li>
              {isAdmin ? (
                <li>
                  <button type="button" onClick={() => navigate('admin')}>
                    Admin Console
                  </button>
                </li>
              ) : null}
            </ul>
          </div>

          <div className="footer-col">
            <h3>Appearance &amp; Care</h3>
            <ul>
              <li>
                <a href="mailto:hello@jw-atelier.com">hello@jw-atelier.com</a>
              </li>
              <li>
                <button type="button" onClick={() => openPolicy('shipping')}>
                  Shipping &amp; Delivery
                </button>
              </li>
              <li>
                <button type="button" onClick={() => openPolicy('warranty')}>
                  2-Year Warranty &amp; Care
                </button>
              </li>
              <li>
                <button type="button" onClick={() => openPolicy('returns')}>
                  30-Day Returns
                </button>
              </li>
              <li>
                <span>Mon – Sat · 9:00 AM – 6:00 PM</span>
              </li>
              <li>
                <div className="segmented-tabs" role="group" aria-label="Theme preference">
                  {(['system', 'light', 'dark'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      className={`segmented-tab ${themePref === mode ? 'is-active' : ''}`}
                      onClick={() => setThemePreference(mode)}
                    >
                      {mode.charAt(0).toUpperCase() + mode.slice(1)}
                    </button>
                  ))}
                </div>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>&copy; 2026 J&amp;W Jackets &amp; Watches. All rights reserved.</span>
          <span>Visa · Mastercard · UPI · Apple Pay</span>
        </div>
      </div>
    </footer>
  );
};
