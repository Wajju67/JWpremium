import React, { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { PAIRINGS } from '../data/starterProducts';
import { formatINR, getProductPriceRange, getVariantPrice } from '../lib/format';
import { NativeDialog } from './NativeDialog';

export const QuickViewDialog: React.FC = () => {
  const {
    products,
    quickViewProductId,
    openQuickView,
    closeQuickView,
    addToCart,
    setCartOpen,
    wishlist,
    toggleWishlist,
    showToast,
  } = useStore();

  const product = products.find((p) => p.id === quickViewProductId) || null;
  const productId = product?.id || null;
  const firstVariant = product?.variants[0] || 'Standard';
  const [selectedVariant, setSelectedVariant] = useState('');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [fitGuideOpen, setFitGuideOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (productId) {
      setSelectedVariant(firstVariant);
      setActivePhotoIndex(0);
      setFitGuideOpen(false);
      setZoomed(false);
    }
  }, [productId, firstVariant]);

  const gallery = product
    ? product.images.length > 0
      ? product.images
      : [product.image]
    : [];
  const safePhotoIndex = activePhotoIndex < gallery.length ? activePhotoIndex : 0;
  const activeImage = gallery[safePhotoIndex] || gallery[0] || 'images/jw-jacket-1.webp';

  const activePairing = product
    ? PAIRINGS.find((pair) => pair.productIds.includes(product.id)) || null
    : null;
  const partnerId = activePairing
    ? activePairing.productIds.find((id) => id !== product?.id) || null
    : null;
  const partnerProduct = partnerId ? products.find((p) => p.id === partnerId) || null : null;
  const pairingSavings =
    activePairing ? Math.max(0, activePairing.originalPrice - activePairing.bundlePrice) : 0;

  const stepPhoto = (delta: number) => {
    if (gallery.length <= 1) return;
    setZoomed(false);
    setActivePhotoIndex((prev) => (prev + delta + gallery.length) % gallery.length);
  };

  const isSaved = product ? wishlist.includes(product.id) : false;
  const isOut = product
    ? product.stockStatus === 'out_of_stock' || product.stockCount <= 0
    : false;
  const isLow =
    product && !isOut
      ? product.stockStatus === 'low_stock' || product.stockCount <= 3
      : false;

  const activeVariant =
    product && product.variants.includes(selectedVariant) ? selectedVariant : firstVariant;
  const activePrice = product ? getVariantPrice(product, activeVariant) : 0;
  const priceRange = product ? getProductPriceRange(product) : null;

  const handleShare = async () => {
    if (!product) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}#/product/${encodeURIComponent(
      product.id
    )}`;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${product.name} | J&W`,
          text: product.subtitle || product.name,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Product link copied');
    } catch {
      showToast('Could not copy product link');
    }
  };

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
            <div
              className={`qv-media-main ${zoomed ? 'is-zoomed' : ''}`}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  stepPhoto(-1);
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  stepPhoto(1);
                }
              }}
            >
              <button
                type="button"
                className="qv-media-zoom-btn"
                aria-pressed={zoomed}
                aria-label={zoomed ? 'Reset image zoom' : 'Zoom in on product image'}
                onClick={() => setZoomed((z) => !z)}
              >
                <img src={activeImage} alt={product.name} width={600} height={800} />
              </button>

              {gallery.length > 1 ? (
                <>
                  <button
                    type="button"
                    className="qv-gallery-nav qv-gallery-nav--prev"
                    aria-label="Previous angle"
                    onClick={() => stepPhoto(-1)}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <polyline points="15 18 9 12 15 6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="qv-gallery-nav qv-gallery-nav--next"
                    aria-label="Next angle"
                    onClick={() => stepPhoto(1)}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </button>
                  <span className="qv-gallery-counter" aria-live="polite">
                    {safePhotoIndex + 1} / {gallery.length}
                  </span>
                </>
              ) : null}
            </div>
            {gallery.length > 1 ? (
              <div className="qv-thumbs" role="group" aria-label="Product angles">
                {gallery.map((src, idx) => (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    className={`qv-thumb-btn ${idx === safePhotoIndex ? 'is-active' : ''}`}
                    aria-label={`View image ${idx + 1} of ${gallery.length}`}
                    onClick={() => {
                      setZoomed(false);
                      setActivePhotoIndex(idx);
                    }}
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
              <span className="qv-price">{formatINR(activePrice)}</span>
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

            <div className="qv-variant-head">
              <span className="field-label">{product.variantLabel}</span>
              <button
                type="button"
                className="link-muted"
                aria-expanded={fitGuideOpen}
                aria-controls="qv-fit-guide"
                onClick={() => setFitGuideOpen((v) => !v)}
              >
                {fitGuideOpen ? 'Hide Size & Fit Guide' : 'Size & Fit Guide'}
              </button>
            </div>
            <div className="variant-pills" role="group" aria-label={product.variantLabel}>
              {product.variants.map((variant) => {
                const vPrice = getVariantPrice(product, variant);
                return (
                  <button
                    key={variant}
                    type="button"
                    className={`variant-pill ${activeVariant === variant ? 'is-selected' : ''}`}
                    onClick={() => setSelectedVariant(variant)}
                  >
                    <span>{variant}</span>
                    {priceRange?.hasRange ? (
                      <span className="variant-pill-price">{formatINR(vPrice)}</span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {fitGuideOpen ? (
              <div id="qv-fit-guide" className="fit-guide-panel">
                {product.category === 'watches' ? (
                  <>
                    <p className="fit-guide-note">
                      Quick-release straps fit wrists <strong>15.5–21.0 cm</strong> (6.1–8.3 in).
                      Steel &amp; gunmetal bracelets include micro-adjustment links.
                    </p>
                    <table className="fit-guide-table">
                      <thead>
                        <tr>
                          <th scope="col">Case Size</th>
                          <th scope="col">Lug-to-Lug</th>
                          <th scope="col">Ideal Wrist</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <th scope="row">38 mm</th>
                          <td>45.0 mm</td>
                          <td>15.0–18.0 cm</td>
                        </tr>
                        <tr>
                          <th scope="row">40 mm</th>
                          <td>47.5 mm</td>
                          <td>16.0–19.5 cm</td>
                        </tr>
                        <tr>
                          <th scope="row">41 mm</th>
                          <td>48.5 mm</td>
                          <td>16.5–20.0 cm</td>
                        </tr>
                        <tr>
                          <th scope="row">42 mm</th>
                          <td>49.5 mm</td>
                          <td>17.0–21.0 cm</td>
                        </tr>
                      </tbody>
                    </table>
                  </>
                ) : (
                  <>
                    <p className="fit-guide-note">
                      Tailored regular fit. Order your usual size, or size up if wearing over heavy
                      knitwear.
                    </p>
                    <table className="fit-guide-table">
                      <thead>
                        <tr>
                          <th scope="col">Size</th>
                          <th scope="col">Chest</th>
                          <th scope="col">Shoulder</th>
                          <th scope="col">Sleeve</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <th scope="row">S</th>
                          <td>38–39&Prime; (97–99 cm)</td>
                          <td>17.5&Prime; (44 cm)</td>
                          <td>25.0&Prime; (63.5 cm)</td>
                        </tr>
                        <tr>
                          <th scope="row">M</th>
                          <td>40–41&Prime; (102–104 cm)</td>
                          <td>18.2&Prime; (46 cm)</td>
                          <td>25.5&Prime; (65.0 cm)</td>
                        </tr>
                        <tr>
                          <th scope="row">L</th>
                          <td>42–43&Prime; (107–109 cm)</td>
                          <td>19.0&Prime; (48 cm)</td>
                          <td>26.2&Prime; (66.5 cm)</td>
                        </tr>
                        <tr>
                          <th scope="row">XL</th>
                          <td>44–45&Prime; (112–114 cm)</td>
                          <td>19.8&Prime; (50 cm)</td>
                          <td>26.8&Prime; (68.0 cm)</td>
                        </tr>
                      </tbody>
                    </table>
                  </>
                )}
              </div>
            ) : null}

            <div className="cta-row">
              <button
                type="button"
                className="btn btn-primary"
                disabled={isOut}
                onClick={() => {
                  addToCart(product.id, activeVariant);
                  closeQuickView();
                  setCartOpen(true);
                }}
              >
                {isOut ? 'Out of Stock' : `Add to Bag — ${formatINR(activePrice)}`}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => toggleWishlist(product.id)}
              >
                {isSaved ? 'Saved' : 'Save'}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                aria-label={`Share ${product.name}`}
                onClick={handleShare}
              >
                Share
              </button>
            </div>

            {activePairing && partnerProduct && pairingSavings > 0 ? (
              <div className="qv-pairing-nudge">
                <div>
                  <span className="qv-pairing-kicker">Signature Pairing</span>
                  <p>
                    Pair with <strong>{partnerProduct.name}</strong> to save{' '}
                    <strong>{formatINR(pairingSavings)}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => openQuickView(partnerProduct.id)}
                >
                  View Pair
                </button>
              </div>
            ) : null}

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
