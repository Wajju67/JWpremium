import React, { useEffect, useState } from 'react';
import { NativeDialog } from '../components/NativeDialog';
import { useStore } from '../context/StoreContext';
import {
  DEFAULT_ANNOUNCEMENT,
  DEFAULT_HERO,
  DEFAULT_HERO_SLIDES,
  PRESET_IMAGES,
  STARTER_PRODUCTS,
} from '../data/starterProducts';
import {
  deleteProduct,
  formatFirebaseError,
  getAdminAccessStatus,
  logout,
  resetAnnouncementContent,
  resetHeroContent,
  saveAnnouncementContent,
  saveHeroContent,
  saveProductOrder,
  seedDefaultProducts,
  subscribeAllOrders,
  subscribeCatalogProducts,
  updateOrderStatus,
  updateProductFields,
  upsertProduct,
} from '../lib/firebase';
import {
  compressImageFile,
  formatINR,
  formatOrderDate,
  getProductPriceRange,
  slugify,
} from '../lib/format';
import type {
  AdminAccessStatus,
  AnnouncementContent,
  HeroCategory,
  HeroSlide,
  OrderRecord,
  OrderStatus,
  Product,
  ProductCategory,
  StockStatus,
} from '../types';

type AdminTab = 'inventory' | 'orders' | 'arrange' | 'hero' | 'announcement';

const ANNOUNCEMENT_PRESETS: ReadonlyArray<{
  label: string;
  backgroundColor: string;
  textColor: string;
}> = [
  { label: 'Theme Auto', backgroundColor: '', textColor: '' },
  { label: 'Charcoal & Ivory', backgroundColor: '#171614', textColor: '#f8f6f1' },
  { label: 'Atelier Bronze', backgroundColor: '#9a6b42', textColor: '#ffffff' },
  { label: 'Ivory & Charcoal', backgroundColor: '#efeae1', textColor: '#171614' },
  { label: 'Forest & Cream', backgroundColor: '#1f3a2e', textColor: '#f6f3ec' },
  { label: 'Burgundy & Gold', backgroundColor: '#4a1c24', textColor: '#f9e6c4' },
];

