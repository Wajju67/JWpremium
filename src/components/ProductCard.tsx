import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { formatINR, getProductPriceRange } from '../lib/format';
import type { Product } from '../types';

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const { wishlist, toggleWishlist, addToCart, openQuickView } = useStore();
  const [hovered, setHovered] = useState(false);

  const isSaved = wishlist.includes(product.id);
  const isOut = product.stockStatus === 'out_of_stock' || product.stockCount <= 0;
  const isLow = !isOut && (product.stockStatus === 'low_stock' || product.stockCount <= 3);
  const priceRange = getProductPriceRange(product);

  const gallery =
    Array.isArray(product.images) && product.images.length > 0 ? product.images : [product.image];
  const displayImage = hovered && gallery.length > 1 ? gallery[1] : gallery[0];

  return (
    <article
      className="product-card"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="product-media">
        <button
          type="button"
          className="product-image-trigger"
          aria-label={`View details for ${product.name}`}
          onClick={() => openQuickView(product.id)}
        >
          <img
            src={displayImage}
            alt={product.name}
            width={600}
            height={800}
            loading="lazy"
          />
        </button>

        {isOut ? (
          <span className="product-badge product-badge--out">Sold Out</span>
        ) : isLow ? (
          <span className="product-badge product-badge--low">Low Stock</span>
        ) : product.badge ? (
          <span className="product-badge">{product.badge}</span>
        ) : null}

        <button
          type="button"
          className={`wishlist-btn ${isSaved ? 'is-saved' : ''}`}
          aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={isSaved}
          onClick={() => toggleWishlist(product.id)}
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>

        <div className="product-hover-bar">
          <button
            type="button"
            className="hover-action-primary"
            disabled={isOut}
            onClick={() => addToCart(product.id)}
          >
            {isOut ? 'Sold Out' : 'Add to Bag'}
          </button>
          <button
            type="button"
            className="hover-action-secondary"
            onClick={() => openQuickView(product.id)}
          >
            View
          </button>
        </div>
      </div>

      <div className="product-meta">
        <span className="product-cat">{product.categoryLabel}</span>
        <span className="product-price">
          {priceRange.hasRange ? `From ${formatINR(priceRange.min)}` : formatINR(priceRange.min)}
        </span>
      </div>
      <h3 className="product-name">
        <button type="button" onClick={() => openQuickView(product.id)}>
          {product.name}
        </button>
      </h3>
      <p className="product-sub">{product.subtitle}</p>
    </article>
  );
};
