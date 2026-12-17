import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { formatFirebaseError, getUserOrders, isConfigured, logout } from '../lib/firebase';
import { compressImageFile, formatINR, formatOrderDate, getProductPriceRange } from '../lib/format';
import type { OrderRecord, SavedAddress } from '../types';

type ProfileTab = 'overview' | 'addresses' | 'wishlist' | 'orders';

interface AddressDraft {
  id?: string;
  label: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault: boolean;
}

const EMPTY_ADDRESS = (defaultName: string, forceDefault: boolean): AddressDraft => ({
  label: 'Home',
  fullName: defaultName,
  phone: '',
  street: '',
  city: '',
  state: '',
  postalCode: '',
  isDefault: forceDefault,
});

export const ProfilePage: React.FC = () => {
  const {
    user,
    isAdmin,
    displayName,
    photoURL,
    savedAddresses,
    defaultAddress,
    updateDisplayName,
    updateProfilePhoto,
    saveAddress,
    deleteAddress,
    setDefaultAddress,
    products,
    wishlist,
    toggleWishlist,
    addToCart,
    setCartOpen,
    openQuickView,
    navigate,
  } = useStore();

  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');

  // Display name & profile photo state
  const [nameInput, setNameInput] = useState(displayName);
  const [nameBusy, setNameBusy] = useState(false);
  const [nameStatus, setNameStatus] = useState<{ text: string; error: boolean }>({
    text: '',
    error: false,
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoUrlInput, setPhotoUrlInput] = useState(
    photoURL && !photoURL.startsWith('data:') ? photoURL : ''
  );
  const [photoError, setPhotoError] = useState(false);
  const [photoStatus, setPhotoStatus] = useState<{ text: string; error: boolean }>({
    text: '',
    error: false,
  });

  // Address form state
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [addressDraft, setAddressDraft] = useState<AddressDraft>(() =>
    EMPTY_ADDRESS(displayName, savedAddresses.length === 0)
  );
  const [addressBusy, setAddressBusy] = useState(false);
  const [addressStatus, setAddressStatus] = useState<{ text: string; error: boolean }>({
    text: '',
    error: false,
  });

  // Orders state
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');

  const uidPrefix = useId();

  useEffect(() => {
    setNameInput(displayName);
  }, [displayName]);

  useEffect(() => {
    setPhotoError(false);
    setPhotoUrlInput(photoURL && !photoURL.startsWith('data:') ? photoURL : '');
  }, [photoURL]);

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

  const savedWishlistProducts = useMemo(
    () =>
      wishlist
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [wishlist, products]
  );

  const initials = useMemo(() => {
    const source = (displayName || user?.email || 'JW').trim();
    const parts = source.split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }, [displayName, user]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setNameStatus({ text: 'Please enter a display name.', error: true });
      return;
    }
    setNameBusy(true);
    setNameStatus({ text: '', error: false });
    try {
      await updateDisplayName(trimmed);
      setNameStatus({ text: 'Display name saved to your profile.', error: false });
    } catch (err) {
      setNameStatus({ text: formatFirebaseError(err), error: true });
    } finally {
      setNameBusy(false);
    }
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    setPhotoStatus({ text: 'Compressing & uploading photo...', error: false });
    try {
      const dataUrl = await compressImageFile(file, 360, 90000);
      await updateProfilePhoto(dataUrl);
      setPhotoStatus({ text: 'Profile picture updated.', error: false });
    } catch (err) {
      setPhotoStatus({ text: formatFirebaseError(err), error: true });
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSavePhotoUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = photoUrlInput.trim();
    if (!trimmed) {
      setPhotoStatus({ text: 'Paste an image URL or upload a photo file.', error: true });
      return;
    }
    setPhotoBusy(true);
    setPhotoStatus({ text: '', error: false });
    try {
      await updateProfilePhoto(trimmed);
      setPhotoStatus({ text: 'Profile picture URL saved.', error: false });
    } catch (err) {
      setPhotoStatus({ text: formatFirebaseError(err), error: true });
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    setPhotoBusy(true);
    setPhotoStatus({ text: '', error: false });
    try {
      await updateProfilePhoto('');
      setPhotoStatus({ text: 'Profile picture removed.', error: false });
    } catch (err) {
      setPhotoStatus({ text: formatFirebaseError(err), error: true });
    } finally {
      setPhotoBusy(false);
    }
  };

  const openAddAddress = () => {
    setAddressDraft(EMPTY_ADDRESS(displayName || '', savedAddresses.length === 0));
    setAddressStatus({ text: '', error: false });
    setAddressFormOpen(true);
  };

  const openEditAddress = (addr: SavedAddress) => {
    setAddressDraft({
      id: addr.id,
      label: addr.label,
      fullName: addr.fullName,
      phone: addr.phone,
      street: addr.street,
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      isDefault: addr.isDefault,
    });
    setAddressStatus({ text: '', error: false });
    setAddressFormOpen(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddressBusy(true);
    setAddressStatus({ text: '', error: false });
    try {
      await saveAddress({
        id: addressDraft.id,
        label: addressDraft.label.trim() || 'Address',
        fullName: addressDraft.fullName.trim(),
        phone: addressDraft.phone.trim(),
        street: addressDraft.street.trim(),
        city: addressDraft.city.trim(),
        state: addressDraft.state.trim(),
        postalCode: addressDraft.postalCode.trim(),
        isDefault: addressDraft.isDefault,
      });
      setAddressFormOpen(false);
      setAddressStatus({ text: '', error: false });
    } catch (err) {
      setAddressStatus({ text: formatFirebaseError(err), error: true });
    } finally {
      setAddressBusy(false);
    }
  };

  const handleSetDefault = async (addressId: string) => {
    setAddressBusy(true);
    setAddressStatus({ text: '', error: false });
    try {
      await setDefaultAddress(addressId);
    } catch (err) {
      setAddressStatus({ text: formatFirebaseError(err), error: true });
    } finally {
      setAddressBusy(false);
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    setAddressBusy(true);
    setAddressStatus({ text: '', error: false });
    try {
      await deleteAddress(addressId);
      if (addressDraft.id === addressId) {
        setAddressFormOpen(false);
      }
    } catch (err) {
      setAddressStatus({ text: formatFirebaseError(err), error: true });
    } finally {
      setAddressBusy(false);
    }
  };

  const tabs: { id: ProfileTab; label: string; count?: number }[] = [
    { id: 'overview', label: 'Profile' },
    { id: 'addresses', label: 'Addresses', count: savedAddresses.length },
    { id: 'wishlist', label: 'Wishlist', count: savedWishlistProducts.length },
    { id: 'orders', label: 'Orders', count: orders.length },
  ];

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = tabs.findIndex((t) => t.id === activeTab);
    if (idx === -1) return;
    let nextTab: ProfileTab | null = null;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextTab = tabs[(idx + 1) % tabs.length].id;
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      nextTab = tabs[(idx - 1 + tabs.length) % tabs.length].id;
    }
    if (nextTab) {
      setActiveTab(nextTab);
      window.requestAnimationFrame(() => {
        document.getElementById(`${uidPrefix}-tab-${nextTab}`)?.focus();
      });
    }
  };

  return (
    <div className="container profile-wrap">
      <section className="profile-shell" aria-labelledby="profile-heading">
        <aside className="profile-sidebar">
          <div>
            <div className="profile-avatar" aria-hidden={!(photoURL && !photoError)}>
              {photoURL && !photoError ? (
                <img
                  src={photoURL}
                  alt={displayName ? `${displayName} profile picture` : 'Profile picture'}
                  className="profile-avatar-img"
                  onError={() => setPhotoError(true)}
                />
              ) : (
                initials
              )}
            </div>
            <span className="kicker profile-kicker">Member Atelier</span>
            <h1 id="profile-heading">{displayName || 'J&W Member'}</h1>
            <p className="profile-email">{user?.email || 'Preview session'}</p>
          </div>

          <dl className="profile-stats">
            <div>
              <dt>Addresses</dt>
              <dd>{savedAddresses.length}</dd>
            </div>
            <div>
              <dt>Wishlist</dt>
              <dd>{savedWishlistProducts.length}</dd>
            </div>
            <div>
              <dt>Orders</dt>
              <dd>{orders.length}</dd>
            </div>
          </dl>

          <div className="profile-side-actions">
            <button
              type="button"
              className="btn btn-sm btn-full profile-side-primary"
              onClick={() => navigate('store', 'shop')}
            >
              Continue Shopping
            </button>
            {isAdmin ? (
              <button
                type="button"
                className="btn btn-outline btn-sm btn-full profile-side-outline"
                onClick={() => navigate('admin')}
              >
                Open Admin Console
              </button>
            ) : null}
            {user ? (
              <button
                type="button"
                className="btn btn-outline btn-sm btn-full profile-side-outline"
                onClick={() => logout()}
              >
                Sign Out
              </button>
            ) : null}
          </div>
        </aside>

        <div className="profile-main">
          <div
            className="profile-tabs"
            role="tablist"
            aria-label="Profile sections"
            onKeyDown={handleTabKeyDown}
          >
            {tabs.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`${uidPrefix}-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  className={`profile-tab ${selected ? 'is-active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' ? (
                    <span className="profile-tab-count">{tab.count}</span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* 1. Profile & Display Name Panel */}
          <div
            role="tabpanel"
            aria-labelledby={`${uidPrefix}-tab-overview`}
            hidden={activeTab !== 'overview'}
          >
            <div className="profile-section-grid">
              <div className="profile-card">
                <span className="kicker">Identity</span>
                <h2 className="section-heading" style={{ fontSize: '22px', marginBottom: '6px' }}>
                  Profile Picture &amp; Name
                </h2>
                <p className="product-sub" style={{ marginBottom: '18px' }}>
                  Customize your avatar and display name across your J&amp;W account.
                </p>

                <div className="profile-photo-box">
                  <div className="profile-photo-preview" aria-hidden={!(photoURL && !photoError)}>
                    {photoURL && !photoError ? (
                      <img
                        src={photoURL}
                        alt={displayName ? `${displayName} preview` : 'Profile preview'}
                        onError={() => setPhotoError(true)}
                      />
                    ) : (
                      initials
                    )}
                  </div>

                  <div className="profile-photo-controls">
                    <div className="cta-row" style={{ gap: '8px' }}>
                      <input
                        ref={fileInputRef}
                        id={`${uidPrefix}-photo-file`}
                        type="file"
                        accept="image/*"
                        className="visually-hidden"
                        onChange={handlePhotoFileChange}
                      />
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={photoBusy}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        {photoBusy ? 'Uploading...' : 'Upload Photo'}
                      </button>
                      {photoURL ? (
                        <button
                          type="button"
                          className="link-muted"
                          disabled={photoBusy}
                          onClick={handleRemovePhoto}
                        >
                          Remove
                        </button>
                      ) : null}
                    </div>

                    <form className="profile-photo-url-row" onSubmit={handleSavePhotoUrl}>
                      <label htmlFor={`${uidPrefix}-photo-url`} className="visually-hidden">
                        Profile picture image URL
                      </label>
                      <input
                        id={`${uidPrefix}-photo-url`}
                        name="photoUrl"
                        type="url"
                        className="field-input"
                        placeholder="Or paste image URL (https://...)"
                        value={photoUrlInput}
                        onChange={(e) => {
                          setPhotoUrlInput(e.target.value);
                          if (photoStatus.text) setPhotoStatus({ text: '', error: false });
                        }}
                      />
                      <button
                        type="submit"
                        className="btn btn-outline btn-sm"
                        disabled={photoBusy}
                      >
                        Apply
                      </button>
                    </form>

                    {photoStatus.text ? (
                      <p
                        className={`status-text ${photoStatus.error ? 'is-error' : ''}`}
                        style={{ marginTop: '8px', marginBottom: 0 }}
                        role="status"
                        aria-live="polite"
                      >
                        {photoStatus.text}
                      </p>
                    ) : null}
                  </div>
                </div>

                <form className="form-grid" onSubmit={handleSaveName}>
                  <div className="field-group">
                    <label htmlFor={`${uidPrefix}-display-name`} className="field-label">
                      Full / Display Name
                    </label>
                    <input
                      id={`${uidPrefix}-display-name`}
                      name="displayName"
                      type="text"
                      className="field-input"
                      autoComplete="name"
                      maxLength={120}
                      value={nameInput}
                      onChange={(e) => {
                        setNameInput(e.target.value);
                        if (nameStatus.text) setNameStatus({ text: '', error: false });
                      }}
                      required
                    />
                  </div>

                  <div className="field-group">
                    <label htmlFor={`${uidPrefix}-email`} className="field-label">
                      Account Email
                    </label>
                    <input
                      id={`${uidPrefix}-email`}
                      type="email"
                      className="field-input"
                      value={user?.email || ''}
                      disabled
                      readOnly
                    />
                  </div>

                  <div className="cta-row">
                    <button type="submit" className="btn btn-primary btn-sm" disabled={nameBusy}>
                      {nameBusy ? 'Saving...' : 'Save Display Name'}
                    </button>
                  </div>

                  <p
                    className={`status-text ${nameStatus.error ? 'is-error' : ''}`}
                    role="status"
                    aria-live="polite"
                  >
                    {nameStatus.text}
                  </p>
                </form>
              </div>

              <div className="profile-card">
                <div className="profile-card-head">
                  <div>
                    <span className="kicker">Shipping</span>
                    <h3 style={{ margin: 0, fontSize: '18px' }}>Default Address</h3>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setActiveTab('addresses')}
                  >
                    Manage ({savedAddresses.length})
                  </button>
                </div>

                {defaultAddress ? (
                  <div className="address-summary-box">
                    <div className="address-card-badges">
                      <span className="address-label-pill">{defaultAddress.label}</span>
                      <span className="order-pill">Default</span>
                    </div>
                    <strong>{defaultAddress.fullName}</strong>
                    <p>{defaultAddress.street}</p>
                    <p>
                      {defaultAddress.city}, {defaultAddress.state} {defaultAddress.postalCode}
                    </p>
                    <p className="product-sub">{defaultAddress.phone}</p>
                  </div>
                ) : (
                  <div className="empty-inline">
                    <p className="product-sub" style={{ marginBottom: '12px' }}>
                      No shipping addresses saved yet. Add an address to prefill checkout.
                    </p>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setActiveTab('addresses');
                        openAddAddress();
                      }}
                    >
                      Add First Address
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 2. Addresses Panel */}
          <div
            role="tabpanel"
            aria-labelledby={`${uidPrefix}-tab-addresses`}
            hidden={activeTab !== 'addresses'}
          >
            <div className="profile-card-head" style={{ marginBottom: '18px' }}>
              <div>
                <span className="kicker">Address Book ({savedAddresses.length}/10)</span>
                <h2 className="section-heading" style={{ fontSize: '22px', marginBottom: 0 }}>
                  Saved Shipping Addresses
                </h2>
              </div>
              {savedAddresses.length < 10 && !addressFormOpen ? (
                <button type="button" className="btn btn-primary btn-sm" onClick={openAddAddress}>
                  + Add New Address
                </button>
              ) : null}
            </div>

            {addressFormOpen ? (
              <form
                className="profile-card address-form-card"
                onSubmit={handleSaveAddress}
                aria-labelledby={`${uidPrefix}-addr-form-heading`}
              >
                <div className="profile-card-head" style={{ marginBottom: '14px' }}>
                  <h3 id={`${uidPrefix}-addr-form-heading`} style={{ margin: 0, fontSize: '18px' }}>
                    {addressDraft.id ? 'Edit Address' : 'Add New Address'}
                  </h3>
                  <button
                    type="button"
                    className="link-muted"
                    onClick={() => setAddressFormOpen(false)}
                  >
                    Cancel
                  </button>
                </div>

                <div className="form-grid">
                  <div className="form-row-2">
                    <div className="field-group">
                      <label htmlFor={`${uidPrefix}-addr-label`} className="field-label">
                        Address Label
                      </label>
                      <input
                        id={`${uidPrefix}-addr-label`}
                        name="addressLabel"
                        type="text"
                        list={`${uidPrefix}-label-presets`}
                        className="field-input"
                        placeholder="Home, Office, Studio..."
                        maxLength={40}
                        value={addressDraft.label}
                        onChange={(e) =>
                          setAddressDraft((prev) => ({ ...prev, label: e.target.value }))
                        }
                        required
                      />
                      <datalist id={`${uidPrefix}-label-presets`}>
                        <option value="Home" />
                        <option value="Office" />
                        <option value="Studio" />
                        <option value="Other" />
                      </datalist>
                    </div>

                    <div className="field-group">
                      <label htmlFor={`${uidPrefix}-addr-name`} className="field-label">
                        Recipient Full Name
                      </label>
                      <input
                        id={`${uidPrefix}-addr-name`}
                        name="fullName"
                        type="text"
                        autoComplete="name"
                        className="field-input"
                        maxLength={120}
                        value={addressDraft.fullName}
                        onChange={(e) =>
                          setAddressDraft((prev) => ({ ...prev, fullName: e.target.value }))
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="form-row-2">
                    <div className="field-group">
                      <label htmlFor={`${uidPrefix}-addr-phone`} className="field-label">
                        Phone Number
                      </label>
                      <input
                        id={`${uidPrefix}-addr-phone`}
                        name="phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        className="field-input"
                        placeholder="+91 98765 43210"
                        maxLength={30}
                        value={addressDraft.phone}
                        onChange={(e) =>
                          setAddressDraft((prev) => ({ ...prev, phone: e.target.value }))
                        }
                        required
                      />
                    </div>

                    <div className="field-group">
                      <label htmlFor={`${uidPrefix}-addr-postal`} className="field-label">
                        PIN / Postal Code
                      </label>
                      <input
                        id={`${uidPrefix}-addr-postal`}
                        name="postalCode"
                        type="text"
                        inputMode="numeric"
                        autoComplete="postal-code"
                        className="field-input"
                        maxLength={20}
                        value={addressDraft.postalCode}
                        onChange={(e) =>
                          setAddressDraft((prev) => ({ ...prev, postalCode: e.target.value }))
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="field-group">
                    <label htmlFor={`${uidPrefix}-addr-street`} className="field-label">
                      Street Address
                    </label>
                    <textarea
                      id={`${uidPrefix}-addr-street`}
                      name="street"
                      autoComplete="street-address"
                      className="field-input"
                      rows={2}
                      maxLength={250}
                      placeholder="House/flat no., building, street, landmark"
                      value={addressDraft.street}
                      onChange={(e) =>
                        setAddressDraft((prev) => ({ ...prev, street: e.target.value }))
                      }
                      required
                    />
                  </div>

                  <div className="form-row-2">
                    <div className="field-group">
                      <label htmlFor={`${uidPrefix}-addr-city`} className="field-label">
                        City
                      </label>
                      <input
                        id={`${uidPrefix}-addr-city`}
                        name="city"
                        type="text"
                        autoComplete="address-level2"
                        className="field-input"
                        maxLength={100}
                        value={addressDraft.city}
                        onChange={(e) =>
                          setAddressDraft((prev) => ({ ...prev, city: e.target.value }))
                        }
                        required
                      />
                    </div>

                    <div className="field-group">
                      <label htmlFor={`${uidPrefix}-addr-state`} className="field-label">
                        State
                      </label>
                      <input
                        id={`${uidPrefix}-addr-state`}
                        name="state"
                        type="text"
                        autoComplete="address-level1"
                        className="field-input"
                        maxLength={100}
                        value={addressDraft.state}
                        onChange={(e) =>
                          setAddressDraft((prev) => ({ ...prev, state: e.target.value }))
                        }
                        required
                      />
                    </div>
                  </div>

                  <label className="checkbox-inline" htmlFor={`${uidPrefix}-addr-default`}>
                    <input
                      id={`${uidPrefix}-addr-default`}
                      type="checkbox"
                      checked={addressDraft.isDefault}
                      onChange={(e) =>
                        setAddressDraft((prev) => ({ ...prev, isDefault: e.target.checked }))
                      }
                    />
                    <span>Set as my default shipping address</span>
                  </label>

                  <p
                    className={`status-text ${addressStatus.error ? 'is-error' : ''}`}
                    role="status"
                    aria-live="polite"
                  >
                    {addressStatus.text}
                  </p>

                  <div className="cta-row">
                    <button type="submit" className="btn btn-primary btn-sm" disabled={addressBusy}>
                      {addressBusy
                        ? 'Saving...'
                        : addressDraft.id
                          ? 'Update Address'
                          : 'Save Address'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setAddressFormOpen(false)}
                      disabled={addressBusy}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </form>
            ) : null}

            {savedAddresses.length === 0 ? (
              !addressFormOpen ? (
                <div className="profile-card empty-state" style={{ paddingBlock: '36px' }}>
                  <p style={{ marginBottom: '16px' }}>
                    You haven&apos;t saved any delivery addresses yet. Add multiple addresses for
                    home, studio, or office and set one as your default.
                  </p>
                  <button type="button" className="btn btn-primary btn-sm" onClick={openAddAddress}>
                    Add Shipping Address
                  </button>
                </div>
              ) : null
            ) : (
              <div className="address-grid">
                {savedAddresses.map((addr) => (
                  <article
                    key={addr.id}
                    className={`address-card ${addr.isDefault ? 'is-default' : ''}`}
                  >
                    <div className="address-card-head">
                      <div className="address-card-badges">
                        <span className="address-label-pill">{addr.label}</span>
                        {addr.isDefault ? <span className="order-pill">Default</span> : null}
                      </div>
                    </div>
                    <strong className="address-name">{addr.fullName}</strong>
                    <p className="address-lines">
                      {addr.street}
                      <br />
                      {addr.city}, {addr.state} {addr.postalCode}
                    </p>
                    <p className="product-sub" style={{ marginBottom: '14px' }}>
                      {addr.phone}
                    </p>

                    <div className="address-card-actions">
                      {!addr.isDefault ? (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={addressBusy}
                          onClick={() => handleSetDefault(addr.id)}
                        >
                          Set as Default
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={addressBusy}
                        onClick={() => openEditAddress(addr)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="link-muted"
                        disabled={addressBusy}
                        onClick={() => handleDeleteAddress(addr.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* 3. Wishlist Panel */}
          <div
            role="tabpanel"
            aria-labelledby={`${uidPrefix}-tab-wishlist`}
            hidden={activeTab !== 'wishlist'}
          >
            <div className="profile-card-head" style={{ marginBottom: '18px' }}>
              <div>
                <span className="kicker">Saved Pieces ({savedWishlistProducts.length})</span>
                <h2 className="section-heading" style={{ fontSize: '22px', marginBottom: 0 }}>
                  Your Wishlist
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => navigate('store', 'shop')}
              >
                Browse Store
              </button>
            </div>

            {savedWishlistProducts.length === 0 ? (
              <div className="profile-card empty-state" style={{ paddingBlock: '36px' }}>
                <p style={{ marginBottom: '16px' }}>
                  Your wishlist is currently empty. Tap the heart icon on any jacket or timepiece to
                  keep it here.
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => navigate('store', 'shop')}
                >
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
                        onClick={() => openQuickView(product.id)}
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
                                onClick={() => openQuickView(product.id)}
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
                              addToCart(product.id);
                              setCartOpen(true);
                            }}
                          >
                            {outOfStock ? 'Sold Out' : 'Add to Bag'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => openQuickView(product.id)}
                          >
                            Quick View
                          </button>
                          <button
                            type="button"
                            className="link-muted"
                            onClick={() => toggleWishlist(product.id)}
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
          </div>

          {/* 4. Order History Panel */}
          <div
            role="tabpanel"
            aria-labelledby={`${uidPrefix}-tab-orders`}
            hidden={activeTab !== 'orders'}
          >
            <span className="kicker">Order History ({orders.length})</span>
            <h2 className="section-heading" style={{ fontSize: '22px', marginBottom: '14px' }}>
              Recent Orders
            </h2>

            {ordersLoading ? (
              <p className="product-sub">Loading orders...</p>
            ) : ordersError ? (
              <p className="status-text is-error">{ordersError}</p>
            ) : orders.length === 0 ? (
              <div className="profile-card empty-state" style={{ paddingBlock: '36px' }}>
                <p style={{ marginBottom: '16px' }}>No orders placed yet.</p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => navigate('store', 'shop')}
                >
                  Shop Collection
                </button>
              </div>
            ) : (
              <div className="orders-stack" style={{ maxHeight: 'none' }}>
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
                      {order.items.map((i) => `${i.qty}× ${i.name} (${i.variant})`).join(', ')}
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
      </section>
    </div>
  );
};
