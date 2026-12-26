import React, { useState } from 'react';
import { Package, ArrowRight, Edit2, Trash2, MoreHorizontal } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function RecentProductsTable({ onNavigateTab }) {
  const { products, deleteProduct, setEditingProduct, searchQuery } = useAdmin();
  const [selectedIds, setSelectedIds] = useState([]);

  // Filter if search query exists
  const displayProducts = products.filter(p => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  }).slice(0, 5); // 5 rows shown in dashboard as in screenshot

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(displayProducts.map(p => p.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleRow = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const getStockBadgeClass = (stock) => {
    if (stock >= 30) return 'good';
    if (stock >= 15) return 'medium';
    return 'low';
  };

  return (
    <div className="admin-table-card">
      <div className="admin-table-header">
        <h3 className="admin-table-title">
          <Package size={20} />
          Recent Products
        </h3>
        <button
          className="admin-view-all-link"
          onClick={() => onNavigateTab('products')}
        >
          View All Products <ArrowRight size={15} />
        </button>
      </div>

      <div className="admin-table-responsive">
        <table className="admin-products-table">
          <thead>
            <tr>
              <th style={{ width: '40px' }}>
                <input
                  type="checkbox"
                  onChange={handleSelectAll}
                  checked={displayProducts.length > 0 && selectedIds.length === displayProducts.length}
                  aria-label="Select all products"
                />
              </th>
              <th>Product</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th style={{ textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {displayProducts.map((prod) => (
              <tr key={prod.id}>
                <td>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(prod.id)}
                    onChange={() => handleToggleRow(prod.id)}
                    aria-label={`Select ${prod.name}`}
                  />
                </td>
                <td>
                  <div className="admin-product-cell">
                    <img
                      src={prod.image || '/images/catalog/item-1.jpg'}
                      alt={prod.name}
                      className="admin-prod-thumb"
                      onError={(e) => { e.target.src = '/images/kuttykoodu-icon.png'; }}
                    />
                    <div className="admin-prod-info">
                      <span className="admin-prod-name">{prod.name}</span>
                      <span className="admin-prod-sku">SKU: {prod.sku}</span>
                    </div>
                  </div>
                </td>
                <td style={{ color: '#475569', fontWeight: 600 }}>{prod.category}</td>
                <td style={{ fontWeight: 700, color: '#1e293b' }}>₹{prod.price.toLocaleString('en-IN')}</td>
                <td>
                  <span className={`admin-stock-badge ${getStockBadgeClass(prod.stock)}`}>
                    {prod.stock}
                  </span>
                </td>
                <td>
                  <span className="admin-status-pill active">
                    {prod.status || 'Active'}
                  </span>
                </td>
                <td>
                  <div className="admin-table-actions" style={{ justifyContent: 'center' }}>
                    <button
                      className="admin-action-icon-btn"
                      title="Edit Product"
                      onClick={() => setEditingProduct(prod)}
                      aria-label="Edit Product"
                    >
                      <Edit2 size={15} />
                    </button>
                    <button
                      className="admin-action-icon-btn delete"
                      title="Delete Product"
                      onClick={() => {
                        if (window.confirm(`Are you sure you want to delete ${prod.name}?`)) {
                          deleteProduct(prod.id);
                        }
                      }}
                      aria-label="Delete Product"
                    >
                      <Trash2 size={15} />
                    </button>
                    <button
                      className="admin-action-icon-btn"
                      title="More Options"
                      onClick={() => setEditingProduct(prod)}
                      aria-label="More Options"
                    >
                      <MoreHorizontal size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

