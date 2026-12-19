import React from 'react';
import { formatINR } from '../../lib/format';
import { getPaymentMethodLabel, getPaymentStatusLabel } from '../../lib/payment';
import type { OrderRecord } from '../../types';
import { NativeDialog } from '../NativeDialog';

interface OrderDetailDialogProps {
  order: OrderRecord | null;
  onClose: () => void;
  showToast?: (msg: string) => void;
}

export const OrderDetailDialog: React.FC<OrderDetailDialogProps> = ({
  order,
  onClose,
  showToast,
}) => {
  return (
    <NativeDialog
      open={Boolean(order)}
      onClose={onClose}
      title={order ? `Order #${order.id.slice(0, 8).toUpperCase()}` : 'Order'}
      titleId="order-detail-title"
      variant="modal-narrow"
    >
      {order ? (
        <div className="form-grid">
          <div className="order-card">
            <div className="order-card-head">
              <strong>Customer &amp; Shipping</strong>
              <span className="order-pill">{order.status}</span>
            </div>
            <div>{order.shippingAddress?.fullName || order.customerName}</div>
            <div className="product-sub">{order.customerEmail}</div>
            <div className="product-sub">{order.shippingAddress?.phone}</div>
            <div style={{ marginTop: '6px', fontSize: '13.5px' }}>
              {order.shippingAddress?.street}, {order.shippingAddress?.city},{' '}
              {order.shippingAddress?.state} – {order.shippingAddress?.postalCode}
            </div>
          </div>

          <div className="order-card">
            <div className="order-card-head">
              <strong>Payment</strong>
              <span className="order-pill">
                {getPaymentStatusLabel(order.paymentStatus)}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span className="product-sub">Method</span>
              <span style={{ fontWeight: 600 }}>{getPaymentMethodLabel(order.paymentMethod)}</span>
            </div>
            {order.paymentUpiId ? (
              <div
                style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}
              >
                <span className="product-sub">Payee UPI ID</span>
                <code style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                  {order.paymentUpiId}
                </code>
              </div>
            ) : null}
            {order.paymentUtr ? (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '4px',
                }}
              >
                <span className="product-sub">UTR / Reference</span>
                <button
                  type="button"
                  className="utr-copy-chip"
                  onClick={() => {
                    navigator.clipboard
                      .writeText(order.paymentUtr || '')
                      .then(() => showToast?.('UTR copied to clipboard'))
                      .catch(() => showToast?.('Could not copy UTR'));
                  }}
                >
                  {order.paymentUtr} (Copy)
                </button>
              </div>
            ) : null}
            {typeof order.codFee === 'number' && order.codFee > 0 ? (
              <div
                style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}
              >
                <span className="product-sub">COD Handling Fee</span>
                <span style={{ fontFamily: 'var(--font-mono)' }}>{formatINR(order.codFee)}</span>
              </div>
            ) : null}
          </div>

          <div className="order-card">
            <strong style={{ display: 'block', marginBottom: '8px' }}>Items</strong>
            {order.items.map((it, idx) => (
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
              style={{
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: '10px',
                marginBottom: 0,
              }}
            >
              <span>Total</span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{formatINR(order.subtotal)}</span>
            </div>
          </div>
        </div>
      ) : null}
    </NativeDialog>
  );
};
