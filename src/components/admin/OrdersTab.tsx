import React, { useState } from 'react';
import {
  formatFirebaseError,
  updateOrderPaymentStatus,
  updateOrderStatus,
} from '../../lib/firebase';
import { formatINR, formatOrderDate } from '../../lib/format';
import {
  getPaymentMethodLabel,
  PAYMENT_STATUS_OPTIONS,
} from '../../lib/payment';
import type { OrderRecord, OrderStatus, PaymentStatus } from '../../types';

interface OrdersTabProps {
  orders: OrderRecord[];
  showToast: (msg: string) => void;
  onSelectOrder: (order: OrderRecord) => void;
}

type PaymentFilter = 'all' | 'upi' | 'cod' | 'pending_verification' | 'paid';

export const OrdersTab: React.FC<OrdersTabProps> = ({
  orders,
  showToast,
  onSelectOrder,
}) => {
  const [searchOrd, setSearchOrd] = useState('');
  const [statusOrdFilter, setStatusOrdFilter] = useState<'all' | OrderStatus>('all');
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>('all');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [updatingPayOrderId, setUpdatingPayOrderId] = useState<string | null>(null);

  const filteredOrders = orders.filter((o) => {
    if (statusOrdFilter !== 'all' && o.status !== statusOrdFilter) return false;
    if (paymentFilter === 'upi' && o.paymentMethod !== 'upi') return false;
    if (paymentFilter === 'cod' && o.paymentMethod !== 'cod') return false;
    if (paymentFilter === 'pending_verification' && o.paymentStatus !== 'pending_verification') {
      return false;
    }
    if (paymentFilter === 'paid' && o.paymentStatus !== 'paid') return false;
    const t = searchOrd.trim().toLowerCase();
    if (!t) return true;
    return (
      o.id.toLowerCase().includes(t) ||
      (o.customerName || '').toLowerCase().includes(t) ||
      (o.customerEmail || '').toLowerCase().includes(t) ||
      (o.shippingAddress?.city || '').toLowerCase().includes(t) ||
      (o.paymentUtr || '').toLowerCase().includes(t)
    );
  });

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setUpdatingOrderId(orderId);
    try {
      await updateOrderStatus(orderId, nextStatus);
      showToast(`Order marked ${nextStatus}`);
    } catch (err) {
      showToast(formatFirebaseError(err));
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handlePaymentStatusChange = async (
    orderId: string,
    nextPaymentStatus: PaymentStatus
  ) => {
    setUpdatingPayOrderId(orderId);
    try {
      await updateOrderPaymentStatus(orderId, nextPaymentStatus);
      showToast(`Payment status updated`);
    } catch (err) {
      showToast(formatFirebaseError(err));
    } finally {
      setUpdatingPayOrderId(null);
    }
  };

  const pendingUpiCount = orders.filter(
    (o) => o.paymentStatus === 'pending_verification' && o.status !== 'cancelled'
  ).length;

  return (
    <div>
      <div className="kpi-grid">
        <article className="kpi-card">
          <span className="kpi-label">Total Orders</span>
          <strong className="kpi-value">{orders.length}</strong>
        </article>
        <article className="kpi-card">
          <span className="kpi-label">Pending UPI Verify</span>
          <strong
            className="kpi-value"
            style={pendingUpiCount > 0 ? { color: 'var(--status-warn)' } : undefined}
          >
            {pendingUpiCount}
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
          placeholder="Search order ID, customer, city, or UTR..."
          value={searchOrd}
          onChange={(e) => setSearchOrd(e.target.value)}
        />
        <select
          className="control-select"
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value as PaymentFilter)}
        >
          <option value="all">All Payments</option>
          <option value="pending_verification">Pending UPI Verify</option>
          <option value="upi">UPI / QR</option>
          <option value="cod">Cash on Delivery</option>
          <option value="paid">Paid</option>
        </select>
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
              <th scope="col">Payment</th>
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
                <td>{order.items.map((it) => `${it.qty}× ${it.name}`).join(', ')}</td>
                <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                  {formatINR(order.subtotal)}
                </td>
                <td>
                  <div style={{ fontWeight: 600, fontSize: '12.5px', marginBottom: '4px' }}>
                    {getPaymentMethodLabel(order.paymentMethod)}
                  </div>
                  {order.paymentUtr ? (
                    <button
                      type="button"
                      className="utr-copy-chip"
                      title="Click to copy UTR"
                      onClick={() => {
                        navigator.clipboard
                          .writeText(order.paymentUtr || '')
                          .then(() => showToast('UTR copied'))
                          .catch(() => showToast('Could not copy UTR'));
                      }}
                    >
                      UTR: {order.paymentUtr}
                    </button>
                  ) : null}
                  <div>
                    <select
                      className="inline-select"
                      aria-label={`Payment status for order ${order.id.slice(0, 8)}`}
                      value={
                        order.paymentStatus ||
                        (order.paymentMethod === 'upi' ? 'pending_verification' : 'cod_pending')
                      }
                      disabled={updatingPayOrderId === order.id}
                      onChange={(e) =>
                        handlePaymentStatusChange(order.id, e.target.value as PaymentStatus)
                      }
                    >
                      {PAYMENT_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </td>
                <td>
                  <select
                    className="inline-select"
                    aria-label={`Order status for order ${order.id.slice(0, 8)}`}
                    value={order.status}
                    disabled={updatingOrderId === order.id}
                    onChange={(e) =>
                      handleStatusChange(order.id, e.target.value as OrderStatus)
                    }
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
                    onClick={() => onSelectOrder(order)}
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
  );
};
