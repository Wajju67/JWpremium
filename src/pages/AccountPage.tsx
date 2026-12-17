import React, { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';
import {
  formatFirebaseError,
  getUserOrders,
  isConfigured,
  logout,
  resetPassword,
  signInEmail,
  signInGoogle,
  signUpEmail,
} from '../lib/firebase';
import { formatINR, formatOrderDate } from '../lib/format';
import type { OrderRecord } from '../types';

export const AccountPage: React.FC = () => {
  const { user, isAdmin, navigate } = useStore();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ text: string; error: boolean }>({
    text: '',
    error: false,
  });

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');

  useEffect(() => {
    if (!user || !isConfigured()) {
      setOrders([]);
      return;
    }

    let active = true;
    setOrdersLoading(true);
    setOrdersError('');
    getUserOrders(user.uid)
      .then((list) => {
        if (active) setOrders(list);
      })
      .catch((err) => {
        if (active) setOrdersError(formatFirebaseError(err));
      })
      .finally(() => {
        if (active) setOrdersLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfigured()) {
      setStatus({ text: 'Firebase is not configured yet.', error: true });
      return;
    }

    setBusy(true);
    setStatus({
      text: mode === 'signup' ? 'Creating your account...' : 'Signing you in...',
      error: false,
    });

    try {
      if (mode === 'signup') {
        await signUpEmail(name, email, password);
      } else {
        await signInEmail(email, password);
      }
      setPassword('');
      setStatus({ text: '', error: false });
    } catch (err) {
      setStatus({ text: formatFirebaseError(err), error: true });
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    setStatus({ text: 'Opening Google Sign-In...', error: false });
    try {
      await signInGoogle();
      setStatus({ text: '', error: false });
    } catch (err) {
      setStatus({ text: formatFirebaseError(err), error: true });
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    if (!email.trim() || !email.includes('@')) {
      setStatus({ text: 'Enter your email address above first.', error: true });
      return;
    }
    setBusy(true);
    try {
      await resetPassword(email);
      setStatus({
        text: `Password reset link sent to ${email.trim()}. Check your inbox.`,
        error: false,
      });
    } catch (err) {
      setStatus({ text: formatFirebaseError(err), error: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container account-wrap">
      <section className="account-card" aria-labelledby="account-heading">
        <div className="account-aside">
          <div>
            <span className="kicker">The J&amp;W Account</span>
            <h1>{user ? 'Your Atelier.' : 'Welcome back.'}</h1>
            <p>
              {user
                ? 'Your shopping bag and wishlist sync automatically across devices.'
                : 'Sign in to save your bag, sync your wishlist, and view order status.'}
            </p>
          </div>
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.16)', paddingTop: '18px' }}>
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '22px', display: 'block' }}>
              J&amp;W
            </strong>
            <span style={{ fontSize: '11px', opacity: 0.68, letterSpacing: '0.14em', textTransform: 'uppercase' }}>
              Outerwear · Horology
            </span>
          </div>
        </div>

        <div className="account-panel">
          {user ? (
            <div>
              <span className="kicker">Signed In</span>
              <h2 id="account-heading" className="section-heading">
                {user.displayName || 'J&W Member'}
              </h2>
              <p className="section-lead" style={{ marginBottom: '20px' }}>
                {user.email}
              </p>

              <div className="cta-row" style={{ marginBottom: '28px' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => navigate('store', 'shop')}
                >
                  Continue Shopping
                </button>
                {isAdmin ? (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => navigate('admin')}
                  >
                    Open Admin Console
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => logout()}
                >
                  Sign Out
                </button>
              </div>

              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '20px' }}>
                <span className="kicker">Order History</span>
                {ordersLoading ? (
                  <p className="product-sub">Loading orders...</p>
                ) : ordersError ? (
                  <p className="status-text is-error">{ordersError}</p>
                ) : orders.length === 0 ? (
                  <p className="product-sub">No orders placed yet.</p>
                ) : (
                  <div className="orders-stack">
                    {orders.map((order) => (
                      <article key={order.id} className="order-card">
                        <div className="order-card-head">
                          <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                            #{order.id.slice(0, 8).toUpperCase()}
                          </strong>
                          <span className="order-pill">{order.status}</span>
                        </div>
                        <div className="product-sub" style={{ marginBottom: '6px' }}>
                          {formatOrderDate(order.createdMillis)}
                          {order.shippingAddress?.city
                            ? ` · ${order.shippingAddress.city}, ${order.shippingAddress.postalCode}`
                            : ''}
                        </div>
                        <p style={{ fontSize: '13px', margin: '0 0 6px' }}>
                          {order.items
                            .map((i) => `${i.qty}× ${i.name} (${i.variant})`)
                            .join(', ')}
                        </p>
                        <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '14px' }}>
                          {formatINR(order.subtotal)}
                        </strong>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div>
              <div className="segmented-tabs" role="tablist" aria-label="Account mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signin'}
                  className={`segmented-tab ${mode === 'signin' ? 'is-active' : ''}`}
                  onClick={() => {
                    setMode('signin');
                    setStatus({ text: '', error: false });
                  }}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  className={`segmented-tab ${mode === 'signup' ? 'is-active' : ''}`}
                  onClick={() => {
                    setMode('signup');
                    setStatus({ text: '', error: false });
                  }}
                >
                  Create account
                </button>
              </div>

              <h2 id="account-heading" className="section-heading" style={{ marginBottom: '18px' }}>
                {mode === 'signup' ? 'Create account' : 'Sign in'}
              </h2>

              <form className="form-grid" onSubmit={handleSubmit}>
                {mode === 'signup' ? (
                  <div className="field-group">
                    <label htmlFor="acc-name" className="field-label">
                      Full Name
                    </label>
                    <input
                      id="acc-name"
                      type="text"
                      className="field-input"
                      autoComplete="name"
                      maxLength={120}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                ) : null}

                <div className="field-group">
                  <label htmlFor="acc-email" className="field-label">
                    Email Address
                  </label>
                  <input
                    id="acc-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    className="field-input"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="acc-password" className="field-label">
                    Password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="acc-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      className="field-input"
                      style={{ paddingRight: '68px' }}
                      placeholder="Minimum 6 characters"
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        fontSize: '11px',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        color: 'var(--ink-muted)',
                      }}
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                {mode === 'signin' ? (
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="link-muted"
                      onClick={handleReset}
                      disabled={busy}
                    >
                      Forgot password?
                    </button>
                  </div>
                ) : null}

                <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
                  {mode === 'signup' ? 'Create account' : 'Sign in'}
                </button>
              </form>

              <div className="auth-divider">
                <span>or</span>
              </div>

              <button
                type="button"
                className="btn btn-outline btn-full"
                onClick={handleGoogle}
                disabled={busy}
              >
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.58-5.15 3.58-8.84z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.87-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11A12 12 0 0 0 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.27V6.62H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4-3.11z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4 3.11C6.22 6.88 8.87 4.77 12 4.77z"
                  />
                </svg>
                Continue with Google
              </button>

              <p
                className={`status-text ${status.error ? 'is-error' : ''}`}
                style={{ marginTop: '12px' }}
                role="status"
                aria-live="polite"
              >
                {status.text}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
