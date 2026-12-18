import React from 'react';
import { formatINR, getProductPriceRange } from '../../lib/format';
import type { Product } from '../../types';

interface WishlistTabProps {
  savedWishlistProducts: Product[];
  onBrowseStore: () => void;
  onQuickView: (productId: string) => void;
  onAddToCart: (productId: string) => void;
  onOpenCart: () => void;
  onToggleWishlist: (productId: string) => void;
}

export const WishlistTab: React.FC<WishlistTabProps> = ({
  savedWishlistProducts,
  onBrowseStore,
  onQuickView,
  onAddToCart,
  onOpenCart,
  onToggleWishlist,
}) => {
  return (
    <>
      <div className="profile-card-head" style={{ marginBottom: '18px' }}>
        <div>
          <span className="kicker">Saved Pieces ({savedWishlistProducts.length})</span>
          <h2 className="section-heading" style={{ fontSize: '22px', marginBottom: 0 }}>
            Your Wishlist
          </h2>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={onBrowseStore}>
          Browse Store
        </button>
      </div>

      {savedWishlistProducts.length === 0 ? (
        <div className="profile-card empty-state" style={{ paddingBlock: '36px' }}>
          <p style={{ marginBottom: '16px' }}>
            Your wishlist is currently empty. Tap the heart icon on any jacket or timepiece to
            keep it here.
          </p>
          <button type="button" className="btn btn-primary btn-sm" onClick={onBrowseStore}>
            Explore Collection
          </button>
        </div>
      ) : (
        <div className="wishlist-profile-grid">
          {savedWishlistProducts.map((product) => {
            const range = getProductPriceRange(product);
            const outOfStock =
              product.stockStatus === 'out_of_stock' || product.stockCount <= 0;
            return (
              <article key={product.id} className="wishlist-profile-card">
                <button
                  type="button"
                  className="wishlist-thumb-btn"
                  aria-label={`View ${product.name}`}
                  onClick={() => onQuickView(product.id)}
                >
                  <img src={product.image} alt={product.name} width={100} height={130} />
                </button>
                <div className="wishlist-profile-body">
                  <div className="wishlist-profile-top">
                    <div>
                      <span className="product-category">{product.categoryLabel}</span>
                      <h3 className="wishlist-profile-title">
                        <button
                          type="button"
                          className="wishlist-title-btn"
                          onClick={() => onQuickView(product.id)}
                        >
                          {product.name}
                        </button>
                      </h3>
                      <p className="product-sub">{product.subtitle}</p>
                    </div>
                    <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '15px' }}>
                      {range.hasRange ? `From ${formatINR(range.min)}` : formatINR(range.min)}
                    </strong>
                  </div>

                  <div className="wishlist-profile-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={outOfStock}
                      onClick={() => {
                        onAddToCart(product.id);
                        onOpenCart();
                      }}
                    >
                      {outOfStock ? 'Sold Out' : 'Add to Bag'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => onQuickView(product.id)}
                    >
                      Quick View
                    </button>
                    <button
                      type="button"
                      className="link-muted"
                      onClick={() => onToggleWishlist(product.id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
};
