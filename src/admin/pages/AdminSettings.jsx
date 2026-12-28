import React, { useState, useEffect } from 'react';
import { Save, Store, CreditCard, Banknote } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function AdminSettings() {
  const { storeSettings, saveStoreSettings } = useAdmin();
  const [form, setForm] = useState({
    store_name: 'KuttyKoodu',
    tagline: 'From Bump to Little Steps',
    support_email: 'care@kuttykoodu.com',
    support_phone: '+91 98765 43210',
    address: '12, Nest Avenue, Anna Nagar, Chennai, Tamil Nadu 600040',
    free_delivery_threshold: '999',
    delivery_charge: '79',
    cod_enabled: 'true',
    cod_max_order_value: '5000',
    cod_allowed_pincodes: '',
  });

  useEffect(() => {
    if (storeSettings && Object.keys(storeSettings).length > 0) {
      setForm(prev => ({ ...prev, ...storeSettings }));
    }
  }, [storeSettings]);

  const handleSave = async (e) => {
    e.preventDefault();
    await saveStoreSettings(form);
  };

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 4px 0' }}>Store Settings, Delivery &amp; COD Rules</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px' }}>
            Configure shipping thresholds, COD availability, maximum COD order value, and PIN code eligibility.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} style={{ maxWidth: '800px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div className="admin-stat-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Store size={18} color="#e85d88" /> General Store Information
          </h3>

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>Store Brand Name</label>
              <input className="admin-form-input" value={form.store_name} onChange={e => setForm({ ...form, store_name: e.target.value })} />
            </div>
            <div className="admin-form-group">
              <label>Store Tagline</label>
              <input className="admin-form-input" value={form.tagline} onChange={e => setForm({ ...form, tagline: e.target.value })} />
            </div>
          </div>

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>Customer Care Email</label>
              <input className="admin-form-input" value={form.support_email} onChange={e => setForm({ ...form, support_email: e.target.value })} />
            </div>
            <div className="admin-form-group">
              <label>Support Phone Number</label>
              <input className="admin-form-input" value={form.support_phone} onChange={e => setForm({ ...form, support_phone: e.target.value })} />
            </div>
          </div>

          <div className="admin-form-group">
            <label>Dispatch Address</label>
            <input className="admin-form-input" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
          </div>
        </div>

        <div className="admin-stat-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CreditCard size={18} color="#0ea5e9" /> Delivery Charges
          </h3>
          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>Free Delivery Threshold (₹)</label>
              <input type="number" className="admin-form-input" value={form.free_delivery_threshold} onChange={e => setForm({ ...form, free_delivery_threshold: e.target.value })} />
            </div>
            <div className="admin-form-group">
              <label>Standard Delivery Charge (₹)</label>
              <input type="number" className="admin-form-input" value={form.delivery_charge} onChange={e => setForm({ ...form, delivery_charge: e.target.value })} />
            </div>
          </div>
        </div>

        <div className="admin-stat-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Banknote size={18} color="#f59e0b" /> Cash on Delivery (COD) Configuration
          </h3>

          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 700, fontSize: '14px' }}>
            <input
              type="checkbox"
              checked={String(form.cod_enabled).toLowerCase() === 'true'}
              onChange={e => setForm({ ...form, cod_enabled: e.target.checked ? 'true' : 'false' })}
            />
            Enable Cash on Delivery at checkout
          </label>

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>Maximum COD Order Value (₹)</label>
              <input type="number" className="admin-form-input" value={form.cod_max_order_value} onChange={e => setForm({ ...form, cod_max_order_value: e.target.value })} />
            </div>
            <div className="admin-form-group">
              <label>Eligible PIN Codes (comma-separated, leave blank for all India)</label>
              <input className="admin-form-input" placeholder="e.g. 600001,600040,560001" value={form.cod_allowed_pincodes} onChange={e => setForm({ ...form, cod_allowed_pincodes: e.target.value })} />
            </div>
          </div>
        </div>

        <div>
          <button type="submit" className="admin-btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <Save size={16} /> Save Settings to Backend
          </button>
        </div>
      </form>
    </div>
  );
}
