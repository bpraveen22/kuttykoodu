import React, { useState } from 'react';
import { Settings, Save, Store, Shield, Bell, CreditCard } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function AdminSettings() {
  const { showToast } = useAdmin();
  const [storeData, setStoreData] = useState({
    storeName: 'KuttyKoodu',
    tagline: 'From Bump to Little Steps',
    email: 'care@kuttykoodu.com',
    phone: '+91 98765 43210',
    address: '12, Nest Avenue, Anna Nagar, Chennai, Tamil Nadu 600040',
    currency: 'INR (₹)',
    freeShippingThreshold: '999',
    gstRate: '5%',
    orderNotifications: true,
    lowStockNotifications: true,
  });

  const handleSave = (e) => {
    e.preventDefault();
    showToast('Store settings saved successfully!');
  };

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 4px 0' }}>Store Settings & Configuration</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px' }}>
            Customize your brand profile, contact addresses, shipping policies, and alert settings.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} style={{ maxWidth: '780px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div className="admin-stat-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Store size={18} color="#e85d88" /> General Store Information
          </h3>

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>Store Brand Name</label>
              <input
                className="admin-form-input"
                value={storeData.storeName}
                onChange={(e) => setStoreData({ ...storeData, storeName: e.target.value })}
              />
            </div>
            <div className="admin-form-group">
              <label>Store Tagline</label>
              <input
                className="admin-form-input"
                value={storeData.tagline}
                onChange={(e) => setStoreData({ ...storeData, tagline: e.target.value })}
              />
            </div>
          </div>

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>Customer Care Email</label>
              <input
                className="admin-form-input"
                value={storeData.email}
                onChange={(e) => setStoreData({ ...storeData, email: e.target.value })}
              />
            </div>
            <div className="admin-form-group">
              <label>Support Phone Number</label>
              <input
                className="admin-form-input"
                value={storeData.phone}
                onChange={(e) => setStoreData({ ...storeData, phone: e.target.value })}
              />
            </div>
          </div>

          <div className="admin-form-group">
            <label>Physical Store / Dispatch Address</label>
            <input
              className="admin-form-input"
              value={storeData.address}
              onChange={(e) => setStoreData({ ...storeData, address: e.target.value })}
            />
          </div>
        </div>

        <div className="admin-stat-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CreditCard size={18} color="#0ea5e9" /> Commerce & Shipping Rules
          </h3>

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>Currency</label>
              <input
                className="admin-form-input"
                value={storeData.currency}
                disabled
              />
            </div>
            <div className="admin-form-group">
              <label>Free Shipping Threshold (₹)</label>
              <input
                type="number"
                className="admin-form-input"
                value={storeData.freeShippingThreshold}
                onChange={(e) => setStoreData({ ...storeData, freeShippingThreshold: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div>
          <button type="submit" className="admin-btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <Save size={16} /> Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}

