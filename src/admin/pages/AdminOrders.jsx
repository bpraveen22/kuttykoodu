import React, { useState } from 'react';
import { Search, Banknote, ChevronDown, ChevronUp, CreditCard, RefreshCw } from 'lucide-react';
import { useAdmin } from '../AdminContext';

const ALL_STATUSES = [
  'Pending Payment',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Return Requested',
  'Returned',
  'Refund Pending',
  'Refunded',
];

export function AdminOrders() {
  const { orders, updateOrderStatus, markCodCollected, refreshAdminData } = useAdmin();
  const [statusFilter, setStatusFilter] = useState('All');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const filteredOrders = orders.filter((o) => {
    const orderStatus = o.order_status || o.status || '';
    const payMethod = (o.payment_method || o.paymentMethod || '').toUpperCase();
    const matchesStatus = statusFilter === 'All' || orderStatus.toLowerCase() === statusFilter.toLowerCase();
    const matchesMethod = paymentMethodFilter === 'All' || payMethod === paymentMethodFilter;
    const matchesDate = !dateFilter || (o.created_at && o.created_at.slice(0, 10) === dateFilter);
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(o.id).toLowerCase().includes(q) ||
      String(o.customer || o.customer_name || '').toLowerCase().includes(q) ||
      String(o.email || o.customer_email || '').toLowerCase().includes(q) ||
      String(o.customer_mobile || '').includes(q);
    return matchesStatus && matchesMethod && matchesDate && matchesSearch;
  });

  const handleStatusChange = (ord, nextStatus) => {
    if (nextStatus === 'Cancelled') {
      const reason = window.prompt(`Reason for cancelling order ${ord.id}?`, 'Cancelled by admin');
      if (reason === null) return;
      updateOrderStatus(ord.id, nextStatus, reason);
    } else {
      updateOrderStatus(ord.id, nextStatus);
    }
  };

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 4px 0' }}>Orders &amp; Shipments</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px' }}>
            Search, filter by date/payment/status, inspect addresses &amp; items, update fulfillment, and track COD cash collection.
          </p>
        </div>
        <button className="admin-btn-secondary" onClick={refreshAdminData} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* Filters & Search */}
      <div
        style={{
          display: 'flex',
          gap: '10px',
          marginBottom: '18px',
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: '340px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#94a3b8' }} />
          <input
            type="text"
            placeholder="Search Order ID, name, email, phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="admin-form-input"
            style={{ paddingLeft: '38px', borderRadius: '24px' }}
          />
        </div>

        <select
          className="admin-form-select"
          value={paymentMethodFilter}
          onChange={(e) => setPaymentMethodFilter(e.target.value)}
          style={{ width: '165px' }}
          aria-label="Filter by payment method"
        >
          <option value="All">All Payments</option>
          <option value="RAZORPAY">Online (Razorpay)</option>
          <option value="COD">Cash on Delivery</option>
        </select>

        <select
          className="admin-form-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ width: '185px' }}
          aria-label="Filter by order status"
        >
          <option value="All">All Statuses</option>
          {ALL_STATUSES.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>

        <input
          type="date"
          className="admin-form-input"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          style={{ width: '160px' }}
          aria-label="Filter by order date"
        />

        {(dateFilter || paymentMethodFilter !== 'All' || statusFilter !== 'All' || searchTerm) && (
          <button
            className="admin-btn-secondary"
            onClick={() => {
              setDateFilter('');
              setPaymentMethodFilter('All');
              setStatusFilter('All');
              setSearchTerm('');
            }}
          >
            Clear
          </button>
        )}
      </div>

      {/* Orders Table */}
      <div className="admin-table-card">
        <div className="admin-table-responsive">
          <table className="admin-products-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Items</th>
                <th>Amount</th>
                <th>Payment</th>
                <th>Order Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: '#94a3b8', padding: '28px' }}>
                    No orders match your filters.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((ord) => {
                  const status = ord.order_status || ord.status;
                  const payMethod = ord.payment_method || ord.paymentMethod || '';
                  const payStatus = ord.payment_status || (payMethod === 'COD' ? 'Pending' : 'Paid');
                  const isExpanded = expandedId === ord.id;
                  const itemSummary = ord.itemNames
                    ? ord.itemNames.join(', ')
                    : Array.isArray(ord.items)
                    ? ord.items.map(it => typeof it === 'string' ? it : `${it.product_name}${it.size ? ` (${it.size})` : ''} ×${it.quantity}`).join(', ')
                    : '—';

                  return (
                    <React.Fragment key={ord.id}>
                      <tr>
                        <td style={{ fontWeight: 800, color: '#1e2532' }}>
                          <button
                            onClick={() => setExpandedId(isExpanded ? null : ord.id)}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 800, color: '#e85d88', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                          >
                            {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                            {ord.id}
                          </button>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, color: '#334155' }}>{ord.customer || ord.customer_name}</div>
                          <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                            {ord.email || ord.customer_email}{ord.customer_mobile ? ` · ${ord.customer_mobile}` : ''}
                          </div>
                        </td>
                        <td style={{ fontSize: '12px', color: '#64748b' }}>{ord.date}</td>
                        <td style={{ fontSize: '12px', color: '#475569', maxWidth: '220px' }}>{itemSummary}</td>
                        <td style={{ fontWeight: 800, color: '#0f172a' }}>₹{Number(ord.amount || ord.total_amount || 0).toLocaleString('en-IN')}</td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '11.5px' }}>
                            <span style={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              {payMethod === 'COD' ? <Banknote size={13} /> : <CreditCard size={13} />}
                              {payMethod}
                            </span>
                            <span className={`admin-order-pill ${payStatus}`}>{payStatus}</span>
                          </div>
                        </td>
                        <td>
                          <span className={`admin-order-pill ${status}`}>{status}</span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <select
                              className="admin-form-select"
                              style={{ padding: '4px 8px', fontSize: '12px', width: '150px' }}
                              value={status}
                              onChange={(e) => handleStatusChange(ord, e.target.value)}
                              aria-label={`Update status for ${ord.id}`}
                            >
                              {ALL_STATUSES.map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                            {payMethod === 'COD' && payStatus === 'Pending' && status !== 'Cancelled' && (
                              <button
                                className="admin-btn-primary"
                                style={{ padding: '5px 8px', fontSize: '11px', width: '150px' }}
                                onClick={() => markCodCollected(ord.id, 'Cash collected on delivery')}
                              >
                                Mark COD Collected
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr>
                          <td colSpan={8} style={{ background: '#fff8fb', padding: '14px 18px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', fontSize: '12.5px' }}>
                              <div>
                                <strong style={{ display: 'block', marginBottom: '4px', color: '#1e2532' }}>Delivery Address</strong>
                                {ord.address ? (
                                  <div style={{ color: '#475569', lineHeight: 1.5 }}>
                                    {ord.address.full_name} ({ord.address.mobile})<br />
                                    {ord.address.apartment}, {ord.address.street}
                                    {ord.address.landmark ? `, ${ord.address.landmark}` : ''}<br />
                                    {ord.address.city}, {ord.address.state} - {ord.address.pincode}
                                  </div>
                                ) : (
                                  <span style={{ color: '#94a3b8' }}>Address not available</span>
                                )}
                              </div>

                              <div>
                                <strong style={{ display: 'block', marginBottom: '4px', color: '#1e2532' }}>Payment Breakdown</strong>
                                <div style={{ color: '#475569', lineHeight: 1.6 }}>
                                  Subtotal: ₹{Number(ord.subtotal || 0).toLocaleString('en-IN')}<br />
                                  Coupon: {ord.coupon_code ? `${ord.coupon_code} (−₹${ord.coupon_discount})` : 'None'}<br />
                                  Delivery: ₹{Number(ord.delivery_charge || 0).toLocaleString('en-IN')}<br />
                                  {ord.razorpay_order_id && <span>Razorpay Order: <code>{ord.razorpay_order_id}</code><br /></span>}
                                  {ord.cod_collected_by && <span>COD Collected by: {ord.cod_collected_by}</span>}
                                </div>
                              </div>

                              {ord.status_history?.length > 0 && (
                                <div>
                                  <strong style={{ display: 'block', marginBottom: '4px', color: '#1e2532' }}>Status History</strong>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', color: '#475569' }}>
                                    {ord.status_history.map((h) => (
                                      <div key={h.id}>
                                        <strong>{h.to_status}</strong> — {h.note}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
