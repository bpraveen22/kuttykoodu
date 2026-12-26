import React, { useState } from 'react';
import {
  Sun,
  Calendar,
  ChevronDown,
  ShoppingCart,
  IndianRupee,
  Package,
  Users
} from 'lucide-react';
import { useAdmin } from '../AdminContext';
import { initialAdminStats } from '../adminData';
import { StatCard } from '../components/StatCard';
import { RevenueChart } from '../components/RevenueChart';
import { OrderStatusChart } from '../components/OrderStatusChart';
import { CategoryBars } from '../components/CategoryBars';
import { QuickActions } from '../components/QuickActions';
import { RecentProductsTable } from '../components/RecentProductsTable';
import { LowStockWidget } from '../components/LowStockWidget';
import { RecentOrdersWidget } from '../components/RecentOrdersWidget';

export function AdminDashboard({ onNavigateTab }) {
  const { dateRange, setDateRange } = useAdmin();
  const [showDatePicker, setShowDatePicker] = useState(false);

  const datePresets = [
    'Today',
    'Yesterday',
    'Last 7 Days',
    '1 Nov 2024 - 30 Nov 2024',
    'This Month',
    'Last Quarter'
  ];

  return (
    <div className="admin-content">
      {/* Top Greeting & Date Filter */}
      <div className="admin-greeting-row">
        <div className="admin-greeting-left">
          <Sun className="admin-sun-icon" strokeWidth={2.2} />
          <div className="admin-greeting-titles">
            <h1>Good Morning, Admin</h1>
            <p>Here's what's happening with your KuttyKoodu store today.</p>
          </div>
        </div>

        <div style={{ position: 'relative' }}>
          <button
            className="admin-date-picker-btn"
            onClick={() => setShowDatePicker(!showDatePicker)}
            aria-label="Select date range"
          >
            <Calendar size={16} color="#475569" />
            <span>{dateRange}</span>
            <ChevronDown size={14} color="#64748b" />
          </button>

          {showDatePicker && (
            <div
              style={{
                position: 'absolute',
                top: '46px',
                right: 0,
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                boxShadow: 'var(--admin-shadow-md)',
                zIndex: 50,
                width: '210px',
                overflow: 'hidden',
                padding: '6px'
              }}
            >
              {datePresets.map((preset) => (
                <button
                  key={preset}
                  onClick={() => {
                    setDateRange(preset);
                    setShowDatePicker(false);
                  }}
                  style={{
                    display: 'block',
                    width: '100%',
                    textAlign: 'left',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    background: dateRange === preset ? '#ffeef3' : 'transparent',
                    color: dateRange === preset ? '#e85d88' : '#334155',
                    fontWeight: dateRange === preset ? 700 : 500,
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '13px'
                  }}
                >
                  {preset}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* KPI Stats Row (4 Cards) */}
      <div className="admin-stats-grid">
        <StatCard
          title="Total Orders"
          value={initialAdminStats.totalOrders.value}
          trend={initialAdminStats.totalOrders.trend}
          color="pink"
          icon={ShoppingCart}
        />
        <StatCard
          title="Total Revenue"
          value={initialAdminStats.totalRevenue.value}
          trend={initialAdminStats.totalRevenue.trend}
          color="cyan"
          icon={IndianRupee}
        />
        <StatCard
          title="Products Sold"
          value={initialAdminStats.productsSold.value}
          trend={initialAdminStats.productsSold.trend}
          color="amber"
          icon={Package}
        />
        <StatCard
          title="Total Customers"
          value={initialAdminStats.totalCustomers.value}
          trend={initialAdminStats.totalCustomers.trend}
          color="purple"
          icon={Users}
        />
      </div>

      {/* Middle Analytics Row (3 Charts) */}
      <div className="admin-analytics-grid">
        <RevenueChart />
        <OrderStatusChart />
        <CategoryBars />
      </div>

      {/* Quick Action Buttons Row (5 Buttons) */}
      <QuickActions onNavigateTab={onNavigateTab} />

      {/* Lower Main Content Split */}
      <div className="admin-lower-grid">
        {/* Left: Recent Products Table */}
        <RecentProductsTable onNavigateTab={onNavigateTab} />

        {/* Right: Low Stock & Recent Orders */}
        <div className="admin-side-widgets">
          <LowStockWidget onNavigateTab={onNavigateTab} />
          <RecentOrdersWidget onNavigateTab={onNavigateTab} />
        </div>
      </div>
    </div>
  );
}

