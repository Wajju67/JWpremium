import React, { useEffect, useState } from 'react';
import { STARTER_PRODUCTS } from '../../data/starterProducts';
import {
  deleteProduct,
  formatFirebaseError,
  seedDefaultProducts,
  updateProductFields,
} from '../../lib/firebase';
import { formatINR, getProductPriceRange } from '../../lib/format';
import type { Product, StockStatus } from '../../types';
import { NativeDialog } from '../NativeDialog';

interface InventoryRowProps {
  item: Product;
  onEdit: (item: Product) => void;
  onRequestDelete: (item: Product) => void;
  showToast: (msg: string) => void;
}

const InventoryRow: React.FC<InventoryRowProps> = ({
  item,
  onEdit,
  onRequestDelete,
  showToast,
}) => {
  const [priceDraft, setPriceDraft] = useState(String(item.price));
  const [stockDraft, setStockDraft] = useState(String(item.stockCount));
  const [savingField, setSavingField] = useState<'price' | 'status' | 'stock' | null>(null);

  useEffect(() => {
    setPriceDraft(String(item.price));
  }, [item.price]);

  useEffect(() => {
    setStockDraft(String(item.stockCount));
  }, [item.stockCount]);

  const range = getProductPriceRange(item);

  const commitPrice = async () => {
    const val = Number(priceDraft);
    if (!Number.isFinite(val) || val < 0) {
      setPriceDraft(String(item.price));
      showToast('Price must be 0 or greater.');
      return;
    }
    if (val === item.price) return;
    setSavingField('price');
    try {
      await updateProductFields(item.id, { price: val });
      showToast(`Updated ${item.name} price`);
    } catch (err) {
      setPriceDraft(String(item.price));
      showToast(formatFirebaseError(err));
    } finally {
      setSavingField(null);
    }
  };

  const commitStockCount = async () => {
    const raw = stockDraft.trim();
    if (!raw) {
      setStockDraft(String(item.stockCount));
      return;
    }
    const val = Math.floor(Number(raw));
    if (!Number.isFinite(val) || val < 0) {
      setStockDraft(String(item.stockCount));
      showToast('Stock quantity must be 0 or greater.');
      return;
    }
    if (val === item.stockCount) {
      setStockDraft(String(val));
      return;
    }
    setSavingField('stock');
    try {
      await updateProductFields(item.id, { stockCount: val });
      showToast(`Updated ${item.name} stock`);
    } catch (err) {
      setStockDraft(String(item.stockCount));
      showToast(formatFirebaseError(err));
    } finally {
      setSavingField(null);
    }
  };

  const handleStatusChange = async (nextStatus: StockStatus) => {
    setSavingField('status');
    try {
      await updateProductFields(item.id, { stockStatus: nextStatus });
      showToast(`Updated ${item.name} status`);
    } catch (err) {
      showToast(formatFirebaseError(err));
    } finally {
      setSavingField(null);
    }
  };

  return (
    <tr>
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
          min="0"
          className="inline-input"
          value={priceDraft}
          disabled={savingField === 'price'}
          aria-label={`Price for ${item.name}`}
          onChange={(e) => setPriceDraft(e.target.value)}
          onBlur={commitPrice}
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
          disabled={savingField === 'status'}
          aria-label={`Stock status for ${item.name}`}
          onChange={(e) => handleStatusChange(e.target.value as StockStatus)}
        >
          <option value="in_stock">In Stock</option>
          <option value="low_stock">Low Stock</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>
      </td>
      <td>
        <input
          type="number"
          min="0"
          className="inline-input"
          style={{ width: '72px' }}
          value={stockDraft}
          disabled={savingField === 'stock'}
          aria-label={`Stock count for ${item.name}`}
          onChange={(e) => setStockDraft(e.target.value)}
          onBlur={commitStockCount}
        />
      </td>
      <td>
        <div className="cta-row">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => onEdit(item)}
          >
            Edit
          </button>
          <button
            type="button"
            className="btn-danger-outline"
            onClick={() => onRequestDelete(item)}
          >
            Remove
          </button>
        </div>
      </td>
    </tr>
  );
};

interface InventoryTabProps {
  cloudProducts: Product[];
  showToast: (msg: string) => void;
  onOpenCreate: () => void;
  onOpenEdit: (item: Product) => void;
}

export const InventoryTab: React.FC<InventoryTabProps> = ({
  cloudProducts,
  showToast,
  onOpenCreate,
  onOpenEdit,
}) => {
  const [searchInv, setSearchInv] = useState('');
  const [seeding, setSeeding] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filteredInv = cloudProducts.filter((p) => {
    const t = searchInv.trim().toLowerCase();
    return (
      !t ||
      p.name.toLowerCase().includes(t) ||
      p.id.toLowerCase().includes(t) ||
      p.categoryLabel.toLowerCase().includes(t)
    );
  });

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const count = await seedDefaultProducts(STARTER_PRODUCTS);
      showToast(`Imported ${count} starter items to Firestore.`);
    } catch (err) {
      showToast(formatFirebaseError(err));
    } finally {
      setSeeding(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget.id);
      showToast(`Removed "${deleteTarget.name}"`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(formatFirebaseError(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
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
              disabled={seeding}
              onClick={handleSeed}
            >
              {seeding ? 'Importing...' : 'Import Starter 8 Items'}
            </button>
          ) : null}
          <button type="button" className="btn btn-primary btn-sm" onClick={onOpenCreate}>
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
            {filteredInv.map((item) => (
              <InventoryRow
                key={item.id}
                item={item}
                onEdit={onOpenEdit}
                onRequestDelete={setDeleteTarget}
                showToast={showToast}
              />
            ))}
          </tbody>
        </table>
      </div>

      <NativeDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        title="Remove Item"
        titleId="admin-delete-confirm-title"
        variant="modal-narrow"
      >
        {deleteTarget ? (
          <div className="form-grid">
            <p style={{ margin: 0 }}>
              Remove <strong>{deleteTarget.name}</strong> from the store catalog? This action cannot
              be undone.
            </p>
            <div className="cta-row">
              <button
                type="button"
                className="btn-danger-outline"
                disabled={deleting}
                onClick={handleConfirmDelete}
              >
                {deleting ? 'Removing...' : 'Remove Item'}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}
      </NativeDialog>
    </div>
  );
};
