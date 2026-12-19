import React from 'react';
import { FREE_SHIPPING_THRESHOLD } from '../data/starterProducts';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/format';
import type { PolicyTopic } from '../types';
import { NativeDialog } from './NativeDialog';

const POLICY_TABS: ReadonlyArray<{ id: PolicyTopic; label: string }> = [
  { id: 'shipping', label: 'Shipping' },
  { id: 'warranty', label: 'Warranty' },
  { id: 'materials', label: 'Materials' },
  { id: 'returns', label: 'Returns' },
];

export const StorePoliciesDialog: React.FC = () => {
  const { activePolicy, openPolicy, closePolicy } = useStore();
  const current: PolicyTopic = activePolicy || 'shipping';

  return (
    <NativeDialog
      open={Boolean(activePolicy)}
      onClose={closePolicy}
      title="Atelier Policies & Care"
      titleId="policy-dialog-title"
      variant="modal-narrow"
    >
      <div className="segmented-tabs" role="tablist" aria-label="Store policy sections">
        {POLICY_TABS.map((tab) => (
          <button
            key={tab.id}
            id={`policy-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={current === tab.id}
            aria-controls={`policy-panel-${tab.id}`}
            className={`segmented-tab ${current === tab.id ? 'is-active' : ''}`}
            onClick={() => openPolicy(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {current === 'shipping' ? (
        <div
          id="policy-panel-shipping"
          role="tabpanel"
          aria-labelledby="policy-tab-shipping"
          className="policy-copy"
        >
          <h3>Express Shipping</h3>
          <p>
            Orders over <strong>{formatINR(FREE_SHIPPING_THRESHOLD)}</strong> qualify for
            complimentary insured express delivery across India.
          </p>
          <ul>
            <li>Dispatched within 24–48 business hours after quality inspection.</li>
            <li>Metro delivery typically arrives in 2–4 business days; other regions in 4–6 days.</li>
            <li>Every timepiece ships in a cushioned presentation case with tracking updates in your account.</li>
          </ul>
        </div>
      ) : null}

      {current === 'warranty' ? (
        <div
          id="policy-panel-warranty"
          role="tabpanel"
          aria-labelledby="policy-tab-warranty"
          className="policy-copy"
        >
          <h3>2-Year Atelier Warranty</h3>
          <p>
            Every J&amp;W timepiece is covered for 24 months from the date of delivery against
            manufacturing defects in the mechanical movement, crown, and sapphire crystal assembly.
          </p>
          <ul>
            <li>Outerwear hardware (zippers, snaps, and seams) is covered for 12 months under normal wear.</li>
            <li>Excludes accidental impact damage, water ingress from an unscrewed crown, and normal leather patina.</li>
            <li>
              Contact <a href="mailto:hello@jw-atelier.com">hello@jw-atelier.com</a> with your order
              ID for priority servicing.
            </li>
          </ul>
        </div>
      ) : null}

      {current === 'materials' ? (
        <div
          id="policy-panel-materials"
          role="tabpanel"
          aria-labelledby="policy-tab-materials"
          className="policy-copy"
        >
          <h3>Verified Materials &amp; Care</h3>
          <p>
            We build small batches using honest, repairable materials selected to age gracefully over
            years of wear.
          </p>
          <ul>
            <li>
              <strong>Leather &amp; Suede:</strong> Full-grain Italian calfskin and water-repellent
              goat suede. Store on wide wooden hangers away from direct heat.
            </li>
            <li>
              <strong>Wool &amp; Waxed Cotton:</strong> Dry-clean wool overcoats; sponge-clean
              waxed cotton with cold water only.
            </li>
            <li>
              <strong>Horology:</strong> 316L stainless steel, brushed Grade-2 titanium, and
              anti-reflective sapphire crystals.
            </li>
          </ul>
        </div>
      ) : null}

      {current === 'returns' ? (
        <div
          id="policy-panel-returns"
          role="tabpanel"
          aria-labelledby="policy-tab-returns"
          className="policy-copy"
        >
          <h3>30-Day Returns &amp; Exchanges</h3>
          <p>
            Need a different jacket size or watch strap? Request a return or complimentary size
            exchange within 30 days of delivery.
          </p>
          <ul>
            <li>Pieces must be unworn, unwashed, with original tags, garment bag, or watch box intact.</li>
            <li>Size exchanges are prioritized immediately upon pickup scan.</li>
            <li>
              Email <a href="mailto:hello@jw-atelier.com">hello@jw-atelier.com</a> with your order
              reference to initiate a return label.
            </li>
          </ul>
        </div>
      ) : null}
    </NativeDialog>
  );
};
