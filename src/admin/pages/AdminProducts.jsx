import React, { useState } from 'react';
import { Package, Plus, Search, Filter, Edit2, Trash2 } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function AdminProducts() {
  const { products, deleteProduct, setEditingProduct, setIsAddProductModalOpen } = useAdmin();
  const [selectedCat, setSelectedCat] = useState('All');
  const [localSearch, setLocalSearch] = useState('');

  const filteredProducts = products.filter((p) => {
    const matchesCat = selectedCat === 'All' || p.category.toLowerCase() === selectedCat.toLowerCase();
    const matchesSearch =
      p.name.toLowerCase().includes(localSearch.toLowerCase()) ||
      p.sku.toLowerCase().includes(localSearch.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 4px 0' }}>Products Catalog</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px' }}>
            Manage all inventory items, pricing, SKUs, and stock visibility for KuttyKoodu.
          </p>
        </div>
        <button
          className="admin-btn-primary"
          onClick={() => setIsAddProductModalOpen(true)}
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <Plus size={16} /> Add New Product
        </button>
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
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flex: 1, maxWidth: '480px' }}>
          <div style={{ position: 'relative', width: '100%' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Search by title or SKU..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              className="admin-form-input"
              style={{ paddingLeft: '38px', borderRadius: '24px' }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
          {['All', 'Maternity', 'Newborn', 'Feeding', 'Toys', 'Bath & Care'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCat(cat)}
              style={{
                padding: '6px 14px',
                borderRadius: '20px',
                fontSize: '12.5px',
                fontWeight: 700,
                border: '1px solid',
                cursor: 'pointer',
                borderColor: selectedCat === cat ? '#e85d88' : '#e2e8f0',
                background: selectedCat === cat ? '#ffeef3' : '#ffffff',
                color: selectedCat === cat ? '#e85d88' : '#475569',
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Products Table */}
      <div className="admin-table-card">
        <div className="admin-table-responsive">
          <table className="admin-products-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th style={{ textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="admin-product-cell">
                      <img
                        src={p.image || '/images/catalog/item-1.jpg'}
                        alt={p.name}
                        className="admin-prod-thumb"
                        onError={(e) => { e.target.src = '/images/kuttykoodu-icon.png'; }}
                      />
                      <div className="admin-prod-info">
                        <span className="admin-prod-name">{p.name}</span>
                        <span className="admin-prod-sku">SKU: {p.sku}</span>
                      </div>
                    </div>
                  </td>
                  <td style={{ color: '#475569', fontWeight: 600 }}>{p.category}</td>
                  <td style={{ fontWeight: 700, color: '#1e293b' }}>₹{p.price.toLocaleString('en-IN')}</td>
                  <td>
                    <span className={`admin-stock-badge ${p.stock >= 30 ? 'good' : p.stock >= 15 ? 'medium' : 'low'}`}>
                      {p.stock}
                    </span>
                  </td>
                  <td>
                    <span className="admin-status-pill active">{p.status || 'Active'}</span>
                  </td>
                  <td>
                    <div className="admin-table-actions" style={{ justifyContent: 'center' }}>
                      <button
                        className="admin-action-icon-btn"
                        onClick={() => setEditingProduct(p)}
                        title="Edit Product"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        className="admin-action-icon-btn delete"
                        onClick={() => {
                          if (window.confirm(`Delete ${p.name}?`)) deleteProduct(p.id);
                        }}
                        title="Delete Product"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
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

