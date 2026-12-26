import React, { useState } from 'react';
import { Tag, Plus, Percent, Check, Copy } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function AdminOffers() {
  const { offers, addOffer } = useAdmin();
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newDiscount, setNewDiscount] = useState('');
  const [newMinOrder, setNewMinOrder] = useState('₹499');

  const handleCreate = (e) => {
    e.preventDefault();
    if (!newCode.trim()) return;
    addOffer({
      code: newCode.trim().toUpperCase(),
      discount: newDiscount.trim(),
      type: 'Promo Code',
      minOrder: newMinOrder,
      expiry: '31 Jan 2025',
    });
    setNewCode('');
    setNewDiscount('');
    setShowAddForm(false);
  };

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 4px 0' }}>Coupons & Promotions</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px' }}>
            Drive seasonal campaigns and discounts for moms and new families.
          </p>
        </div>
        <button
          className="admin-btn-primary"
          onClick={() => setShowAddForm(!showAddForm)}
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <Plus size={16} /> Create New Coupon
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleCreate}
          style={{
            background: '#ffffff',
            padding: '20px',
            borderRadius: '14px',
            border: '1px solid #fecdd3',
            marginBottom: '24px',
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <input
            className="admin-form-input"
            placeholder="Coupon Code (e.g. LITTLESTEP20)"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value)}
            required
            style={{ width: '220px' }}
          />
          <input
            className="admin-form-input"
            placeholder="Discount (e.g. 20% OFF)"
            value={newDiscount}
            onChange={(e) => setNewDiscount(e.target.value)}
            required
            style={{ width: '180px' }}
          />
          <button type="submit" className="admin-btn-primary">Activate Coupon</button>
          <button type="button" className="admin-btn-secondary" onClick={() => setShowAddForm(false)}>Cancel</button>
        </form>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '18px',
        }}
      >
        {offers.map((offer) => (
          <div
            key={offer.id}
            className="admin-stat-card"
            style={{
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#ffeef3',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  fontFamily: 'monospace',
                  fontSize: '15px',
                  fontWeight: 800,
                  color: '#e85d88',
                  letterSpacing: '0.5px'
                }}
              >
                <Tag size={15} />
                {offer.code}
              </div>
              <span className="admin-status-pill active">{offer.status}</span>
            </div>

            <div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#1e293b', marginBottom: '4px' }}>
                {offer.discount}
              </div>
              <div style={{ fontSize: '12.5px', color: '#64748b' }}>
                Min. order: {offer.minOrder} · Valid till {offer.expiry}
              </div>
            </div>

            <div
              style={{
                width: '100%',
                paddingTop: '10px',
                borderTop: '1px solid #f1f3f7',
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '12px',
                color: '#94a3b8',
                fontWeight: 600,
              }}
            >
              <span>Redeemed {offer.usages} times</span>
              <span style={{ color: '#16a34a' }}>Active Promo</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