export const AdminPage: React.FC = () => {
  const { user, authReady, hero, announcement, navigate, showToast } = useStore();

  const [access, setAccess] = useState<AdminAccessStatus>({
    isAdmin: false,
    reason: 'not-signed-in',
  });
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('inventory');

  const [cloudProducts, setCloudProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [searchInv, setSearchInv] = useState('');
  const [searchOrd, setSearchOrd] = useState('');
  const [statusOrdFilter, setStatusOrdFilter] = useState<'all' | OrderStatus>('all');

  // Product Editor Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [isNewProduct, setIsNewProduct] = useState(true);
  const [editForm, setEditForm] = useState({
    id: '',
    name: '',
    category: 'jackets' as ProductCategory,
    badge: '',
    price: '499',
    variantPrices: {} as Record<string, string>,
    stockStatus: 'in_stock' as StockStatus,
    stockCount: '12',
    subtitle: '',
    variantLabel: 'Select Size',
    variants: 'S, M, L, XL',
    imagesText: 'images/jw-jacket-1.jpg',
    description: '',
    highlightsText: '',
    sortOrder: 1,
  });
  const [savingProduct, setSavingProduct] = useState(false);
  const [editorError, setEditorError] = useState('');

  // Order detail modal
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);

  // Arrange Order state
  const [arrangedIds, setArrangedIds] = useState<string[]>([]);
  const [savingOrder, setSavingOrder] = useState(false);

  // Hero Editor state (supports multiple slides)
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>(DEFAULT_HERO_SLIDES);
  const [selectedSlideIdx, setSelectedSlideIdx] = useState(0);
  const [heroAutoSeconds, setHeroAutoSeconds] = useState(6);
  const [savingHero, setSavingHero] = useState(false);

  // Announcement Bar Editor state
  const [annForm, setAnnForm] = useState<AnnouncementContent>(DEFAULT_ANNOUNCEMENT);
  const [savingAnn, setSavingAnn] = useState(false);

  useEffect(() => {
    const incomingSlides =
      Array.isArray(hero.banners) && hero.banners.length > 0
        ? hero.banners
        : [
            {
              id: 'hero-1',
              eyebrow: hero.eyebrow,
              titleLine1: hero.titleLine1,
              titleLine2: hero.titleLine2,
              subtitle: hero.subtitle,
              image: hero.image,
              imageAlt: hero.imageAlt,
              primaryCtaLabel: hero.primaryCtaLabel,
              primaryCtaCategory: hero.primaryCtaCategory,
              secondaryCtaLabel: hero.secondaryCtaLabel,
              secondaryCtaCategory: hero.secondaryCtaCategory,
            },
          ];
    setHeroSlides(incomingSlides);
    setSelectedSlideIdx((prev) => Math.min(prev, Math.max(0, incomingSlides.length - 1)));
    setHeroAutoSeconds(typeof hero.autoRotateSeconds === 'number' ? hero.autoRotateSeconds : 6);
  }, [hero]);

  useEffect(() => {
    setAnnForm(announcement);
  }, [announcement]);

  const checkAccess = async (uid?: string) => {
    setCheckingAccess(true);
    const res = await getAdminAccessStatus(uid);
    setAccess(res);
    setCheckingAccess(false);
  };

  useEffect(() => {
    if (!authReady) return;
    checkAccess(user?.uid);
  }, [user, authReady]);

  useEffect(() => {
    if (!access.isAdmin) return;
    const unsubProd = subscribeCatalogProducts((items) => {
      setCloudProducts(items);
      setArrangedIds(items.map((i) => i.id));
    });
    const unsubOrd = subscribeAllOrders((items) => {
      setOrders(items);
    });
    return () => {
      unsubProd();
      unsubOrd();
    };
  }, [access.isAdmin]);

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
            Signed in as <strong>{user.email || user.uid}</strong>, but no document exists at{' '}
            <code>admins/{user.uid}</code>.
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
                navigator.clipboard.writeText(user.uid);
                showToast('UID copied to clipboard');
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

  const openCreateModal = () => {
    setIsNewProduct(true);
    setEditorError('');
    setEditForm({
      id: '',
      name: '',
      category: 'jackets',
      badge: '',
      price: '',
      variantPrices: {},
      stockStatus: 'in_stock',
      stockCount: '12',
      subtitle: '',
      variantLabel: 'Select Size',
      variants: 'S, M, L, XL',
      imagesText: 'images/jw-jacket-1.jpg',
      description: '',
      highlightsText: '',
      sortOrder: cloudProducts.length + 1,
    });
    setEditorOpen(true);
  };

  const openEditModal = (item: Product) => {
    setIsNewProduct(false);
    setEditorError('');
    const initialVariantPrices: Record<string, string> = {};
    if (item.variantPrices) {
      Object.entries(item.variantPrices).forEach(([key, val]) => {
        if (typeof val === 'number' && Number.isFinite(val)) {
          initialVariantPrices[key] = String(val);
        }
      });
    }
    setEditForm({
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

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    setEditorError('');
    try {
      const id = isNewProduct ? editForm.id.trim() || slugify(editForm.name) : editForm.id;
      const images = editForm.imagesText
        .split(/[\n,]/)
        .map((s) => s.trim())
        .filter(Boolean);
      const variants = editForm.variants
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);

      const variantPrices: Record<string, number> = {};
      for (const variant of variants) {
        const raw = editForm.variantPrices[variant];
        if (raw !== undefined && raw.trim() !== '') {
          const parsed = Number(raw);
          if (Number.isFinite(parsed) && parsed >= 0) {
            variantPrices[variant] = parsed;
          }
        }
      }

      await upsertProduct(
        {
          id,
          name: editForm.name,
          category: editForm.category,
          categoryLabel: editForm.category === 'watches' ? 'Watch' : 'Jacket',
          badge: editForm.badge,
          price: Number(editForm.price),
          variantPrices,
          stockStatus: editForm.stockStatus,
          stockCount: Number(editForm.stockCount),
          subtitle: editForm.subtitle,
          variantLabel: editForm.variantLabel,
          variants,
          image: images[0] || 'images/jw-jacket-1.jpg',
          images,
          description: editForm.description,
          highlights: editForm.highlightsText
            .split('\n')
            .map((h) => h.trim())
            .filter(Boolean),
          sortOrder: editForm.sortOrder,
        },
        isNewProduct
      );
      setEditorOpen(false);
      showToast(isNewProduct ? `Added "${editForm.name}"` : `Updated "${editForm.name}"`);
    } catch (err) {
      setEditorError(formatFirebaseError(err));
    } finally {
      setSavingProduct(false);
    }
  };

  const handleUploadProductPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 900, 120000);
      setEditForm((prev) => ({
        ...prev,
        imagesText: prev.imagesText.trim() ? `${dataUrl}\n${prev.imagesText}` : dataUrl,
      }));
      showToast('Compressed and added photo to gallery');
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Could not process image.');
    } finally {
      e.target.value = '';
    }
  };

  const activeHeroSlide = heroSlides[selectedSlideIdx] || heroSlides[0] || DEFAULT_HERO_SLIDES[0];

  const updateActiveSlide = (patch: Partial<HeroSlide>) => {
    setHeroSlides((prev) =>
      prev.map((slide, idx) => (idx === selectedSlideIdx ? { ...slide, ...patch } : slide))
    );
  };

  const addHeroBanner = () => {
    if (heroSlides.length >= 8) {
      showToast('Maximum of 8 hero banners reached.');
      return;
    }
    const nextIndex = heroSlides.length + 1;
    const newSlide: HeroSlide = {
      id: `hero-${Date.now()}`,
      eyebrow: `Release 0${nextIndex} · Editorial Edit`,
      titleLine1: 'New Season.',
      titleLine2: 'Crafted Detail.',
      subtitle: 'Limited-run outerwear and mechanical timepieces curated at J&W Atelier.',
      image: 'images/jw-hero-banner-2.jpg',
      imageAlt: 'J&W editorial outerwear and mechanical watch showcase',
      primaryCtaLabel: 'Shop Collection',
      primaryCtaCategory: 'all',
      secondaryCtaLabel: 'Explore Watches',
      secondaryCtaCategory: 'watches',
    };
    setHeroSlides((prev) => [...prev, newSlide]);
    setSelectedSlideIdx(heroSlides.length);
  };

  const removeHeroBanner = (index: number) => {
    if (heroSlides.length <= 1) return;
    setHeroSlides((prev) => prev.filter((_, idx) => idx !== index));
    setSelectedSlideIdx((prev) => {
      if (prev > index) return prev - 1;
      if (prev === index) return Math.max(0, index - 1);
      return prev;
    });
  };

  const moveHeroBanner = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= heroSlides.length) return;
    setHeroSlides((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
    setSelectedSlideIdx(target);
  };

  const handleUploadHeroPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 1200, 120000);
      updateActiveSlide({ image: dataUrl });
      showToast('Hero image compressed and ready to save');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not process hero image.');
    } finally {
      e.target.value = '';
    }
  };

  const filteredInv = cloudProducts.filter((p) => {
    const t = searchInv.trim().toLowerCase();
    return (
      !t ||
      p.name.toLowerCase().includes(t) ||
      p.id.toLowerCase().includes(t) ||
      p.categoryLabel.toLowerCase().includes(t)
    );
  });

  const filteredOrders = orders.filter((o) => {
    if (statusOrdFilter !== 'all' && o.status !== statusOrdFilter) return false;
    const t = searchOrd.trim().toLowerCase();
    if (!t) return true;
    return (
      o.id.toLowerCase().includes(t) ||
      (o.customerName || '').toLowerCase().includes(t) ||
      (o.customerEmail || '').toLowerCase().includes(t) ||
      (o.shippingAddress?.city || '').toLowerCase().includes(t)
    );
  });

  const moveArrange = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= arrangedIds.length) return;
    const copy = [...arrangedIds];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setArrangedIds(copy);
  };

  return (
    <div className="container admin-wrap">
      <div className="admin-top">
        <div>
          <span className="kicker">Store Management</span>
          <h1 className="section-heading">J&amp;W Admin Console</h1>
          <p className="section-lead">
            Manage live inventory, pricing, display order, hero showcase, announcement bar, and customer orders.
          </p>
        </div>
      </div>

      <div className="segmented-tabs" role="tablist" aria-label="Admin sections">
        {(
          [
            ['inventory', `Inventory (${cloudProducts.length})`],
            ['orders', `Orders (${orders.length})`],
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
        <div>
          <div className="kpi-grid">
            <article className="kpi-card">
              <span className="kpi-label">Total Items</span>
              <strong className="kpi-value">{cloudProducts.length}</strong>
            </article>
            <article className="kpi-card">
              <span className="kpi-label">In Stock</span>
              <strong className="kpi-value">
                {cloudProducts.filter((p) => p.stockStatus === 'in_stock').length}
              </strong>
            </article>
            <article className="kpi-card">
              <span className="kpi-label">Low Stock</span>
              <strong className="kpi-value">
                {cloudProducts.filter((p) => p.stockStatus === 'low_stock').length}
              </strong>
            </article>
            <article className="kpi-card">
              <span className="kpi-label">Out of Stock</span>
              <strong className="kpi-value">
                {cloudProducts.filter((p) => p.stockStatus === 'out_of_stock').length}
              </strong>
            </article>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '16px',
            }}
          >
            <div style={{ flex: '1 1 260px', maxWidth: '340px' }}>
              <label htmlFor="admin-inv-search" className="visually-hidden">
                Search inventory
              </label>
              <input
                id="admin-inv-search"
                type="search"
                className="control-input"
                style={{ width: '100%' }}
                placeholder="Search items by name or ID..."
                value={searchInv}
                onChange={(e) => setSearchInv(e.target.value)}
              />
            </div>

            <div className="cta-row">
              {cloudProducts.length === 0 ? (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={async () => {
                    const count = await seedDefaultProducts(STARTER_PRODUCTS);
                    showToast(`Imported ${count} starter items to Firestore.`);
                  }}
                >
                  Import Starter 8 Items
                </button>
              ) : null}
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
                + Add New Item
              </button>
            </div>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Price (INR)</th>
                  <th scope="col">Status</th>
                  <th scope="col">Qty</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInv.map((item) => {
                  const range = getProductPriceRange(item);
                  return (
                    <tr key={item.id}>
                      <th scope="row">
                        <div className="admin-item-cell">
                          <img src={item.image} alt={item.name} width={44} height={58} />
                          <div>
                            <div style={{ fontWeight: 600 }}>{item.name}</div>
                            <div className="product-sub">
                              {item.categoryLabel}
                              {item.badge ? ` · ${item.badge}` : ''}
                            </div>
                          </div>
                        </div>
                      </th>
                      <td>
                        <input
                          type="number"
                          className="inline-input"
                          defaultValue={item.price}
                          aria-label={`Price for ${item.name}`}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (Number.isFinite(val) && val !== item.price) {
                              updateProductFields(item.id, { price: val }).then(() =>
                                showToast(`Updated ${item.name} price`)
                              );
                            }
                          }}
                        />
                        {range.hasRange ? (
                          <div className="product-sub" style={{ fontSize: '11px', marginTop: '4px' }}>
                            Sizes: {formatINR(range.min)} – {formatINR(range.max)}
                          </div>
                        ) : null}
                      </td>
                    <td>
                      <select
                        className="inline-select"
                        value={item.stockStatus}
                        aria-label={`Stock status for ${item.name}`}
                        onChange={(e) => {
                          updateProductFields(item.id, {
                            stockStatus: e.target.value as StockStatus,
                          }).then(() => showToast(`Updated ${item.name} status`));
                        }}
                      >
                        <option value="in_stock">In Stock</option>
                        <option value="low_stock">Low Stock</option>
                        <option value="out_of_stock">Out of Stock</option>
                      </select>
                    </td>
                    <td>
                      <input
                        type="number"
                        className="inline-input"
                        style={{ width: '72px' }}
                        defaultValue={item.stockCount}
                        aria-label={`Stock count for ${item.name}`}
                        onBlur={(e) => {
                          const val = Math.floor(Number(e.target.value));
                          if (Number.isFinite(val) && val !== item.stockCount) {
                            updateProductFields(item.id, { stockCount: val }).then(() =>
                              showToast(`Updated ${item.name} stock`)
                            );
                          }
                        }}
                      />
                    </td>
                    <td>
                      <div className="cta-row">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => openEditModal(item)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-danger-outline"
                          onClick={async () => {
                            if (window.confirm(`Remove "${item.name}" from store?`)) {
                              await deleteProduct(item.id);
                              showToast(`Removed "${item.name}"`);
                            }
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {activeTab === 'orders' ? (
        <div>
          <div className="kpi-grid">
            <article className="kpi-card">
              <span className="kpi-label">Total Orders</span>
              <strong className="kpi-value">{orders.length}</strong>
            </article>
            <article className="kpi-card">
              <span className="kpi-label">New / Placed</span>
              <strong className="kpi-value">
                {orders.filter((o) => o.status === 'placed').length}
              </strong>
            </article>
            <article className="kpi-card">
              <span className="kpi-label">Fulfilled</span>
              <strong className="kpi-value">
                {orders.filter((o) => o.status === 'shipped' || o.status === 'delivered').length}
              </strong>
            </article>
            <article className="kpi-card">
              <span className="kpi-label">Revenue</span>
              <strong className="kpi-value">
                {formatINR(
                  orders
                    .filter((o) => o.status !== 'cancelled')
                    .reduce((sum, o) => sum + o.subtotal, 0)
                )}
              </strong>
            </article>
          </div>

          <div className="catalog-toolbar">
            <input
              type="search"
              className="control-input"
              placeholder="Search order ID, customer, city..."
              value={searchOrd}
              onChange={(e) => setSearchOrd(e.target.value)}
            />
            <select
              className="control-select"
              value={statusOrdFilter}
              onChange={(e) => setStatusOrdFilter(e.target.value as 'all' | OrderStatus)}
            >
              <option value="all">All Statuses</option>
              <option value="placed">Placed</option>
              <option value="processing">Processing</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Items</th>
                  <th scope="col">Total</th>
                  <th scope="col">Status</th>
                  <th scope="col">Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <th scope="row">
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                        #{order.id.slice(0, 8).toUpperCase()}
                      </div>
                      <div className="product-sub">{formatOrderDate(order.createdMillis)}</div>
                    </th>
                    <td>
                      <div style={{ fontWeight: 600 }}>
                        {order.shippingAddress?.fullName || order.customerName}
                      </div>
                      <div className="product-sub">{order.customerEmail}</div>
                      <div className="product-sub">
                        {order.shippingAddress?.city}, {order.shippingAddress?.postalCode}
                      </div>
                    </td>
                    <td>
                      {order.items.map((it) => `${it.qty}× ${it.name}`).join(', ')}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                      {formatINR(order.subtotal)}
                    </td>
                    <td>
                      <select
                        className="inline-select"
                        value={order.status}
                        onChange={(e) => {
                          const nextStatus = e.target.value as OrderStatus;
                          updateOrderStatus(order.id, nextStatus).then(() =>
                            showToast(`Order marked ${nextStatus}`)
                          );
                        }}
                      >
                        <option value="placed">Placed</option>
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setSelectedOrder(order)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {activeTab === 'arrange' ? (
        <div style={{ maxWidth: '680px' }}>
          <div className="section-header" style={{ marginBottom: '16px' }}>
            <p className="section-lead" style={{ margin: 0 }}>
              Reorder how pieces appear in the storefront grid, then save.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={savingOrder}
              onClick={async () => {
                setSavingOrder(true);
                await saveProductOrder(arrangedIds);
                setSavingOrder(false);
                showToast('Display order saved');
              }}
            >
              {savingOrder ? 'Saving...' : 'Save Order'}
            </button>
          </div>
          <div className="arrange-list">
            {arrangedIds.map((id, index) => {
              const p = cloudProducts.find((item) => item.id === id);
              if (!p) return null;
              return (
                <div key={id} className="arrange-row">
                  <div className="admin-item-cell">
                    <span style={{ fontFamily: 'var(--font-mono)', width: '24px' }}>
                      {index + 1}.
                    </span>
                    <img src={p.image} alt={p.name} width={44} height={58} />
                    <div>
                      <strong>{p.name}</strong>
                      <div className="product-sub">{formatINR(p.price)}</div>
                    </div>
                  </div>
                  <div className="cta-row">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={index === 0}
                      onClick={() => moveArrange(index, -1)}
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={index === arrangedIds.length - 1}
                      onClick={() => moveArrange(index, 1)}
                    >
                      Down
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {activeTab === 'hero' ? (
        <form
          className="form-grid"
          style={{ maxWidth: '780px' }}
          onSubmit={async (e) => {
            e.preventDefault();
            setSavingHero(true);
            try {
              const primary = heroSlides[0] || DEFAULT_HERO_SLIDES[0];
              await saveHeroContent({
                eyebrow: primary.eyebrow,
                titleLine1: primary.titleLine1,
                titleLine2: primary.titleLine2,
                subtitle: primary.subtitle,
                image: primary.image,
                imageAlt: primary.imageAlt,
                primaryCtaLabel: primary.primaryCtaLabel,
                primaryCtaCategory: primary.primaryCtaCategory,
                secondaryCtaLabel: primary.secondaryCtaLabel,
                secondaryCtaCategory: primary.secondaryCtaCategory,
                autoRotateSeconds: heroAutoSeconds,
                banners: heroSlides,
              });
              showToast('Hero banners updated live!');
            } catch (err) {
              showToast(formatFirebaseError(err));
            } finally {
              setSavingHero(false);
            }
          }}
        >
          <div className="hero-banners-bar">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <div>
                <span className="kicker" style={{ marginBottom: '2px' }}>
                  Hero Carousel ({heroSlides.length}/8)
                </span>
                <p className="product-sub" style={{ margin: 0 }}>
                  Select a slide to edit, reorder, or add a new hero banner.
                </p>
              </div>
              <div className="cta-row" style={{ gap: '8px' }}>
                <label htmlFor="hero-auto-sec" className="visually-hidden">
                  Auto-rotate interval
                </label>
                <select
                  id="hero-auto-sec"
                  className="field-select"
                  style={{ width: 'auto', minHeight: '38px', paddingBlock: '6px' }}
                  value={heroAutoSeconds}
                  onChange={(e) => setHeroAutoSeconds(Number(e.target.value))}
                  aria-label="Auto-rotate interval"
                >
                  <option value={0}>Manual only</option>
                  <option value={3}>Auto: Every 3s</option>
                  <option value={4}>Auto: Every 4s</option>
                  <option value={6}>Auto: Every 6s</option>
                  <option value={8}>Auto: Every 8s</option>
                  <option value={12}>Auto: Every 12s</option>
                </select>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={heroSlides.length >= 8}
                  onClick={addHeroBanner}
                >
                  + Add Banner
                </button>
              </div>
            </div>

            <div className="hero-banners-list" role="tablist" aria-label="Select hero banner slide">
              {heroSlides.map((slide, idx) => (
                <button
                  key={slide.id || `slide-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={idx === selectedSlideIdx}
                  className={`hero-banner-pill ${idx === selectedSlideIdx ? 'is-active' : ''}`}
                  onClick={() => setSelectedSlideIdx(idx)}
                >
                  <img src={slide.image} alt="" width={24} height={16} />
                  <span>
                    {idx + 1}. {slide.titleLine1 || 'Untitled'}
                  </span>
                </button>
              ))}
            </div>

            <div className="cta-row" style={{ marginTop: '12px', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={selectedSlideIdx === 0}
                onClick={() => moveHeroBanner(selectedSlideIdx, -1)}
              >
                Move Left
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={selectedSlideIdx >= heroSlides.length - 1}
                onClick={() => moveHeroBanner(selectedSlideIdx, 1)}
              >
                Move Right
              </button>
              {heroSlides.length > 1 ? (
                <button
                  type="button"
                  className="link-muted"
                  onClick={() => removeHeroBanner(selectedSlideIdx)}
                >
                  Remove Slide {selectedSlideIdx + 1}
                </button>
              ) : null}
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="hero-eyebrow" className="field-label">
              Eyebrow Label (Slide {selectedSlideIdx + 1})
            </label>
            <input
              id="hero-eyebrow"
              className="field-input"
              maxLength={80}
              value={activeHeroSlide.eyebrow}
              onChange={(e) => updateActiveSlide({ eyebrow: e.target.value })}
            />
          </div>

          <div className="form-row-2">
            <div className="field-group">
              <label htmlFor="hero-t1" className="field-label">
                Headline Line 1
              </label>
              <input
                id="hero-t1"
                className="field-input"
                maxLength={100}
                value={activeHeroSlide.titleLine1}
                onChange={(e) => updateActiveSlide({ titleLine1: e.target.value })}
                required
              />
            </div>
            <div className="field-group">
              <label htmlFor="hero-t2" className="field-label">
                Headline Line 2
              </label>
              <input
                id="hero-t2"
                className="field-input"
                maxLength={100}
                value={activeHeroSlide.titleLine2}
                onChange={(e) => updateActiveSlide({ titleLine2: e.target.value })}
              />
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="hero-sub" className="field-label">
              Subtitle
            </label>
            <textarea
              id="hero-sub"
              rows={2}
              className="field-textarea"
              maxLength={400}
              value={activeHeroSlide.subtitle}
              onChange={(e) => updateActiveSlide({ subtitle: e.target.value })}
            />
          </div>

          <div className="form-row-2">
            <div className="field-group">
              <label htmlFor="hero-img" className="field-label">
                Hero Image Path / URL
              </label>
              <input
                id="hero-img"
                className="field-input"
                value={activeHeroSlide.image}
                onChange={(e) => updateActiveSlide({ image: e.target.value })}
                required
              />
            </div>
            <div className="field-group">
              <label htmlFor="hero-upload" className="field-label">
                Or Upload Photo From Device
              </label>
              <input
                id="hero-upload"
                type="file"
                accept="image/*"
                className="field-input"
                onChange={handleUploadHeroPhoto}
              />
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="hero-img-alt" className="field-label">
              Image Alt Description
            </label>
            <input
              id="hero-img-alt"
              className="field-input"
              maxLength={250}
              value={activeHeroSlide.imageAlt}
              onChange={(e) => updateActiveSlide({ imageAlt: e.target.value })}
            />
          </div>

          <div className="form-row-2">
            <div className="field-group">
              <label htmlFor="hero-cta1" className="field-label">
                Primary Button Label
              </label>
              <input
                id="hero-cta1"
                className="field-input"
                maxLength={50}
                value={activeHeroSlide.primaryCtaLabel}
                onChange={(e) => updateActiveSlide({ primaryCtaLabel: e.target.value })}
                required
              />
            </div>
            <div className="field-group">
              <label htmlFor="hero-cat1" className="field-label">
                Primary Target Category
              </label>
              <select
                id="hero-cat1"
                className="field-select"
                value={activeHeroSlide.primaryCtaCategory}
                onChange={(e) =>
                  updateActiveSlide({
                    primaryCtaCategory: e.target.value as HeroCategory,
                  })
                }
              >
                <option value="jackets">Jackets</option>
                <option value="watches">Watches</option>
                <option value="all">All</option>
              </select>
            </div>
          </div>

          <div className="form-row-2">
            <div className="field-group">
              <label htmlFor="hero-cta2" className="field-label">
                Secondary Button Label (Optional)
              </label>
              <input
                id="hero-cta2"
                className="field-input"
                maxLength={50}
                value={activeHeroSlide.secondaryCtaLabel}
                onChange={(e) => updateActiveSlide({ secondaryCtaLabel: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label htmlFor="hero-cat2" className="field-label">
                Secondary Target Category
              </label>
              <select
                id="hero-cat2"
                className="field-select"
                value={activeHeroSlide.secondaryCtaCategory}
                onChange={(e) =>
                  updateActiveSlide({
                    secondaryCtaCategory: e.target.value as HeroCategory,
                  })
                }
              >
                <option value="watches">Watches</option>
                <option value="jackets">Jackets</option>
                <option value="all">All</option>
              </select>
            </div>
          </div>

          <div className="cta-row">
            <button type="submit" className="btn btn-primary" disabled={savingHero}>
              {savingHero ? 'Saving...' : 'Save Hero Banners'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={async () => {
                await resetHeroContent();
                setHeroSlides(DEFAULT_HERO_SLIDES);
                setSelectedSlideIdx(0);
                setHeroAutoSeconds(DEFAULT_HERO.autoRotateSeconds ?? 6);
                showToast('Hero banners reset to default');
              }}
            >
              Reset Default
            </button>
          </div>
        </form>
      ) : null}

      {activeTab === 'announcement' ? (
        <form
          className="form-grid"
          style={{ maxWidth: '720px' }}
          onSubmit={async (e) => {
            e.preventDefault();
            setSavingAnn(true);
            try {
              const saved = await saveAnnouncementContent(annForm);
              setAnnForm(saved);
              showToast('Announcement bar updated live!');
            } catch (err) {
              showToast(formatFirebaseError(err));
            } finally {
              setSavingAnn(false);
            }
          }}
        >
          <div
            className="announcement-preview-box"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div>
              <span className="field-label" style={{ display: 'block', marginBottom: '4px' }}>
                Visibility
              </span>
              <label className="checkbox-inline" htmlFor="ann-visible">
                <input
                  id="ann-visible"
                  type="checkbox"
                  checked={annForm.visible}
                  onChange={(e) =>
                    setAnnForm((prev) => ({ ...prev, visible: e.target.checked }))
                  }
                />
                <span>
                  {annForm.visible ? 'Shown on storefront' : 'Hidden from storefront'}
                </span>
              </label>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setAnnForm((prev) => ({ ...prev, visible: !prev.visible }))}
            >
              {annForm.visible ? 'Hide Bar' : 'Show Bar'}
            </button>
          </div>

          <div className="announcement-preview-box">
            <span className="field-label" style={{ display: 'block', marginBottom: '8px' }}>
              Live Preview {annForm.visible ? '' : '(Hidden on Storefront)'}
            </span>
            <div
              className="announcement-bar"
              style={{
                borderRadius: 'var(--radius-md)',
                opacity: annForm.visible ? 1 : 0.45,
                ...(annForm.backgroundColor ? { backgroundColor: annForm.backgroundColor } : {}),
                ...(annForm.textColor ? { color: annForm.textColor } : {}),
              }}
            >
              {annForm.text.trim() || DEFAULT_ANNOUNCEMENT.text}
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="ann-text" className="field-label">
              Announcement Text
            </label>
            <input
              id="ann-text"
              type="text"
              className="field-input"
              maxLength={180}
              placeholder={DEFAULT_ANNOUNCEMENT.text}
              value={annForm.text}
              onChange={(e) => setAnnForm((prev) => ({ ...prev, text: e.target.value }))}
              required
            />
          </div>

          <div className="form-row-2">
            <div className="field-group">
              <label htmlFor="ann-bg-picker" className="field-label">
                Background Color
              </label>
              <div className="color-picker-row">
                <input
                  id="ann-bg-picker"
                  type="color"
                  className="color-swatch-input"
                  value={annForm.backgroundColor || '#171614'}
                  onChange={(e) =>
                    setAnnForm((prev) => ({ ...prev, backgroundColor: e.target.value }))
                  }
                  aria-label="Pick announcement background color"
                />
                <input
                  id="ann-bg-hex"
                  type="text"
                  className="field-input"
                  maxLength={7}
                  placeholder="Theme default"
                  aria-label="Announcement background hex color"
                  value={annForm.backgroundColor}
                  onChange={(e) =>
                    setAnnForm((prev) => ({ ...prev, backgroundColor: e.target.value }))
                  }
                />
                {annForm.backgroundColor ? (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setAnnForm((prev) => ({ ...prev, backgroundColor: '' }))}
                  >
                    Auto
                  </button>
                ) : null}
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="ann-fg-picker" className="field-label">
                Text Color
              </label>
              <div className="color-picker-row">
                <input
                  id="ann-fg-picker"
                  type="color"
                  className="color-swatch-input"
                  value={annForm.textColor || '#f8f6f1'}
                  onChange={(e) => setAnnForm((prev) => ({ ...prev, textColor: e.target.value }))}
                  aria-label="Pick announcement text color"
                />
                <input
                  id="ann-fg-hex"
                  type="text"
                  className="field-input"
                  maxLength={7}
                  placeholder="Theme default"
                  aria-label="Announcement text hex color"
                  value={annForm.textColor}
                  onChange={(e) => setAnnForm((prev) => ({ ...prev, textColor: e.target.value }))}
                />
                {annForm.textColor ? (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setAnnForm((prev) => ({ ...prev, textColor: '' }))}
                  >
                    Auto
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="field-group">
            <span className="field-label" style={{ display: 'block', marginBottom: '6px' }}>
              Quick Color Presets
            </span>
            <div className="announcement-presets">
              {ANNOUNCEMENT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className={`chip ${
                    annForm.backgroundColor === preset.backgroundColor &&
                    annForm.textColor === preset.textColor
                      ? 'is-active'
                      : ''
                  }`}
                  onClick={() =>
                    setAnnForm((prev) => ({
                      ...prev,
                      backgroundColor: preset.backgroundColor,
                      textColor: preset.textColor,
                    }))
                  }
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="cta-row">
            <button type="submit" className="btn btn-primary" disabled={savingAnn}>
              {savingAnn ? 'Saving...' : 'Save Announcement Bar'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={async () => {
                await resetAnnouncementContent();
                setAnnForm(DEFAULT_ANNOUNCEMENT);
                showToast('Announcement bar reset to default');
              }}
            >
              Reset Default
            </button>
          </div>
        </form>
      ) : null}

      {/* Add / Edit Product Modal */}
      <NativeDialog
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={isNewProduct ? 'Add New Item' : `Edit: ${editForm.name}`}
        titleId="admin-editor-title"
        variant="modal"
      >
        <form className="form-grid" onSubmit={handleSaveProduct}>
          <div className="form-row-2">
            <div className="field-group">
              <label htmlFor="ed-name" className="field-label">
                Item Name
              </label>
              <input
                id="ed-name"
                className="field-input"
                maxLength={120}
                value={editForm.name}
                onChange={(e) => {
                  const nextName = e.target.value;
                  setEditForm((prev) => ({
                    ...prev,
                    name: nextName,
                    id: isNewProduct ? slugify(nextName) : prev.id,
                  }));
                }}
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="ed-id" className="field-label">
                Product ID (Slug)
              </label>
              <input
                id="ed-id"
                className="field-input"
                maxLength={80}
                readOnly={!isNewProduct}
                value={editForm.id}
                onChange={(e) => setEditForm({ ...editForm, id: slugify(e.target.value) })}
                required
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="field-group">
              <label htmlFor="ed-cat" className="field-label">
                Category
              </label>
              <select
                id="ed-cat"
                className="field-select"
                value={editForm.category}
                onChange={(e) => {
                  const cat = e.target.value as ProductCategory;
                  setEditForm((prev) => ({
                    ...prev,
                    category: cat,
                    variantLabel: cat === 'watches' ? 'Select Strap' : 'Select Size',
                  }));
                }}
              >
                <option value="jackets">Jackets</option>
                <option value="watches">Watches</option>
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="ed-badge" className="field-label">
                Badge (Optional)
              </label>
              <input
                id="ed-badge"
                className="field-input"
                maxLength={40}
                value={editForm.badge}
                onChange={(e) => setEditForm({ ...editForm, badge: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="field-group">
              <label htmlFor="ed-price" className="field-label">
                Price (₹ INR)
              </label>
              <input
                id="ed-price"
                type="number"
                min="0"
                className="field-input"
                value={editForm.price}
                onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                required
              />
            </div>
            <div className="field-group">
              <label htmlFor="ed-stock" className="field-label">
                Stock Quantity
              </label>
              <input
                id="ed-stock"
                type="number"
                min="0"
                className="field-input"
                value={editForm.stockCount}
                onChange={(e) => setEditForm({ ...editForm, stockCount: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="ed-sub" className="field-label">
              Short Subtitle
            </label>
            <input
              id="ed-sub"
              className="field-input"
              maxLength={180}
              value={editForm.subtitle}
              onChange={(e) => setEditForm({ ...editForm, subtitle: e.target.value })}
            />
          </div>

          <div className="form-row-2">
            <div className="field-group">
              <label htmlFor="ed-vlabel" className="field-label">
                Variant Label
              </label>
              <input
                id="ed-vlabel"
                className="field-input"
                value={editForm.variantLabel}
                onChange={(e) => setEditForm({ ...editForm, variantLabel: e.target.value })}
                required
              />
            </div>
            <div className="field-group">
              <label htmlFor="ed-variants" className="field-label">
                Variants (comma-separated)
              </label>
              <input
                id="ed-variants"
                className="field-input"
                value={editForm.variants}
                onChange={(e) => setEditForm({ ...editForm, variants: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="size-price-box">
            <div className="size-price-head">
              <span className="field-label">
                Price per Size / Variant (Optional — blank uses base price)
              </span>
              <button
                type="button"
                className="link-muted"
                onClick={() => setEditForm((prev) => ({ ...prev, variantPrices: {} }))}
              >
                Use base price for all
              </button>
            </div>
            <div className="size-price-grid">
              {editForm.variants
                .split(',')
                .map((v) => v.trim())
                .filter(Boolean)
                .map((variant) => {
                  const inputId = `ed-vp-${slugify(variant) || variant}`;
                  return (
                    <div key={variant} className="size-price-row">
                      <label htmlFor={inputId}>{variant}</label>
                      <input
                        id={inputId}
                        type="number"
                        min="0"
                        className="field-input"
                        placeholder={editForm.price ? `₹${editForm.price}` : 'Base'}
                        value={editForm.variantPrices[variant] ?? ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditForm((prev) => ({
                            ...prev,
                            variantPrices: {
                              ...prev.variantPrices,
                              [variant]: val,
                            },
                          }));
                        }}
                      />
                    </div>
                  );
                })}
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">Quick-pick local photo from images/</span>
            <div className="preset-grid">
              {PRESET_IMAGES.map((preset) => {
                const selected = editForm.imagesText.split('\n')[0]?.trim() === preset.path;
                return (
                  <button
                    key={preset.path}
                    type="button"
                    className={`preset-thumb ${selected ? 'is-selected' : ''}`}
                    aria-label={`Use ${preset.label}`}
                    onClick={() =>
                      setEditForm((prev) => ({
                        ...prev,
                        imagesText: preset.path,
                      }))
                    }
                  >
                    <img src={preset.path} alt={preset.label} width={80} height={106} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="form-row-2">
            <div className="field-group">
              <label htmlFor="ed-images" className="field-label">
                Image Paths / URLs (one per line)
              </label>
              <textarea
                id="ed-images"
                rows={3}
                className="field-textarea"
                value={editForm.imagesText}
                onChange={(e) => setEditForm({ ...editForm, imagesText: e.target.value })}
                required
              />
            </div>
            <div className="field-group">
              <label htmlFor="ed-upload" className="field-label">
                Or Upload Photo From Device
              </label>
              <input
                id="ed-upload"
                type="file"
                accept="image/*"
                className="field-input"
                onChange={handleUploadProductPhoto}
              />
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="ed-desc" className="field-label">
              Description
            </label>
            <textarea
              id="ed-desc"
              rows={3}
              className="field-textarea"
              maxLength={1500}
              value={editForm.description}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
            />
          </div>

          <div className="field-group">
            <label htmlFor="ed-highlights" className="field-label">
              Highlights (one per line)
            </label>
            <textarea
              id="ed-highlights"
              rows={3}
              className="field-textarea"
              value={editForm.highlightsText}
              onChange={(e) => setEditForm({ ...editForm, highlightsText: e.target.value })}
            />
          </div>

          <p className={`status-text ${editorError ? 'is-error' : ''}`} role="status" aria-live="polite">
            {editorError}
          </p>

          <div className="cta-row">
            <button type="submit" className="btn btn-primary" disabled={savingProduct}>
              {savingProduct ? 'Saving...' : isNewProduct ? 'Add Item' : 'Save Changes'}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => setEditorOpen(false)}>
              Cancel
            </button>
          </div>
        </form>
      </NativeDialog>

      {/* Order Details Modal */}
      <NativeDialog
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Order #${selectedOrder.id.slice(0, 8).toUpperCase()}` : 'Order'}
        titleId="order-detail-title"
        variant="modal-narrow"
      >
        {selectedOrder ? (
          <div className="form-grid">
            <div className="order-card">
              <div className="order-card-head">
                <strong>Customer &amp; Shipping</strong>
                <span className="order-pill">{selectedOrder.status}</span>
              </div>
              <div>{selectedOrder.shippingAddress?.fullName || selectedOrder.customerName}</div>
              <div className="product-sub">{selectedOrder.customerEmail}</div>
              <div className="product-sub">{selectedOrder.shippingAddress?.phone}</div>
              <div style={{ marginTop: '6px', fontSize: '13.5px' }}>
                {selectedOrder.shippingAddress?.street}, {selectedOrder.shippingAddress?.city},{' '}
                {selectedOrder.shippingAddress?.state} –{' '}
                {selectedOrder.shippingAddress?.postalCode}
              </div>
            </div>

            <div className="order-card">
              <strong style={{ display: 'block', marginBottom: '8px' }}>Items</strong>
              {selectedOrder.items.map((it, idx) => (
                <div
                  key={`${it.id}-${idx}`}
                  style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}
                >
                  <span>
                    {it.qty}× {it.name} ({it.variant})
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>
                    {formatINR(it.unitPrice * it.qty)}
                  </span>
                </div>
              ))}
              <div
                className="summary-row"
                style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', marginBottom: 0 }}
              >
                <span>Total</span>
                <span style={{ fontFamily: 'var(--font-mono)' }}>
                  {formatINR(selectedOrder.subtotal)}
                </span>
              </div>
            </div>
          </div>
        ) : null}
      </NativeDialog>
    </div>
  );
};
