import React from 'react';
import { Calendar, ArrowRight } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function RecentOrdersWidget({ onNavigateTab }) {
  const { orders } = useAdmin();
  const displayOrders = orders.slice(0, 4);

  return (
    <div className="admin-widget-card">
      <div className="admin-widget-header">
        <h4 className="admin-widget-title orders">
          <Calendar size={18} />
          Recent Orders
        </h4>
        <button
          className="admin-view-all-link"
          onClick={() => onNavigateTab('orders')}
        >
          View All <ArrowRight size={13} />
        </button>
      </div>

      <div className="admin-orders-list">
        {displayOrders.map((ord) => (
          <div key={ord.id} className="admin-order-row">
            <span className="admin-order-id">#{ord.id}</span>
            <span className="admin-order-cust">{ord.customer}</span>
            <span className="admin-order-amount">₹{ord.amount.toLocaleString('en-IN')}</span>
            <span className={`admin-order-pill ${ord.status}`}>
              {ord.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

