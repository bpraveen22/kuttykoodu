import React, { useState } from 'react';
import { AlertTriangle, Plus, Minus, Search, RefreshCw } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function AdminInventory() {
  const { products, inventoryRows, backendConnected, updateStock, refreshAdminData } = useAdmin();
  const [alertFilter, setAlertFilter] = useState('all'); // all, low, out
  const [search, setSearch] = useState('');

  // Prefer live size-wise inventory rows from FastAPI; fall back to product summary if disconnected
  const rows = backendConnected && inventoryRows.length > 0
    ? inventoryRows
    : products.map(p => ({
        id: p.id,
        product_id: p.id,
        product_name: p.name,
        sku: p.sku,
        category_id: p.category,
        image_key: p.image || '/images/catalog/item-1.jpg',
        size: '',
        stock_qty: p.stock ?? 0,
        reserved_qty: 0,
        available_qty: p.stock ?? 0,
        low_stock_threshold: 8,
        alert: (p.stock ?? 0) <= 0 ? 'out' : (p.stock ?? 0) <= 8 ? 'low' : 'healthy',
      }));

  const displayed = rows.filter((r) => {
    const matchesAlert =
      alertFilter === 'all' ||
      (alertFilter === 'low' && (r.alert === 'low' || r.alert === 'out')) ||
      (alertFilter === 'out' && r.alert === 'out');
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(r.product_name || '').toLowerCase().includes(q) ||
      String(r.sku || '').toLowerCase().includes(q) ||
      String(r.size || '').toLowerCase().includes(q);
    return matchesAlert && matchesSearch;
  });

  const lowCount = rows.filter(r => r.alert === 'low').length;
  const outCount = rows.filter(r => r.alert === 'out').length;

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 4px 0' }}>Warehouse &amp; Size-Wise Inventory</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px' }}>
            Track physical stock, reserved online-checkout holds, available units, and low/out-of-stock alerts by size.
          </p>
        </div>
        <button className="admin-btn-secondary" onClick={refreshAdminData} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div style={{ display: 'flex', gap: '10px', marginBottom: '18px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '320px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#94a3b8' }} />
          <input
            type="text"
            placeholder="Search item, SKU, or size..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="admin-form-input"
            style={{ paddingLeft: '38px', borderRadius: '24px' }}
          />
        </div>

        <button
          className="admin-btn-secondary"
          onClick={() => setAlertFilter('all')}
          style={{
            borderColor: alertFilter === 'all' ? '#e85d88' : '#cbd5e1',
            background: alertFilter === 'all' ? '#ffeef3' : '#fff',
            color: alertFilter === 'all' ? '#e85d88' : '#475569',
          }}
        >
          All Variants ({rows.length})
        </button>

        <button
          className="admin-btn-secondary"
          onClick={() => setAlertFilter('low')}
          style={{
            borderColor: alertFilter === 'low' ? '#f59e0b' : '#cbd5e1',
            background: alertFilter === 'low' ? '#fffbeb' : '#fff',
            color: alertFilter === 'low' ? '#b45309' : '#475569',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <AlertTriangle size={14} /> Low/Out Alerts ({lowCount + outCount})
        </button>

        <button
          className="admin-btn-secondary"
          onClick={() => setAlertFilter('out')}
          style={{
            borderColor: alertFilter === 'out' ? '#e11d48' : '#cbd5e1',
            background: alertFilter === 'out' ? '#fff1f2' : '#fff',
            color: alertFilter === 'out' ? '#e11d48' : '#475569',
          }}
        >
          Out of Stock ({outCount})
        </button>
      </div>

      <div className="admin-table-card">
        <div className="admin-table-responsive">
          <table className="admin-products-table">
            <thead>
              <tr>
                <th>Item / SKU</th>
                <th>Size</th>
                <th>Physical</th>
                <th>Reserved</th>
                <th>Available</th>
                <th>Status</th>
                <th>Adjust Stock</th>
              </tr>
            </thead>
            <tbody>
              {displayed.map((r) => (
                <tr key={`${r.product_id}-${r.size || 'default'}`}>
                  <td>
                    <div className="admin-product-cell">
                      <img
                        src={r.image_key || '/images/catalog/item-1.jpg'}
                        alt={r.product_name}
                        className="admin-prod-thumb"
                        onError={(e) => { e.target.src = '/images/kuttykoodu-icon.png'; }}
                      />
                      <div className="admin-prod-info">
                        <span className="admin-prod-name">{r.product_name}</span>
                        <span className="admin-prod-sku">SKU: {r.sku} · {r.category_id}</span>
                      </div>
                    </div>
                  </td>
                  <td style={{ fontWeight: 700, color: '#334155' }}>{r.size || 'Standard'}</td>
                  <td style={{ fontWeight: 700 }}>{r.stock_qty}</td>
                  <td style={{ color: r.reserved_qty > 0 ? '#b45309' : '#94a3b8', fontWeight: 600 }}>{r.reserved_qty}</td>
                  <td>
                    <span
                      style={{
                        fontSize: '15px',
                        fontWeight: 800,
                        color: r.alert === 'out' ? '#e11d48' : r.alert === 'low' ? '#b45309' : '#1e293b',
                      }}
                    >
                      {r.available_qty}
                    </span>
                  </td>
                  <td>
                    {r.alert === 'out' ? (
                      <span className="admin-stock-badge low">Out of Stock</span>
                    ) : r.alert === 'low' ? (
                      <span className="admin-stock-badge medium">Low Stock (&le;{r.low_stock_threshold})</span>
                    ) : (
                      <span className="admin-stock-badge good">Healthy</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        className="admin-action-icon-btn"
                        onClick={() => updateStock(r.product_id, Math.max(0, r.stock_qty - 1), r.size)}
                        title="Decrease 1"
                        aria-label={`Decrease stock for ${r.product_name} ${r.size}`}
                      >
                        <Minus size={14} />
                      </button>
                      <button
                        className="admin-action-icon-btn"
                        onClick={() => updateStock(r.product_id, r.stock_qty + 1, r.size)}
                        title="Increase 1"
                        aria-label={`Increase stock for ${r.product_name} ${r.size}`}
                      >
                        <Plus size={14} />
                      </button>
                      <button
                        className="admin-action-icon-btn"
                        style={{ width: 'auto', padding: '0 8px', fontSize: '11px', fontWeight: 700 }}
                        onClick={() => updateStock(r.product_id, r.stock_qty + 10, r.size)}
                      >
                        +10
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
