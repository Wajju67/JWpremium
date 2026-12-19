import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { PAIRINGS } from '../data/starterProducts';
import { createOrder, formatFirebaseError, isConfigured } from '../lib/firebase';
import { calculateBagTotals, formatINR, getVariantPrice } from '../lib/format';
import type { OrderItem } from '../types';
import { NativeDialog } from './NativeDialog';

export const CheckoutDialog: React.FC = () => {
  const {
    products,
    cart,
    user,
    displayName,
    savedAddresses,
    defaultAddress,
    checkoutOpen,
    setCheckoutOpen,
    clearCartLocalOnly,
    navigate,
    showToast,
  } = useStore();

  const [selectedAddrId, setSelectedAddrId] = useState<string>('custom');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrderId, setConfirmedOrderId] = useState<string | null>(null);

  const prevOpenRef = useRef(false);
  const hasUserEditedRef = useRef(false);

  const applySavedAddress = (addrId: string) => {
    const found = savedAddresses.find((a) => a.id === addrId);
    if (!found) return;
    hasUserEditedRef.current = true;
    setSelectedAddrId(found.id);
    setFullName(found.fullName);
    setPhone(found.phone);
    setPostalCode(found.postalCode);
    setStreet(found.street);
    setCity(found.city);
    setStateName(found.state);
  };

  useEffect(() => {
    const justOpened = checkoutOpen && !prevOpenRef.current;
    prevOpenRef.current = checkoutOpen;

    if (!checkoutOpen) return;

    if (justOpened) {
      hasUserEditedRef.current = false;
      setErrorMsg('');
      setConfirmedOrderId(null);
      if (defaultAddress) {
        setSelectedAddrId(defaultAddress.id);
        setFullName(defaultAddress.fullName);
        setPhone(defaultAddress.phone);
        setPostalCode(defaultAddress.postalCode);
        setStreet(defaultAddress.street);
        setCity(defaultAddress.city);
        setStateName(defaultAddress.state);
      } else {
        setSelectedAddrId('custom');
        setFullName(displayName || user?.displayName || '');
        setPhone('');
        setPostalCode('');
        setStreet('');
        setCity('');
        setStateName('');
      }
      return;
    }

    if (confirmedOrderId || hasUserEditedRef.current) {
      return;
    }

    if (defaultAddress) {
      setSelectedAddrId(defaultAddress.id);
      setFullName(defaultAddress.fullName);
      setPhone(defaultAddress.phone);
      setPostalCode(defaultAddress.postalCode);
      setStreet(defaultAddress.street);
      setCity(defaultAddress.city);
      setStateName(defaultAddress.state);
    } else if (selectedAddrId !== 'custom') {
      setSelectedAddrId('custom');
      setFullName(displayName || user?.displayName || '');
      setPhone('');
      setPostalCode('');
      setStreet('');
      setCity('');
      setStateName('');
    } else {
      const nextName = displayName || user?.displayName || '';
      if (nextName) {
        setFullName((prev) => prev || nextName);
      }
    }
  }, [checkoutOpen, defaultAddress, displayName, user, confirmedOrderId, selectedAddrId]);

  const orderItems: OrderItem[] = [];
  for (const entry of cart) {
    const product = products.find((p) => p.id === entry.id);
    if (!product) continue;
    const qty = Math.max(1, Math.floor(entry.qty));
    const unitPrice = getVariantPrice(product, entry.variant);
    orderItems.push({
      id: product.id,
      name: product.name,
      variant: entry.variant,
      qty,
      unitPrice,
    });
  }

  const totals = calculateBagTotals(cart, products, PAIRINGS);
  const subtotal = totals.total;
  const totalQty = orderItems.reduce((s, i) => s + i.qty, 0);

  const configured = isConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (orderItems.length === 0) {
      setErrorMsg('Your shopping bag is empty. Please add an item before placing an order.');
      return;
    }
    if (subtotal <= 0) {
      setErrorMsg('Order total must be greater than ₹0 to place an order.');
      return;
    }
    if (!user || !configured) {
      clearCartLocalOnly();
      setCheckoutOpen(false);
      showToast('Preview order confirmed!');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const orderId = await createOrder(user, {
        shippingAddress: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          street: street.trim(),
          city: city.trim(),
          state: stateName.trim(),
          postalCode: postalCode.trim(),
        },
        items: orderItems.map((item) => ({
          id: item.id,
          variant: item.variant,
          qty: item.qty,
        })),
        expectedSubtotal: subtotal,
      });
      clearCartLocalOnly();
      setConfirmedOrderId(orderId);
    } catch (err) {
      setErrorMsg(formatFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <NativeDialog
      open={checkoutOpen}
      onClose={() => setCheckoutOpen(false)}
      title="Checkout"
      titleId="checkout-dialog-title"
      variant="modal-narrow"
    >
      {confirmedOrderId ? (
        <div className="empty-state">
          <h2 className="qv-title" style={{ marginTop: 0 }}>
            Order Placed
          </h2>
          <p style={{ marginBottom: '20px' }}>
            Thank you, {fullName}! Order{' '}
            <strong>#{confirmedOrderId.slice(0, 8).toUpperCase()}</strong> has been saved to your
            J&amp;W account.
          </p>
          <div className="cta-row" style={{ justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setCheckoutOpen(false);
                navigate('account');
              }}
            >
              View Order History
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setCheckoutOpen(false)}
            >
              Continue Shopping
            </button>
          </div>
        </div>
      ) : configured && !user ? (
        <div className="empty-state">
          <div className="shipping-meter" style={{ textAlign: 'left' }}>
            <div className="summary-row" style={{ marginBottom: totals.bundleDiscount > 0 ? '6px' : 0 }}>
              <span>{totalQty} item(s) in bag</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            {totals.bundleDiscount > 0 ? (
              <div className="summary-row" style={{ marginBottom: 0, fontSize: '12.5px', color: 'var(--accent)' }}>
                <span>Pairing Discount Applied</span>
                <span>−{formatINR(totals.bundleDiscount)}</span>
              </div>
            ) : null}
          </div>
          <p style={{ marginBottom: '20px' }}>
            Sign in or create a free J&amp;W account to save your shipping address and track your
            orders. Your bag remains saved.
          </p>
          <button
            type="button"
            className="btn btn-primary btn-full"
            onClick={() => {
              setCheckoutOpen(false);
              navigate('account');
            }}
          >
            Sign In / Create Account
          </button>
        </div>
      ) : (
        <>
          <div className="shipping-meter">
            {totals.bundleDiscount > 0 ? (
              <>
                <div className="summary-row" style={{ marginBottom: '4px', fontSize: '13px', opacity: 0.8 }}>
                  <span>{totalQty} item(s)</span>
                  <span>{formatINR(totals.itemsSubtotal)}</span>
                </div>
                <div className="summary-row" style={{ marginBottom: '6px', fontSize: '13px', color: 'var(--accent)' }}>
                  <span>Pairing Discount</span>
                  <span>−{formatINR(totals.bundleDiscount)}</span>
                </div>
              </>
            ) : null}
            <div className="summary-row" style={{ marginBottom: 0 }}>
              <span>{totals.bundleDiscount > 0 ? 'Order Total' : `${totalQty} item(s)`}</span>
              <span>Total: {formatINR(subtotal)}</span>
            </div>
          </div>

          {savedAddresses.length > 0 ? (
            <div style={{ marginBottom: '16px' }}>
              <span className="field-label" style={{ display: 'block', marginBottom: '8px' }}>
                Saved Addresses
              </span>
              <div className="checkout-address-chips">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    className={`chip ${selectedAddrId === addr.id ? 'is-active' : ''}`}
                    onClick={() => applySavedAddress(addr.id)}
                  >
                    {addr.label}
                    {addr.isDefault ? ' (Default)' : ''}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="field-group">
              <label htmlFor="co-fullname" className="field-label">
                Full Name
              </label>
              <input
                id="co-fullname"
                className="field-input"
                type="text"
                autoComplete="name"
                maxLength={120}
                value={fullName}
                onChange={(e) => {
                  hasUserEditedRef.current = true;
                  setFullName(e.target.value);
                }}
                required
              />
            </div>

            <div className="form-row-2">
              <div className="field-group">
                <label htmlFor="co-phone" className="field-label">
                  Phone Number
                </label>
                <input
                  id="co-phone"
                  className="field-input"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={30}
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => {
                    hasUserEditedRef.current = true;
                    setPhone(e.target.value);
                  }}
                  required
                />
              </div>
              <div className="field-group">
                <label htmlFor="co-postal" className="field-label">
                  PIN / Postal Code
                </label>
                <input
                  id="co-postal"
                  className="field-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={20}
                  value={postalCode}
                  onChange={(e) => {
                    hasUserEditedRef.current = true;
                    setPostalCode(e.target.value);
                  }}
                  required
                />
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="co-street" className="field-label">
                Street Address
              </label>
              <input
                id="co-street"
                className="field-input"
                type="text"
                autoComplete="street-address"
                maxLength={250}
                value={street}
                onChange={(e) => {
                  hasUserEditedRef.current = true;
                  setStreet(e.target.value);
                }}
                required
              />
            </div>

            <div className="form-row-2">
              <div className="field-group">
                <label htmlFor="co-city" className="field-label">
                  City
                </label>
                <input
                  id="co-city"
                  className="field-input"
                  type="text"
                  autoComplete="address-level2"
                  maxLength={100}
                  value={city}
                  onChange={(e) => {
                    hasUserEditedRef.current = true;
                    setCity(e.target.value);
                  }}
                  required
                />
              </div>
              <div className="field-group">
                <label htmlFor="co-state" className="field-label">
                  State
                </label>
                <input
                  id="co-state"
                  className="field-input"
                  type="text"
                  autoComplete="address-level1"
                  maxLength={100}
                  value={stateName}
                  onChange={(e) => {
                    hasUserEditedRef.current = true;
                    setStateName(e.target.value);
                  }}
                  required
                />
              </div>
            </div>

            {(() => {
              const bagValidation =
                orderItems.length === 0
                  ? 'Your shopping bag is empty. Please add an item before placing an order.'
                  : subtotal <= 0
                    ? 'Order total must be greater than ₹0 to place an order.'
                    : '';
              const activeStatus = errorMsg || bagValidation;
              return (
                <p
                  className={`status-text ${activeStatus ? 'is-error' : ''}`}
                  role="status"
                  aria-live="polite"
                >
                  {activeStatus}
                </p>
              );
            })()}

            <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
              {submitting ? 'Placing order...' : `Place Order — ${formatINR(subtotal)}`}
            </button>
          </form>
        </>
      )}
    </NativeDialog>
  );
};
