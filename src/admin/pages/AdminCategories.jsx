import React, { useState } from 'react';
import { LayoutGrid, Plus, Heart, Baby, Milk, Smile, Shirt, Sparkles, Compass, Home, Gift } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function AdminCategories() {
  const { categories, setCategories, showToast } = useAdmin();
  const [newCatName, setNewCatName] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const iconMap = {
    Heart, Baby, Milk, Smile, Shirt, Sparkles, Compass, Home, Gift
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const slug = newCatName.toLowerCase().replace(/\s+/g, '-');
    const newCat = {
      id: slug,
      name: newCatName.trim(),
      productsCount: 0,
      revenue: '₹0',
      status: 'Active',
      icon: 'Sparkles',
    };
    setCategories(prev => [newCat, ...prev]);
    setNewCatName('');
    setShowAddForm(false);
    showToast(`Category "${newCatName}" created successfully!`);
  };

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 4px 0' }}>Store Categories</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px' }}>
            Curate and monitor catalog collections, departments, and sales volume.
          </p>
        </div>
        <button
          className="admin-btn-primary"
          onClick={() => setShowAddForm(!showAddForm)}
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <Plus size={16} /> Add Category
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddCategory}
          style={{
            background: '#ffffff',
            padding: '20px',
            borderRadius: '14px',
            border: '1px solid #fecdd3',
            marginBottom: '24px',
            display: 'flex',
            gap: '12px',
            alignItems: 'center',
          }}
        >
          <input
            type="text"
            className="admin-form-input"
            placeholder="New Category Name (e.g. Organic Cottons)"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            required
            style={{ maxWidth: '340px' }}
          />
          <button type="submit" className="admin-btn-primary">Save Category</button>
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
        {categories.map((cat) => {
          const IconComp = iconMap[cat.icon] || LayoutGrid;
          return (
            <div
              key={cat.id}
              className="admin-stat-card"
              style={{
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: '14px',
                position: 'relative'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <div className="admin-stat-icon-wrap pink" style={{ width: '44px', height: '44px' }}>
                  <IconComp size={22} />
                </div>
                <span className="admin-status-pill active">{cat.status}</span>
              </div>

              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 800, margin: '0 0 4px 0', color: '#1e2532' }}>
                  {cat.name}
                </h3>
                <div style={{ display: 'flex', gap: '16px', fontSize: '12.5px', color: '#64748b' }}>
                  <span><b>{cat.productsCount}</b> items</span>
                  <span>Revenue: <b style={{ color: '#1e2532' }}>{cat.revenue}</b></span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

