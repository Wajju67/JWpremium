import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { PAIRINGS } from '../data/starterProducts';
import {
  createOrder,
  formatFirebaseError,
  isConfigured,
  type CreateOrderResult,
} from '../lib/firebase';
import { isValidIndianPinCode, isValidPhoneNumber } from '../lib/addresses';
import { calculateBagTotals, formatINR, getVariantPrice } from '../lib/format';
import {
  buildUpiUri,
  getPayableAmount,
  getPaymentMethodLabel,
  getPaymentStatusLabel,
  isCodAllowedForAmount,
  isValidUpiId,
  isValidUtr,
  normalizeUtr,
  validateCheckoutPayment,
} from '../lib/payment';
import type { OrderItem, PaymentMethod } from '../types';
import { NativeDialog } from './NativeDialog';
import { UpiQrCode } from './UpiQrCode';

export const CheckoutDialog: React.FC = () => {
  const {
    products,
    cart,
    user,
    displayName,
    savedAddresses,
    defaultAddress,
    paymentSettings,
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
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [utrInput, setUtrInput] = useState('');
  const [utrTouched, setUtrTouched] = useState(false);
  const [utrError, setUtrError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<CreateOrderResult | null>(null);

  const prevOpenRef = useRef(false);
  const hasUserEditedRef = useRef(false);
  const utrInputRef = useRef<HTMLInputElement>(null);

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
  const bagTotal = totals.total;
  const totalQty = orderItems.reduce((s, i) => s + i.qty, 0);

  const upiAvailable =
    paymentSettings.upiEnabled && isValidUpiId(paymentSettings.upiId);
  const codAllowed = isCodAllowedForAmount(paymentSettings, bagTotal);
  const codBlockedByLimit =
    paymentSettings.codEnabled &&
    paymentSettings.codMaxAmount > 0 &&
    bagTotal > paymentSettings.codMaxAmount;

  const { codFee, payableTotal } = getPayableAmount(
    bagTotal,
    paymentMethod,
    paymentSettings
  );

  const upiUri = useMemo(() => {
    if (!upiAvailable || bagTotal <= 0) return '';
    return buildUpiUri({
      upiId: paymentSettings.upiId,
      payeeName: paymentSettings.upiPayeeName || 'J&W',
      amount: bagTotal,
      note: `J&W Order (${totalQty} ${totalQty === 1 ? 'item' : 'items'})`,
    });
  }, [upiAvailable, paymentSettings.upiId, paymentSettings.upiPayeeName, bagTotal, totalQty]);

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
      setUtrInput('');
      setUtrTouched(false);
      setUtrError('');
      setConfirmedOrder(null);
      setPaymentMethod(upiAvailable ? 'upi' : 'cod');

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

    if (confirmedOrder || hasUserEditedRef.current) {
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
  }, [checkoutOpen, defaultAddress, displayName, user, confirmedOrder, selectedAddrId, upiAvailable]);

  // Keep selected payment method valid if admin settings or cart total change while open
  useEffect(() => {
    if (!checkoutOpen || confirmedOrder) return;
    if (paymentMethod === 'upi' && !upiAvailable && codAllowed) {
      setPaymentMethod('cod');
    } else if (paymentMethod === 'cod' && !codAllowed && upiAvailable) {
      setPaymentMethod('upi');
    }
  }, [checkoutOpen, confirmedOrder, paymentMethod, upiAvailable, codAllowed]);

  const configured = isConfigured();
  const noPaymentMethodAvailable = !upiAvailable && !codAllowed;

  const validateUtrField = (raw: string): string => {
    const clean = normalizeUtr(raw);
    if (!clean) {
      return 'Enter the 12-digit UTR / transaction reference ID from your UPI app.';
    }
    if (!isValidUtr(clean)) {
      return 'UTR must be 10–35 letters or digits with no spaces.';
    }
    return '';
  };

  const handleCopyUpiId = () => {
    if (!paymentSettings.upiId) return;
    navigator.clipboard
      .writeText(paymentSettings.upiId)
      .then(() => showToast('UPI ID copied to clipboard'))
      .catch(() => showToast('Could not copy UPI ID'));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (orderItems.length === 0) {
      setErrorMsg('Your shopping bag is empty. Please add an item before placing an order.');
      return;
    }
    if (bagTotal <= 0) {
      setErrorMsg('Order total must be greater than ₹0 to place an order.');
      return;
    }
    if (!isValidPhoneNumber(phone)) {
      setErrorMsg('Please enter a valid phone number (10–15 digits).');
      document.getElementById('co-phone')?.focus();
      return;
    }
    if (!isValidIndianPinCode(postalCode)) {
      setErrorMsg('Please enter a valid 6-digit Indian PIN code.');
      document.getElementById('co-postal')?.focus();
      return;
    }
    if (noPaymentMethodAvailable) {
      setErrorMsg(
        codBlockedByLimit
          ? `Cash on Delivery is limited to orders up to ${formatINR(paymentSettings.codMaxAmount)}, and UPI is not enabled yet.`
          : 'No payment method is currently available for this order.'
      );
      return;
    }

    if (paymentMethod === 'upi') {
      setUtrTouched(true);
      const nextUtrError = validateUtrField(utrInput);
      setUtrError(nextUtrError);
      if (nextUtrError) {
        setErrorMsg(nextUtrError);
        utrInputRef.current?.focus();
        return;
      }
    }

    let validated;
    try {
      validated = validateCheckoutPayment(paymentMethod, utrInput, bagTotal, paymentSettings);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Please check your payment selection.');
      return;
    }

    if (!user || !configured) {
      clearCartLocalOnly();
      setConfirmedOrder({
        orderId: 'PREVIEW01',
        subtotal: validated.payableTotal,
        codFee: validated.codFee,
        paymentMethod: validated.paymentMethod,
        paymentStatus: validated.paymentStatus,
        ...(validated.paymentUtr ? { paymentUtr: validated.paymentUtr } : {}),
      });
      showToast('Preview order confirmed!');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const result = await createOrder(user, {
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
        expectedSubtotal: validated.payableTotal,
        paymentMethod: validated.paymentMethod,
        paymentUtr: validated.paymentUtr,
      });
      clearCartLocalOnly();
      setConfirmedOrder(result);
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
      {confirmedOrder ? (
        <div className="empty-state">
          <h2 className="qv-title" style={{ marginTop: 0 }}>
            {confirmedOrder.paymentMethod === 'upi' ? 'Order & Payment Submitted' : 'Order Placed'}
          </h2>
          <p style={{ marginBottom: '16px' }}>
            Thank you, {fullName}! Order{' '}
            <strong>#{confirmedOrder.orderId.slice(0, 8).toUpperCase()}</strong> has been saved to
            your J&amp;W account.
          </p>

          <div className="shipping-meter" style={{ textAlign: 'left', marginBottom: '20px' }}>
            <div className="summary-row" style={{ marginBottom: '6px', fontSize: '13px' }}>
              <span>Payment Method</span>
              <span>{getPaymentMethodLabel(confirmedOrder.paymentMethod)}</span>
            </div>
            <div className="summary-row" style={{ marginBottom: '6px', fontSize: '13px' }}>
              <span>Payment Status</span>
              <span>{getPaymentStatusLabel(confirmedOrder.paymentStatus)}</span>
            </div>
            {confirmedOrder.paymentUtr ? (
              <div className="summary-row" style={{ marginBottom: '6px', fontSize: '13px' }}>
                <span>UPI Ref (UTR)</span>
                <span style={{ fontFamily: 'var(--font-mono)' }}>{confirmedOrder.paymentUtr}</span>
              </div>
            ) : null}
            <div
              className="summary-row"
              style={{
                marginBottom: 0,
                paddingTop: '8px',
                borderTop: '1px solid var(--border-subtle)',
              }}
            >
              <span>Total Payable</span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>
                {formatINR(confirmedOrder.subtotal)}
              </span>
            </div>
          </div>

          {confirmedOrder.paymentMethod === 'upi' ? (
            <p className="product-sub" style={{ marginBottom: '20px' }}>
              We will verify your UPI transfer against your UTR and confirm your order status in
              your account shortly.
            </p>
          ) : (
            <p className="product-sub" style={{ marginBottom: '20px' }}>
              Please keep {formatINR(confirmedOrder.subtotal)} ready via cash or UPI when your
              order arrives.
            </p>
          )}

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
            <div
              className="summary-row"
              style={{ marginBottom: totals.bundleDiscount > 0 ? '6px' : 0 }}
            >
              <span>{totalQty} item(s) in bag</span>
              <span>{formatINR(bagTotal)}</span>
            </div>
            {totals.bundleDiscount > 0 ? (
              <div
                className="summary-row"
                style={{ marginBottom: 0, fontSize: '12.5px', color: 'var(--accent)' }}
              >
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
            {totals.bundleDiscount > 0 || codFee > 0 ? (
              <div
                className="summary-row"
                style={{ marginBottom: '4px', fontSize: '13px', opacity: 0.85 }}
              >
                <span>{totalQty} item(s)</span>
                <span>{formatINR(totals.itemsSubtotal)}</span>
              </div>
            ) : null}
            {totals.bundleDiscount > 0 ? (
              <div
                className="summary-row"
                style={{ marginBottom: '4px', fontSize: '13px', color: 'var(--accent)' }}
              >
                <span>Pairing Discount</span>
                <span>−{formatINR(totals.bundleDiscount)}</span>
              </div>
            ) : null}
            {codFee > 0 ? (
              <div className="summary-row" style={{ marginBottom: '6px', fontSize: '13px' }}>
                <span>COD Handling Fee</span>
                <span>+{formatINR(codFee)}</span>
              </div>
            ) : null}
            <div className="summary-row" style={{ marginBottom: 0 }}>
              <span>
                {totals.bundleDiscount > 0 || codFee > 0 ? 'Total Payable' : `${totalQty} item(s)`}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{formatINR(payableTotal)}</span>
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
                name="fullName"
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
                  name="phone"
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
                  name="postalCode"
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
                name="street"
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
                  name="city"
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
                  name="state"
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

            <fieldset className="payment-fieldset">
              <legend className="field-label">Payment Method</legend>
              <div className="payment-options">
                {upiAvailable ? (
                  <label
                    className={`payment-option-card ${paymentMethod === 'upi' ? 'is-selected' : ''}`}
                    htmlFor="pay-method-upi"
                  >
                    <input
                      id="pay-method-upi"
                      type="radio"
                      name="paymentMethod"
                      value="upi"
                      checked={paymentMethod === 'upi'}
                      onChange={() => {
                        setPaymentMethod('upi');
                        setErrorMsg('');
                      }}
                    />
                    <span className="payment-option-body">
                      <span className="payment-option-head">
                        <strong>UPI / QR Code</strong>
                        <span className="payment-badge is-free">₹0 Fee</span>
                      </span>
                      <span className="payment-option-desc">
                        Pay directly via GPay, PhonePe, Paytm, or BHIM
                      </span>
                    </span>
                  </label>
                ) : null}

                {paymentSettings.codEnabled ? (
                  <label
                    className={`payment-option-card ${paymentMethod === 'cod' ? 'is-selected' : ''} ${!codAllowed ? 'is-disabled' : ''}`}
                    htmlFor="pay-method-cod"
                  >
                    <input
                      id="pay-method-cod"
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      disabled={!codAllowed}
                      checked={paymentMethod === 'cod'}
                      onChange={() => {
                        setPaymentMethod('cod');
                        setErrorMsg('');
                        setUtrError('');
                      }}
                    />
                    <span className="payment-option-body">
                      <span className="payment-option-head">
                        <strong>Cash on Delivery</strong>
                        <span className="payment-badge">
                          {paymentSettings.codFee > 0
                            ? `+${formatINR(paymentSettings.codFee)}`
                            : 'No Fee'}
                        </span>
                      </span>
                      <span className="payment-option-desc">
                        {codBlockedByLimit
                          ? `Available for orders up to ${formatINR(paymentSettings.codMaxAmount)}`
                          : 'Pay with cash or UPI when your order is delivered'}
                      </span>
                    </span>
                  </label>
                ) : null}
              </div>

              {!upiAvailable ? (
                <p className="product-sub" style={{ margin: '8px 0 0' }}>
                  Direct UPI QR is currently disabled until configured in Admin → Payments.
                </p>
              ) : null}

              {paymentMethod === 'upi' && upiAvailable ? (
                <div className="upi-pay-panel" aria-live="polite">
                  <div className="upi-pay-top">
                    <UpiQrCode
                      value={upiUri}
                      alt={`UPI QR code to pay ${formatINR(bagTotal)} to ${paymentSettings.upiPayeeName}`}
                      size={168}
                    />
                    <div className="upi-pay-meta">
                      <div className="upi-amount-row">
                        <span className="product-sub">Scan &amp; Pay Exact Amount</span>
                        <strong className="upi-amount">{formatINR(bagTotal)}</strong>
                      </div>
                      <div className="upi-id-box">
                        <div className="upi-id-text">
                          <span className="product-sub">
                            Payee: {paymentSettings.upiPayeeName}
                          </span>
                          <code>{paymentSettings.upiId}</code>
                        </div>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={handleCopyUpiId}
                        >
                          Copy
                        </button>
                      </div>
                      <a href={upiUri} className="btn btn-outline btn-sm upi-app-link">
                        Open UPI App
                      </a>
                    </div>
                  </div>

                  <p className="upi-note">{paymentSettings.upiNote}</p>

                  <div className="field-group">
                    <label htmlFor="co-utr" className="field-label">
                      UTR / Transaction Reference ID <span aria-hidden="true">*</span>
                    </label>
                    <input
                      ref={utrInputRef}
                      id="co-utr"
                      name="paymentUtr"
                      className="field-input"
                      type="text"
                      inputMode="text"
                      autoCorrect="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      maxLength={35}
                      placeholder="e.g. 435612345678"
                      value={utrInput}
                      aria-invalid={utrTouched && Boolean(utrError)}
                      aria-describedby="co-utr-help"
                      onChange={(e) => {
                        const next = normalizeUtr(e.target.value);
                        setUtrInput(next);
                        if (utrError) {
                          setUtrError('');
                        }
                        if (errorMsg) {
                          setErrorMsg('');
                        }
                      }}
                      onBlur={() => {
                        if (!utrInput) return;
                        setUtrTouched(true);
                        setUtrError(validateUtrField(utrInput));
                      }}
                      required
                    />
                    <span
                      id="co-utr-help"
                      className={`product-sub ${utrTouched && utrError ? 'is-error-text' : ''}`}
                    >
                      {utrTouched && utrError
                        ? utrError
                        : 'Found in your UPI app under payment receipt (12 digits on most banks).'}
                    </span>
                  </div>
                </div>
              ) : null}
            </fieldset>

            {(() => {
              const bagValidation =
                orderItems.length === 0
                  ? 'Your shopping bag is empty. Please add an item before placing an order.'
                  : bagTotal <= 0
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

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={submitting || noPaymentMethodAvailable}
            >
              {submitting
                ? 'Placing order...'
                : paymentMethod === 'upi'
                  ? `Submit Order & Payment Ref — ${formatINR(payableTotal)}`
                  : `Place COD Order — ${formatINR(payableTotal)}`}
            </button>
          </form>
        </>
      )}
    </NativeDialog>
  );
};
