import React from 'react';
import { useStore } from '../context/StoreContext';
import { formatINR, getVariantPrice } from '../lib/format';
import { NativeDialog } from './NativeDialog';

const FREE_SHIPPING_THRESHOLD = 250;

export const CartDrawer: React.FC = () => {
  const {
    products,
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeCartItem,
    setCheckoutOpen,
    jumpToCategory,
  } = useStore();

  let subtotal = 0;
  for (const item of cart) {
    const product = products.find((p) => p.id === item.id);
    if (product) subtotal += getVariantPrice(product, item.variant) * item.qty;
  }

  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progressPct = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <NativeDialog
      open={cartOpen}
      onClose={() => setCartOpen(false)}
      title="Your Bag"
      titleId="cart-dialog-title"
      variant="drawer-right"
      footer={
        cart.length > 0 ? (
          <>
            <div className="summary-row">
              <span>Subtotal</span>
              <span>{formatINR(subtotal)}</span>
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

      {cart.length === 0 ? (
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
        <div className="cart-list">
          {cart.map((entry, idx) => {
            const product = products.find((p) => p.id === entry.id);
            if (!product) return null;
            const unitPrice = getVariantPrice(product, entry.variant);

            return (
              <div key={`${entry.id}-${entry.variant}`} className="cart-item">
                <img src={product.image} alt={product.name} width={70} height={92} />
                <div>
                  <div className="cart-item-top">
                    <span>{product.name}</span>
                    <span>{formatINR(unitPrice * entry.qty)}</span>
                  </div>
                  <p className="cart-item-variant">{entry.variant}</p>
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
      )}
    </NativeDialog>
  );
};
