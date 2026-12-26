import React, { useState } from 'react';
import { ShoppingBag, Search, Filter, CheckCircle2, Clock, Truck, XCircle } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function AdminOrders() {
  const { orders, updateOrderStatus } = useAdmin();
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredOrders = orders.filter((o) => {
    const matchesStatus = statusFilter === 'All' || o.status.toLowerCase() === statusFilter.toLowerCase();
    const matchesSearch =
      o.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.customer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (o.email && o.email.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 4px 0' }}>Orders & Shipments</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px' }}>
            Track order fulfillment, dispatch updates, and customer transactions.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          marginBottom: '20px',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ position: 'relative', width: '320px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#94a3b8' }} />
          <input
            type="text"
            placeholder="Search by Order ID or Customer..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="admin-form-input"
            style={{ paddingLeft: '38px', borderRadius: '24px' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          {['All', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              style={{
                padding: '6px 14px',
                borderRadius: '20px',
                fontSize: '12.5px',
                fontWeight: 700,
                border: '1px solid',
                cursor: 'pointer',
                borderColor: statusFilter === st ? '#e85d88' : '#e2e8f0',
                background: statusFilter === st ? '#ffeef3' : '#ffffff',
                color: statusFilter === st ? '#e85d88' : '#475569',
              }}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="admin-table-card">
        <div className="admin-table-responsive">
          <table className="admin-products-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Date & Time</th>
                <th>Items Purchased</th>
                <th>Amount</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Update Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((ord) => (
                <tr key={ord.id}>
                  <td style={{ fontWeight: 800, color: '#1e2532' }}>#{ord.id}</td>
                  <td>
                    <div>
                      <div style={{ fontWeight: 700, color: '#334155' }}>{ord.customer}</div>
                      <div style={{ fontSize: '11px', color: '#94a3b8' }}>{ord.email}</div>
                    </div>
                  </td>
                  <td style={{ fontSize: '12.5px', color: '#64748b' }}>{ord.date}</td>
                  <td style={{ fontSize: '12.5px', color: '#475569' }}>
                    {ord.items ? ord.items.join(', ') : 'Assorted Nest Items'}
                  </td>
                  <td style={{ fontWeight: 800, color: '#0f172a' }}>₹{ord.amount.toLocaleString('en-IN')}</td>
                  <td style={{ fontSize: '12px', color: '#64748b' }}>{ord.paymentMethod}</td>
                  <td>
                    <span className={`admin-order-pill ${ord.status}`}>
                      {ord.status}
                    </span>
                  </td>
                  <td>
                    <select
                      className="admin-form-select"
                      style={{ padding: '4px 8px', fontSize: '12px', width: '130px' }}
                      value={ord.status}
                      onChange={(e) => updateOrderStatus(ord.id, e.target.value)}
                    >
                      <option value="Processing">Processing</option>
                      <option value="Shipped">Shipped</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

