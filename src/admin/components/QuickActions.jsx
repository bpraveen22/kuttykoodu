import React from 'react';
import { Package, LayoutGrid, ShoppingCart, Tag, Gift } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function QuickActions({ onNavigateTab }) {
  const { setIsAddProductModalOpen } = useAdmin();

  return (
    <div className="admin-quick-actions-row">
      <button
        className="admin-quick-action-btn pink"
        onClick={() => setIsAddProductModalOpen(true)}
      >
        <Package size={18} />
        <span>Add New Product</span>
      </button>

      <button
        className="admin-quick-action-btn blue"
        onClick={() => onNavigateTab('categories')}
      >
        <LayoutGrid size={18} />
        <span>Manage Categories</span>
      </button>

      <button
        className="admin-quick-action-btn orange"
        onClick={() => onNavigateTab('orders')}
      >
        <ShoppingCart size={18} />
        <span>Manage Orders</span>
      </button>

      <button
        className="admin-quick-action-btn purple"
        onClick={() => onNavigateTab('offers')}
      >
        <Tag size={18} />
        <span>Create Offer</span>
      </button>

      <button
        className="admin-quick-action-btn green"
        onClick={() => onNavigateTab('stage-boxes')}
      >
        <Gift size={18} />
        <span>Manage Stage Boxes</span>
      </button>
    </div>
  );
}

