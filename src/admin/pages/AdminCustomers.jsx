import React, { useState } from 'react';
import { Users, Search, Mail, Phone, MapPin } from 'lucide-react';

export function AdminCustomers() {
  const [search, setSearch] = useState('');

  const customersList = [
    { id: 'CUST-101', name: 'Priya Sundaram', email: 'priya.s@example.com', phone: '+91 98401 23456', city: 'Chennai', ordersCount: 5, totalSpent: '₹12,450', joined: 'Oct 2024' },
    { id: 'CUST-102', name: 'Arjun Mukund', email: 'arjun.m@example.com', phone: '+91 97890 87654', city: 'Coimbatore', ordersCount: 3, totalSpent: '₹6,890', joined: 'Nov 2024' },
    { id: 'CUST-103', name: 'Sneha Raghavan', email: 'sneha.r@example.com', phone: '+91 99402 11223', city: 'Bangalore', ordersCount: 4, totalSpent: '₹9,320', joined: 'Sep 2024' },
    { id: 'CUST-104', name: 'Karthik V.', email: 'karthik.v@example.com', phone: '+91 94441 55667', city: 'Madurai', ordersCount: 7, totalSpent: '₹18,200', joined: 'Aug 2024' },
    { id: 'CUST-105', name: 'Meera Krishnan', email: 'meera.k@example.com', phone: '+91 98840 99887', city: 'Trichy', ordersCount: 2, totalSpent: '₹4,190', joined: 'Nov 2024' },
    { id: 'CUST-106', name: 'Deepika Raman', email: 'deepika.r@example.com', phone: '+91 98411 77889', city: 'Salem', ordersCount: 6, totalSpent: '₹15,600', joined: 'Jul 2024' },
  ];

  const filtered = customersList.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase()) ||
    c.city.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 4px 0' }}>Customer Directory</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px' }}>
            Profiles of registered parents, purchase frequency, and lifetime spend.
          </p>
        </div>
      </div>

      <div style={{ marginBottom: '20px', maxWidth: '340px' }}>
        <input
          type="text"
          className="admin-form-input"
          placeholder="Search by name, email, or city..."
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
                <th>Location</th>
                <th>Orders</th>
                <th>Total Spent</th>
                <th>Member Since</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div>
                      <div style={{ fontWeight: 800, color: '#1e293b' }}>{c.name}</div>
                      <div style={{ fontSize: '11px', color: '#94a3b8' }}>ID: {c.id}</div>
                    </div>
                  </td>
                  <td>
                    <div style={{ fontSize: '12.5px', color: '#475569' }}>
                      <div>{c.email}</div>
                      <div style={{ color: '#94a3b8' }}>{c.phone}</div>
                    </div>
                  </td>
                  <td style={{ fontSize: '13px', color: '#475569' }}>{c.city}</td>
                  <td>
                    <span className="admin-stock-badge good">{c.ordersCount} orders</span>
                  </td>
                  <td style={{ fontWeight: 800, color: '#0f172a' }}>{c.totalSpent}</td>
                  <td style={{ fontSize: '12.5px', color: '#64748b' }}>{c.joined}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

