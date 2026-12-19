import React from 'react';
import { formatINR, formatOrderDate } from '../../lib/format';
import { getPaymentMethodLabel, getPaymentStatusLabel } from '../../lib/payment';
import type { OrderRecord } from '../../types';

interface OrdersTabProps {
  orders: OrderRecord[];
  ordersLoading: boolean;
  ordersError: string;
  onShopCollection: () => void;
}

const STATUS_STEPS: ReadonlyArray<{ key: OrderRecord['status']; label: string }> = [
  { key: 'placed', label: 'Placed' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

export const OrdersTab: React.FC<OrdersTabProps> = ({
  orders,
  ordersLoading,
  ordersError,
  onShopCollection,
}) => {
  return (
    <>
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
          <button type="button" className="btn btn-primary btn-sm" onClick={onShopCollection}>
            Shop Collection
          </button>
        </div>
      ) : (
        <div className="orders-stack" style={{ maxHeight: 'none' }}>
          {orders.map((order) => {
            const activeStepIdx = STATUS_STEPS.findIndex((s) => s.key === order.status);
            return (
              <article key={order.id} className="order-card">
                <div className="order-card-head">
                  <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                    #{order.id.slice(0, 8).toUpperCase()}
                  </strong>
                  <span className="order-pill">
                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </span>
                </div>
                <div className="product-sub" style={{ marginBottom: '6px' }}>
                  {formatOrderDate(order.createdMillis)}
                  {order.shippingAddress?.city
                    ? ` · ${order.shippingAddress.city}, ${order.shippingAddress.postalCode}`
                    : ''}
                </div>
                {order.status !== 'cancelled' && activeStepIdx >= 0 ? (
                  <div className="order-progress" aria-label="Order progress">
                    {STATUS_STEPS.map((step, idx) => (
                      <span
                        key={step.key}
                        className={`order-progress-step ${idx <= activeStepIdx ? 'is-done' : ''}`}
                      >
                        {step.label}
                      </span>
                    ))}
                  </div>
                ) : null}
                <p style={{ fontSize: '13px', margin: '0 0 8px' }}>
                  {order.items.map((i) => `${i.qty}× ${i.name} (${i.variant})`).join(', ')}
                </p>
                <div className="order-payment-row">
                  <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '14px' }}>
                    {formatINR(order.subtotal)}
                  </strong>
                  {order.paymentMethod ? (
                    <span className="product-sub">
                      {getPaymentMethodLabel(order.paymentMethod)} ·{' '}
                      <span
                        className={`payment-status-text ${order.paymentStatus === 'paid' ? 'is-paid' : order.paymentStatus === 'pending_verification' ? 'is-pending' : ''}`}
                      >
                        {getPaymentStatusLabel(order.paymentStatus)}
                      </span>
                      {order.paymentUtr ? ` · UTR ${order.paymentUtr}` : ''}
                    </span>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
};
