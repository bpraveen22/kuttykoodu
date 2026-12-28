import React, { useState } from 'react';
import { useAdmin } from '../AdminContext';

export function AdminCustomers() {
  const { customers, backendConnected } = useAdmin();
  const [search, setSearch] = useState('');

  const rows = backendConnected
    ? customers.map(c => ({
        id: `CUST-${c.id}`,
        name: c.name,
        email: c.email,
        phone: c.phone || '—',
        ordersCount: c.orders_count,
        totalSpent: `₹${Number(c.total_spent || 0).toLocaleString('en-IN')}`,
        joined: c.created_at ? new Date(c.created_at).toLocaleDateString('en-IN') : '—',
      }))
    : [];

  const filtered = rows.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 4px 0' }}>Customer Directory</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px' }}>
            Profiles of registered parents, order frequency, and verified paid spend.
          </p>
        </div>
      </div>

      <div style={{ marginBottom: '20px', maxWidth: '340px' }}>
        <input
          type="text"
          className="admin-form-input"
          placeholder="Search by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ borderRadius: '24px' }}
        />
      </div>

      <div className="admin-table-card">
        <div className="admin-table-responsive">
          <table className="admin-products-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Contact</th>
                <th>Orders</th>
                <th>Paid Spend</th>
                <th>Member Since</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: '#94a3b8', padding: '24px' }}>No registered customers yet.</td></tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div style={{ fontWeight: 800, color: '#1e293b' }}>{c.name}</div>
                      <div style={{ fontSize: '11px', color: '#94a3b8' }}>ID: {c.id}</div>
                    </td>
                    <td>
                      <div style={{ fontSize: '12.5px', color: '#475569' }}>
                        <div>{c.email}</div>
                        <div style={{ color: '#94a3b8' }}>{c.phone}</div>
                      </div>
                    </td>
                    <td><span className="admin-stock-badge good">{c.ordersCount} orders</span></td>
                    <td style={{ fontWeight: 800, color: '#0f172a' }}>{c.totalSpent}</td>
                    <td style={{ fontSize: '12.5px', color: '#64748b' }}>{c.joined}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
