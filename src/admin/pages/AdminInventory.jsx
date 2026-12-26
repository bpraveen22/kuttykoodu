import React, { useState } from 'react';
import { PackageCheck, AlertTriangle, Plus, Minus, RefreshCw } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function AdminInventory() {
  const { products, updateStock } = useAdmin();
  const [filterLow, setFilterLow] = useState(false);

  const displayed = filterLow ? products.filter(p => p.stock < 15) : products;

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 4px 0' }}>Warehouse Inventory</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px' }}>
            Stock reconciliation, reorder thresholds, and warehouse unit tracking.
          </p>
        </div>
        <button
          className="admin-btn-secondary"
          onClick={() => setFilterLow(!filterLow)}
          style={{
            borderColor: filterLow ? '#f43f5e' : '#cbd5e1',
            color: filterLow ? '#e11d48' : '#475569',
            background: filterLow ? '#fff1f2' : '#ffffff',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <AlertTriangle size={15} />
          {filterLow ? 'Showing Low Stock Only' : 'Filter Low Stock (<15)'}
        </button>
      </div>

      <div className="admin-table-card">
        <div className="admin-table-responsive">
          <table className="admin-products-table">
            <thead>
              <tr>
                <th>Item / SKU</th>
                <th>Category</th>
                <th>Current Units</th>
                <th>Stock Status</th>
                <th>Quick Restock (+/-)</th>
              </tr>
            </thead>
            <tbody>
              {displayed.map((p) => {
                const isCritical = p.stock < 10;
                const isLow = p.stock >= 10 && p.stock < 20;

                return (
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
                    <td>
                      <span style={{ fontSize: '15px', fontWeight: 800, color: isCritical ? '#e11d48' : '#1e293b' }}>
                        {p.stock} units
                      </span>
                    </td>
                    <td>
                      {isCritical ? (
                        <span className="admin-stock-badge low">Critical Stock</span>
                      ) : isLow ? (
                        <span className="admin-stock-badge medium">Low Stock</span>
                      ) : (
                        <span className="admin-stock-badge good">Healthy Stock</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          className="admin-action-icon-btn"
                          onClick={() => updateStock(p.id, Math.max(0, p.stock - 1))}
                          title="Decrease 1"
                        >
                          <Minus size={14} />
                        </button>
                        <button
                          className="admin-action-icon-btn"
                          onClick={() => updateStock(p.id, p.stock + 1)}
                          title="Increase 1"
                        >
                          <Plus size={14} />
                        </button>
                        <button
                          className="admin-action-icon-btn"
                          style={{ width: 'auto', padding: '0 8px', fontSize: '11px', fontWeight: 700 }}
                          onClick={() => updateStock(p.id, p.stock + 10)}
                        >
                          +10 Batch
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

