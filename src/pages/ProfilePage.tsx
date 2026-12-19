import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  AddressesTab,
  createEmptyAddressDraft,
  type AddressDraft,
} from '../components/profile/AddressesTab';
import { OrdersTab } from '../components/profile/OrdersTab';
import { ProfileOverviewTab } from '../components/profile/ProfileOverviewTab';
import { WishlistTab } from '../components/profile/WishlistTab';
import { useStore } from '../context/StoreContext';
import { formatFirebaseError, isConfigured, logout, subscribeUserOrders } from '../lib/firebase';
import type { OrderRecord } from '../types';

type ProfileTab = 'overview' | 'addresses' | 'wishlist' | 'orders';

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
  const [photoError, setPhotoError] = useState(false);

  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [addressDraft, setAddressDraft] = useState<AddressDraft>(() =>
    createEmptyAddressDraft(displayName, savedAddresses.length === 0)
  );

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');

  const uidPrefix = useId();

  useEffect(() => {
    setPhotoError(false);
  }, [photoURL]);

  useEffect(() => {
    if (!user || !isConfigured()) {
      setOrders([]);
      setOrdersLoading(false);
      setOrdersError('');
      return;
    }
    setOrdersLoading(true);
    setOrdersError('');
    const unsub = subscribeUserOrders(
      user.uid,
      (list) => {
        setOrders(list);
        setOrdersLoading(false);
        setOrdersError('');
      },
      (err) => {
        setOrdersError(formatFirebaseError(err));
        setOrdersLoading(false);
      }
    );
    return () => unsub();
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

          <div
            role="tabpanel"
            aria-labelledby={`${uidPrefix}-tab-overview`}
            hidden={activeTab !== 'overview'}
          >
            <ProfileOverviewTab
              uidPrefix={uidPrefix}
              userEmail={user?.email || ''}
              displayName={displayName}
              photoURL={photoURL}
              initials={initials}
              photoError={photoError}
              onPhotoError={() => setPhotoError(true)}
              defaultAddress={defaultAddress}
              savedAddressCount={savedAddresses.length}
              updateDisplayName={updateDisplayName}
              updateProfilePhoto={updateProfilePhoto}
              onOpenAddresses={() => setActiveTab('addresses')}
              onAddFirstAddress={() => {
                setAddressDraft(
                  createEmptyAddressDraft(displayName || '', savedAddresses.length === 0)
                );
                setAddressFormOpen(true);
                setActiveTab('addresses');
              }}
            />
          </div>

          <div
            role="tabpanel"
            aria-labelledby={`${uidPrefix}-tab-addresses`}
            hidden={activeTab !== 'addresses'}
          >
            <AddressesTab
              uidPrefix={uidPrefix}
              displayName={displayName}
              savedAddresses={savedAddresses}
              addressFormOpen={addressFormOpen}
              setAddressFormOpen={setAddressFormOpen}
              addressDraft={addressDraft}
              setAddressDraft={setAddressDraft}
              saveAddress={saveAddress}
              deleteAddress={deleteAddress}
              setDefaultAddress={setDefaultAddress}
            />
          </div>

          <div
            role="tabpanel"
            aria-labelledby={`${uidPrefix}-tab-wishlist`}
            hidden={activeTab !== 'wishlist'}
          >
            <WishlistTab
              savedWishlistProducts={savedWishlistProducts}
              onBrowseStore={() => navigate('store', 'shop')}
              onQuickView={openQuickView}
              onAddToCart={addToCart}
              onOpenCart={() => setCartOpen(true)}
              onToggleWishlist={toggleWishlist}
            />
          </div>

          <div
            role="tabpanel"
            aria-labelledby={`${uidPrefix}-tab-orders`}
            hidden={activeTab !== 'orders'}
          >
            <OrdersTab
              orders={orders}
              ordersLoading={ordersLoading}
              ordersError={ordersError}
              onShopCollection={() => navigate('store', 'shop')}
            />
          </div>
        </div>
      </section>
    </div>
  );
};
