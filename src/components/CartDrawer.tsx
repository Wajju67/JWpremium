import React from 'react';
import { useStore } from '../context/StoreContext';
import { FREE_SHIPPING_THRESHOLD, PAIRINGS } from '../data/starterProducts';
import { calculateBagTotals, formatINR, getVariantPrice } from '../lib/format';
import { NativeDialog } from './NativeDialog';

export const CartDrawer: React.FC = () => {
  const {
    products,
    cart,
    cartOpen,
    setCartOpen,
    addToCart,
    updateCartQty,
    removeCartItem,
    clearCart,
    setCheckoutOpen,
    jumpToCategory,
  } = useStore();

  const validEntries = cart
    .map((entry, idx) => ({
      entry,
      idx,
      product: products.find((p) => p.id === entry.id),
    }))
    .filter(
      (item): item is { entry: (typeof cart)[number]; idx: number; product: (typeof products)[number] } =>
        Boolean(item.product)
    );

  const totals = calculateBagTotals(cart, products, PAIRINGS);
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - totals.total);
  const progressPct = Math.min(100, (totals.total / FREE_SHIPPING_THRESHOLD) * 100);
  const totalQty = validEntries.reduce((sum, item) => sum + item.entry.qty, 0);

  const cartIds = new Set(validEntries.map((item) => item.product.id));
  const incompletePairing = PAIRINGS.find(
    (pair) =>
      pair.productIds.some((id) => cartIds.has(id)) &&
      pair.productIds.some((id) => !cartIds.has(id))
  );
  const suggestedPartnerId = incompletePairing?.productIds.find((id) => !cartIds.has(id)) || null;
  const suggestedPartner = suggestedPartnerId
    ? products.find(
        (p) => p.id === suggestedPartnerId && p.stockStatus !== 'out_of_stock' && p.stockCount > 0
      ) || null
    : null;
  const suggestedSavings = incompletePairing
    ? Math.max(0, incompletePairing.originalPrice - incompletePairing.bundlePrice)
    : 0;

  return (
    <NativeDialog
      open={cartOpen}
      onClose={() => setCartOpen(false)}
      title="Your Bag"
      titleId="cart-dialog-title"
      variant="drawer-right"
      footer={
        validEntries.length > 0 ? (
          <>
            {totals.bundleDiscount > 0 ? (
              <>
                <div className="summary-row" style={{ fontSize: '13px', opacity: 0.78, marginBottom: '6px' }}>
                  <span>Items Subtotal</span>
                  <span>{formatINR(totals.itemsSubtotal)}</span>
                </div>
                <div className="summary-row" style={{ fontSize: '13px', color: 'var(--accent)', marginBottom: '8px' }}>
                  <span>
                    Signature Pairing Discount
                    {totals.appliedPairings.length === 1
                      ? ` (${totals.appliedPairings[0].title})`
                      : ''}
                  </span>
                  <span>−{formatINR(totals.bundleDiscount)}</span>
                </div>
              </>
            ) : null}
            <div className="summary-row">
              <span>{totals.bundleDiscount > 0 ? 'Total' : 'Subtotal'}</span>
              <span>{formatINR(totals.total)}</span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => {
                setCartOpen(false);
                setCheckoutOpen(true);
              }}
            >
              Proceed to Checkout
            </button>
          </>
        ) : undefined
      }
    >
      <div className="shipping-meter">
        <span>
          {remaining === 0
            ? 'You unlocked complimentary express shipping!'
            : `Add ${formatINR(remaining)} more for complimentary shipping.`}
        </span>
        <div className="shipping-track">
          <div className="shipping-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {validEntries.length === 0 ? (
        <div className="empty-state">
          <p>Your shopping bag is currently empty.</p>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              setCartOpen(false);
              jumpToCategory('all');
            }}
          >
            Browse Jackets &amp; Watches
          </button>
        </div>
      ) : (
        <>
          <div className="cart-toolbar-row">
            <span>
              {totalQty} {totalQty === 1 ? 'item' : 'items'}
            </span>
            <button type="button" className="link-muted" onClick={clearCart}>
              Clear bag
            </button>
          </div>

          <div className="cart-list">
            {validEntries.map(({ entry, idx, product }) => {
              const unitPrice = getVariantPrice(product, entry.variant);

              return (
                <div key={`${entry.id}-${entry.variant}`} className="cart-item">
                  <img src={product.image} alt={product.name} width={70} height={92} />
                  <div>
                    <div className="cart-item-top">
                      <span>{product.name}</span>
                      <span>{formatINR(unitPrice * entry.qty)}</span>
                    </div>
                    <p className="cart-item-variant">
                      {entry.variant}
                      {entry.qty > 1 ? ` · ${formatINR(unitPrice)} × ${entry.qty}` : ''}
                    </p>
                    <div className="cart-item-actions">
                      <div className="qty-stepper">
                        <button
                          type="button"
                          aria-label={`Decrease quantity for ${product.name}`}
                          onClick={() => updateCartQty(idx, -1)}
                        >
                          &minus;
                        </button>
                        <span>{entry.qty}</span>
                        <button
                          type="button"
                          aria-label={`Increase quantity for ${product.name}`}
                          onClick={() => updateCartQty(idx, 1)}
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        className="link-muted"
                        onClick={() => removeCartItem(idx)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {suggestedPartner && suggestedSavings > 0 ? (
            <div className="cart-pairing-nudge">
              <div>
                <span className="qv-pairing-kicker">Complete the Pairing</span>
                <p>
                  Add <strong>{suggestedPartner.name}</strong> to unlock{' '}
                  <strong>{formatINR(suggestedSavings)}</strong> bundle savings.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => addToCart(suggestedPartner.id)}
              >
                + Add ({formatINR(getVariantPrice(suggestedPartner, suggestedPartner.variants[0]))})
              </button>
            </div>
          ) : null}
        </>
      )}
    </NativeDialog>
  );
};
