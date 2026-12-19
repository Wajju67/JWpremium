import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { formatINR, getProductPriceRange } from '../lib/format';
import type { Product } from '../types';

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const { wishlist, toggleWishlist, addToCart, openQuickView } = useStore();
  const [justAdded, setJustAdded] = useState(false);
  const addedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  const isSaved = wishlist.includes(product.id);
  const isOut = product.stockStatus === 'out_of_stock' || product.stockCount <= 0;
  const isLow = !isOut && (product.stockStatus === 'low_stock' || product.stockCount <= 3);
  const priceRange = getProductPriceRange(product);

  const gallery =
    Array.isArray(product.images) && product.images.length > 0 ? product.images : [product.image];
  const primaryImage = gallery[0] || product.image;
  const hoverImage = gallery.length > 1 ? gallery[1] : null;
  const variantSummary =
    product.variants.length > 1
      ? product.variants.length <= 4
        ? product.variants.join(' · ')
        : `${product.variants.length} options`
      : null;

  const hasMultipleVariants = product.variants.length > 1;

  const handleQuickAdd = () => {
    if (isOut) return;
    if (hasMultipleVariants) {
      openQuickView(product.id);
      return;
    }
    addToCart(product.id);
    setJustAdded(true);
    if (addedTimerRef.current !== null) {
      window.clearTimeout(addedTimerRef.current);
    }
    addedTimerRef.current = window.setTimeout(() => {
      setJustAdded(false);
      addedTimerRef.current = null;
    }, 1200);
  };

  return (
    <article className={`product-card ${hoverImage ? 'has-hover-alt' : ''}`}>
      <div className="product-media-wrap">
        <div className="product-media">
          <button
            type="button"
            className="product-image-trigger"
            aria-label={`View details for ${product.name}`}
            onClick={() => openQuickView(product.id)}
          >
            <img
              src={primaryImage}
              alt={product.name}
              className="product-img-primary"
              width={600}
              height={800}
              loading="lazy"
            />
            {hoverImage ? (
              <img
                src={hoverImage}
                alt=""
                aria-hidden="true"
                className="product-img-secondary"
                width={600}
                height={800}
                loading="lazy"
              />
            ) : null}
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
        </div>

        <div className="product-hover-bar">
          <button
            type="button"
            className={`hover-action-primary ${justAdded ? 'is-added' : ''}`}
            disabled={isOut}
            onClick={handleQuickAdd}
          >
            {isOut
              ? 'Sold Out'
              : justAdded
                ? 'Added \u2713'
                : hasMultipleVariants
                  ? product.category === 'jackets'
                    ? 'Select Size'
                    : 'Select Option'
                  : 'Add to Bag'}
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
      {variantSummary ? <p className="product-variants-hint">{variantSummary}</p> : null}
    </article>
  );
};
