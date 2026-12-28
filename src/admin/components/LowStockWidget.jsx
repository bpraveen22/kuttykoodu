import React from 'react';
import { AlertTriangle, ChevronRight, ArrowRight } from 'lucide-react';
import { useAdmin } from '../AdminContext';
import { initialLowStockProducts } from '../adminData';

export function LowStockWidget({ onNavigateTab }) {
  const { dashboardData, backendConnected } = useAdmin();

  const items = backendConnected && dashboardData?.low_stock_alerts
    ? dashboardData.low_stock_alerts.slice(0, 5).map((a, idx) => ({
        id: `${a.product_id}-${a.size || idx}`,
        name: `${a.name}${a.size ? ` (${a.size})` : ''}`,
        stock: a.available_qty,
        image: a.image || '/images/catalog/item-1.jpg',
      }))
    : initialLowStockProducts;

  return (
    <div className="admin-widget-card">
      <div className="admin-widget-header">
        <h4 className="admin-widget-title warning">
          <AlertTriangle size={18} />
          Low Stock Products
        </h4>
        <button
          className="admin-view-all-link"
          onClick={() => onNavigateTab('inventory')}
        >
          View All <ArrowRight size={13} />
        </button>
      </div>

      <div className="admin-low-stock-list">
        {items.length === 0 ? (
          <div style={{ padding: '14px', color: '#64748b', fontSize: '13px' }}>
            All product variants are comfortably stocked.
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="admin-low-stock-item"
              onClick={() => onNavigateTab('inventory')}
            >
              <div className="admin-low-stock-left">
                <img
                  src={item.image}
                  alt={item.name}
                  className="admin-low-stock-img"
                  onError={(e) => { e.target.src = '/images/kuttykoodu-icon.png'; }}
                />
                <div className="admin-low-stock-info">
                  <span className="admin-low-stock-name">{item.name}</span>
                  <span className="admin-low-stock-count">Available: {item.stock}</span>
                </div>
              </div>
              <ChevronRight className="admin-chevron-icon" />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
