import React, { useState } from 'react';
import { formatFirebaseError, updateOrderStatus } from '../../lib/firebase';
import { formatINR, formatOrderDate } from '../../lib/format';
import type { OrderRecord, OrderStatus } from '../../types';

interface OrdersTabProps {
  orders: OrderRecord[];
  showToast: (msg: string) => void;
  onSelectOrder: (order: OrderRecord) => void;
}

export const OrdersTab: React.FC<OrdersTabProps> = ({
  orders,
  showToast,
  onSelectOrder,
}) => {
  const [searchOrd, setSearchOrd] = useState('');
  const [statusOrdFilter, setStatusOrdFilter] = useState<'all' | OrderStatus>('all');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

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

  return (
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
                <td>{order.items.map((it) => `${it.qty}× ${it.name}`).join(', ')}</td>
                <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                  {formatINR(order.subtotal)}
                </td>
                <td>
                  <select
                    className="inline-select"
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
