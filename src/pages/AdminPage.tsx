import React, { useEffect, useState } from 'react';
import { AnnouncementTab } from '../components/admin/AnnouncementTab';
import { ArrangeTab } from '../components/admin/ArrangeTab';
import { HeroTab } from '../components/admin/HeroTab';
import { InventoryTab } from '../components/admin/InventoryTab';
import { OrderDetailDialog } from '../components/admin/OrderDetailDialog';
import { OrdersTab } from '../components/admin/OrdersTab';
import { PaymentsTab } from '../components/admin/PaymentsTab';
import { ProductEditorDialog } from '../components/admin/ProductEditorDialog';
import { createEmptyProductForm, type AdminTab, type ProductFormState } from '../components/admin/types';
import { useStore } from '../context/StoreContext';
import {
  formatFirebaseError,
  getAdminAccessStatus,
  logout,
  subscribeAllOrders,
} from '../lib/firebase';
import type { AdminAccessStatus, OrderRecord, Product } from '../types';

export const AdminPage: React.FC = () => {
  const {
    user,
    authReady,
    products,
    hasCloudCatalog,
    hero,
    announcement,
    paymentSettings,
    navigate,
    showToast,
  } = useStore();

  const cloudProducts = hasCloudCatalog ? products : [];

  const [access, setAccess] = useState<AdminAccessStatus>({
    isAdmin: false,
    reason: 'not-signed-in',
  });
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('inventory');

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [isNewProduct, setIsNewProduct] = useState(true);
  const [initialForm, setInitialForm] = useState<ProductFormState>(() =>
    createEmptyProductForm(1)
  );

  const checkAccess = async (uid?: string) => {
    setCheckingAccess(true);
    try {
      const res = await getAdminAccessStatus(uid);
      setAccess(res);
    } catch (err) {
      setAccess({
        isAdmin: false,
        reason: 'error',
        message: formatFirebaseError(err),
      });
    } finally {
      setCheckingAccess(false);
    }
  };

  useEffect(() => {
    if (!authReady) return;
    checkAccess(user?.uid);
  }, [user, authReady]);

  useEffect(() => {
    if (!access.isAdmin) return;
    const unsubOrd = subscribeAllOrders(
      (items) => setOrders(items),
      (err) => showToast(formatFirebaseError(err))
    );
    return () => {
      unsubOrd();
    };
  }, [access.isAdmin, showToast]);

  const openCreateModal = () => {
    setIsNewProduct(true);
    setInitialForm(createEmptyProductForm(cloudProducts.length + 1));
    setEditorOpen(true);
  };

  const openEditModal = (item: Product) => {
    setIsNewProduct(false);
    const initialVariantPrices: Record<string, string> = {};
    if (item.variantPrices) {
      Object.entries(item.variantPrices).forEach(([key, val]) => {
        if (typeof val === 'number' && Number.isFinite(val)) {
          initialVariantPrices[key] = String(val);
        }
      });
    }
    setInitialForm({
      id: item.id,
      name: item.name,
      category: item.category,
      badge: item.badge || '',
      price: String(item.price),
      variantPrices: initialVariantPrices,
      stockStatus: item.stockStatus,
      stockCount: String(item.stockCount),
      subtitle: item.subtitle || '',
      variantLabel: item.variantLabel || 'Select Size',
      variants: item.variants.join(', '),
      imagesText: (item.images.length > 0 ? item.images : [item.image]).join('\n'),
      description: item.description || '',
      highlightsText: item.highlights.join('\n'),
      sortOrder: item.sortOrder,
    });
    setEditorOpen(true);
  };

  if (!authReady || checkingAccess) {
    return (
      <div className="container admin-wrap">
        <div className="kpi-card" style={{ maxWidth: '540px', marginInline: 'auto' }}>
          <span className="kicker">Verifying Access</span>
          <h1 className="section-heading">Checking Admin Session</h1>
          <p className="section-lead">Connecting to Firebase Authentication and Firestore...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container admin-wrap">
        <div className="kpi-card" style={{ maxWidth: '540px', marginInline: 'auto' }}>
          <span className="kicker">Restricted Console</span>
          <h1 className="section-heading">Admin Sign In Required</h1>
          <p className="section-lead" style={{ marginBottom: '20px' }}>
            Please sign in with your authorized store administrator account to manage inventory,
            orders, and hero banners.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('account')}>
            Go to Sign In
          </button>
        </div>
      </div>
    );
  }

  if (!access.isAdmin) {
    return (
      <div className="container admin-wrap">
        <div className="kpi-card" style={{ maxWidth: '640px', marginInline: 'auto' }}>
          <span className="kicker">Admin Access Required</span>
          <h1 className="section-heading">Account Not Authorized Yet</h1>
          <p className="section-lead" style={{ marginBottom: '16px' }}>
            {access.message ? (
              access.message
            ) : (
              <>
                Signed in as <strong>{user.email || user.uid}</strong>, but no document exists at{' '}
                <code>admins/{user.uid}</code>.
              </>
            )}
          </p>
          <div
            style={{
              padding: '12px 14px',
              background: 'var(--bg-surface)',
              borderRadius: 'var(--radius-sm)',
              marginBottom: '16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <code style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>{user.uid}</code>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                navigator.clipboard
                  .writeText(user.uid)
                  .then(() => showToast('UID copied to clipboard'))
                  .catch(() => showToast('Could not copy UID'));
              }}
            >
              Copy UID
            </button>
          </div>
          <div className="cta-row">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => checkAccess(user.uid)}
            >
              Re-check Access
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => logout()}>
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container admin-wrap">
      <div className="admin-top">
        <div>
          <span className="kicker">Store Management</span>
          <h1 className="section-heading">J&amp;W Admin Console</h1>
          <p className="section-lead">
            Manage live inventory, pricing, display order, hero showcase, announcement bar, and
            customer orders.
          </p>
        </div>
      </div>

      <div className="segmented-tabs" role="tablist" aria-label="Admin sections">
        {(
          [
            ['inventory', `Inventory (${cloudProducts.length})`],
            ['orders', `Orders (${orders.length})`],
            ['payments', 'Payments'],
            ['arrange', 'Arrange Order'],
            ['hero', 'Hero Banner'],
            ['announcement', 'Announcement Bar'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={activeTab === key}
            className={`segmented-tab ${activeTab === key ? 'is-active' : ''}`}
            onClick={() => setActiveTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'inventory' ? (
        <InventoryTab
          cloudProducts={cloudProducts}
          showToast={showToast}
          onOpenCreate={openCreateModal}
          onOpenEdit={openEditModal}
        />
      ) : null}

      {activeTab === 'orders' ? (
        <OrdersTab
          orders={orders}
          showToast={showToast}
          onSelectOrder={setSelectedOrder}
        />
      ) : null}

      {activeTab === 'payments' ? (
        <PaymentsTab paymentSettings={paymentSettings} showToast={showToast} />
      ) : null}

      {activeTab === 'arrange' ? (
        <ArrangeTab cloudProducts={cloudProducts} showToast={showToast} />
      ) : null}

      {activeTab === 'hero' ? <HeroTab hero={hero} showToast={showToast} /> : null}

      {activeTab === 'announcement' ? (
        <AnnouncementTab announcement={announcement} showToast={showToast} />
      ) : null}

      <ProductEditorDialog
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        isNewProduct={isNewProduct}
        initialForm={initialForm}
        showToast={showToast}
      />

      <OrderDetailDialog
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        showToast={showToast}
      />
    </div>
  );
};
