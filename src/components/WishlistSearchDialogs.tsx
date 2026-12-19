import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { formatINR, getProductPriceRange } from '../lib/format';
import { NativeDialog } from './NativeDialog';

export const WishlistDialog: React.FC = () => {
  const {
    products,
    wishlist,
    wishlistOpen,
    setWishlistOpen,
    addToCart,
    setCartOpen,
    toggleWishlist,
    openQuickView,
    user,
    navigate,
  } = useStore();

  const savedProducts = wishlist
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <NativeDialog
      open={wishlistOpen}
      onClose={() => setWishlistOpen(false)}
      title="Saved Wishlist"
      titleId="wishlist-dialog-title"
      variant="modal-narrow"
    >
      {savedProducts.length === 0 ? (
        <div className="empty-state">
          <p>No saved items yet. Tap the heart icon on any jacket or watch to save it here.</p>
        </div>
      ) : (
        <>
          <div className="cart-list">
            {savedProducts.map((product) => {
              const range = getProductPriceRange(product);
              const isSoldOut =
                product.stockStatus === 'out_of_stock' || product.stockCount <= 0;
              const hasMultipleVariants = product.variants.length > 1;
              return (
                <div key={product.id} className="cart-item">
                  <img src={product.image} alt={product.name} width={70} height={92} />
                  <div>
                    <div className="cart-item-top">
                      <span>{product.name}</span>
                      <span>
                        {range.hasRange ? `From ${formatINR(range.min)}` : formatINR(range.min)}
                      </span>
                    </div>
                    <p className="cart-item-variant">{product.subtitle}</p>
                    <div className="cart-item-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={isSoldOut}
                        onClick={() => {
                          if (isSoldOut) return;
                          if (hasMultipleVariants) {
                            setWishlistOpen(false);
                            openQuickView(product.id);
                            return;
                          }
                          addToCart(product.id);
                          toggleWishlist(product.id);
                          setWishlistOpen(false);
                          setCartOpen(true);
                        }}
                      >
                        {isSoldOut
                          ? 'Sold Out'
                          : hasMultipleVariants
                            ? product.category === 'jackets'
                              ? 'Select Size'
                              : 'Select Option'
                            : 'Move to Bag'}
                      </button>
                      <button
                        type="button"
                        className="link-muted"
                        onClick={() => toggleWishlist(product.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {user ? (
            <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid var(--border-subtle)' }}>
              <button
                type="button"
                className="btn btn-outline btn-full btn-sm"
                onClick={() => {
                  setWishlistOpen(false);
                  navigate('profile');
                }}
              >
                Open Full Profile &amp; Wishlist
              </button>
            </div>
          ) : null}
        </>
      )}
    </NativeDialog>
  );
};

export const SearchDialog: React.FC = () => {
  const { products, searchOpen, setSearchOpen, openQuickView } = useStore();
  const [query, setQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const prevOpenRef = useRef(false);

  useEffect(() => {
    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = searchOpen;

    if (searchOpen && !wasOpen) {
      const raf = window.requestAnimationFrame(() => {
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      });
      return () => window.cancelAnimationFrame(raf);
    }

    if (!searchOpen && wasOpen) {
      setQuery('');
    }
    return undefined;
  }, [searchOpen]);

  const term = query.trim().toLowerCase();
  const matches = term
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.categoryLabel.toLowerCase().includes(term) ||
          p.subtitle.toLowerCase().includes(term) ||
          p.description.toLowerCase().includes(term)
      )
    : products.slice(0, 4);

  return (
    <NativeDialog
      open={searchOpen}
      onClose={() => setSearchOpen(false)}
      title="Search J&W"
      titleId="search-dialog-title"
      variant="modal-narrow"
    >
      <search>
        <div className="field-group">
          <label htmlFor="global-search-input" className="visually-hidden">
            Search jackets and watches
          </label>
          <input
            ref={searchInputRef}
            id="global-search-input"
            type="search"
            className="field-input"
            placeholder="Search leather jacket, chronograph, titanium..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
        </div>
      </search>

      {matches.length === 0 ? (
        <div className="empty-state">
          <p>No jackets or watches matched &ldquo;{query}&rdquo;.</p>
        </div>
      ) : (
        <div className="search-results">
          {matches.map((p) => {
            const range = getProductPriceRange(p);
            return (
              <button
                key={p.id}
                type="button"
                className="search-hit"
                onClick={() => {
                  setSearchOpen(false);
                  openQuickView(p.id);
                }}
              >
                <img src={p.image} alt={p.name} width={52} height={68} />
                <div>
                  <strong style={{ display: 'block' }}>{p.name}</strong>
                  <span className="product-sub">
                    {p.categoryLabel} · {p.subtitle}
                  </span>
                </div>
                <strong style={{ fontFamily: 'var(--font-mono)' }}>
                  {range.hasRange ? `From ${formatINR(range.min)}` : formatINR(range.min)}
                </strong>
              </button>
            );
          })}
        </div>
      )}
    </NativeDialog>
  );
};
