import React, { useEffect, useState } from 'react';
import { formatFirebaseError, saveProductOrder } from '../../lib/firebase';
import { formatINR } from '../../lib/format';
import type { Product } from '../../types';

interface ArrangeTabProps {
  cloudProducts: Product[];
  showToast: (msg: string) => void;
}

export const ArrangeTab: React.FC<ArrangeTabProps> = ({ cloudProducts, showToast }) => {
  const [arrangedIds, setArrangedIds] = useState<string[]>(() =>
    cloudProducts.map((item) => item.id)
  );
  const [dirty, setDirty] = useState(false);
  const [remoteOutOfSync, setRemoteOutOfSync] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  const remoteKey = cloudProducts.map((item) => item.id).join('|');

  useEffect(() => {
    const nextIds = cloudProducts.map((item) => item.id);
    if (!dirty) {
      setArrangedIds(nextIds);
      setRemoteOutOfSync(false);
      return;
    }
    setRemoteOutOfSync(true);
  }, [remoteKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const moveArrange = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= arrangedIds.length) return;
    setArrangedIds((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
    setDirty(true);
  };

  const handleSyncCatalogOrder = () => {
    setArrangedIds(cloudProducts.map((item) => item.id));
    setDirty(false);
    setRemoteOutOfSync(false);
  };

  const handleSaveOrder = async () => {
    setSavingOrder(true);
    try {
      const validSet = new Set(cloudProducts.map((p) => p.id));
      const idsToSave = arrangedIds.filter((id) => validSet.has(id));
      for (const p of cloudProducts) {
        if (!idsToSave.includes(p.id)) {
          idsToSave.push(p.id);
        }
      }
      await saveProductOrder(idsToSave);
      setArrangedIds(idsToSave);
      setDirty(false);
      setRemoteOutOfSync(false);
      showToast('Display order saved');
    } catch (err) {
      showToast(formatFirebaseError(err));
    } finally {
      setSavingOrder(false);
    }
  };

  return (
    <div style={{ maxWidth: '680px' }}>
      <div className="section-header" style={{ marginBottom: '16px' }}>
        <p className="section-lead" style={{ margin: 0 }}>
          Reorder how pieces appear in the storefront grid, then save.
          {dirty ? ' (Unsaved changes)' : ''}
        </p>
        <div className="cta-row">
          {dirty || remoteOutOfSync ? (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={savingOrder}
              onClick={handleSyncCatalogOrder}
            >
              {remoteOutOfSync ? 'Sync Latest Order' : 'Discard'}
            </button>
          ) : null}
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={savingOrder}
            onClick={handleSaveOrder}
          >
            {savingOrder ? 'Saving...' : 'Save Order'}
          </button>
        </div>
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
  );
};
