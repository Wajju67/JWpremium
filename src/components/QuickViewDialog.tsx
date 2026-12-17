import React, { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/format';
import { NativeDialog } from './NativeDialog';

export const QuickViewDialog: React.FC = () => {
  const {
    products,
    quickViewProductId,
    closeQuickView,
    addToCart,
    setCartOpen,
    wishlist,
    toggleWishlist,
  } = useStore();

  const product = products.find((p) => p.id === quickViewProductId) || null;
  const [selectedVariant, setSelectedVariant] = useState('');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants[0] || 'Standard');
      setActivePhotoIndex(0);
    }
  }, [product]);

  const gallery = product
    ? product.images.length > 0
      ? product.images
      : [product.image]
    : [];
  const activeImage = gallery[activePhotoIndex] || gallery[0] || 'images/jw-jacket-1.jpg';

  const isSaved = product ? wishlist.includes(product.id) : false;
  const isOut = product
    ? product.stockStatus === 'out_of_stock' || product.stockCount <= 0
    : false;
  const isLow =
    product && !isOut
      ? product.stockStatus === 'low_stock' || product.stockCount <= 3
      : false;

  return (
    <NativeDialog
      open={Boolean(product)}
      onClose={closeQuickView}
      title={product ? product.categoryLabel : 'Product Details'}
      titleId="qv-dialog-title"
      variant="modal"
    >
      {product ? (
        <div className="qv-grid">
          <div>
            <div className="qv-media-main">
              <img src={activeImage} alt={product.name} width={600} height={800} />
            </div>
            {gallery.length > 1 ? (
              <div className="qv-thumbs" role="group" aria-label="Product angles">
                {gallery.map((src, idx) => (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    className={`qv-thumb-btn ${idx === activePhotoIndex ? 'is-active' : ''}`}
                    aria-label={`View image ${idx + 1} of ${gallery.length}`}
                    onClick={() => setActivePhotoIndex(idx)}
                  >
                    <img src={src} alt="" width={120} height={160} />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div>
            <span className="product-cat">{product.categoryLabel}</span>
            <h2 className="qv-title">{product.name}</h2>

            <div className="qv-price-row">
              <span className="qv-price">{formatINR(product.price)}</span>
              <span className={`stock-pill ${isOut ? 'is-out' : isLow ? 'is-low' : ''}`}>
                {isOut
                  ? 'Sold Out'
                  : isLow
                    ? `Only ${product.stockCount} left`
                    : 'In Stock'}
              </span>
            </div>

            <p style={{ color: 'var(--ink-secondary)', fontSize: '14px', margin: '0 0 18px' }}>
              {product.description}
            </p>

            <span className="field-label">{product.variantLabel}</span>
            <div className="variant-pills" role="group" aria-label={product.variantLabel}>
              {product.variants.map((variant) => (
                <button
                  key={variant}
                  type="button"
                  className={`variant-pill ${selectedVariant === variant ? 'is-selected' : ''}`}
                  onClick={() => setSelectedVariant(variant)}
                >
                  {variant}
                </button>
              ))}
            </div>

            <div className="cta-row">
              <button
                type="button"
                className="btn btn-primary"
                disabled={isOut}
                onClick={() => {
                  addToCart(product.id, selectedVariant);
                  closeQuickView();
                  setCartOpen(true);
                }}
              >
                {isOut ? 'Out of Stock' : `Add to Bag — ${formatINR(product.price)}`}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => toggleWishlist(product.id)}
              >
                {isSaved ? 'Saved' : 'Save'}
              </button>
            </div>

            {product.highlights.length > 0 ? (
              <ul className="qv-highlights">
                {product.highlights.map((h) => (
                  <li key={h}>• {h}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      ) : null}
    </NativeDialog>
  );
};
