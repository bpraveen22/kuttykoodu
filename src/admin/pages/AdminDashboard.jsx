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
  const { dateRange, setDateRange, dashboardData, backendConnected } = useAdmin();
  const [showDatePicker, setShowDatePicker] = useState(false);

  const datePresets = ['Today', 'Last 7 Days', 'This Month', 'Last Quarter'];

  const totalOrdersVal = backendConnected && dashboardData ? dashboardData.total_orders.toLocaleString('en-IN') : initialAdminStats.totalOrders.value;
  const totalRevenueVal = backendConnected && dashboardData ? `₹${Number(dashboardData.total_collected_revenue || 0).toLocaleString('en-IN')}` : initialAdminStats.totalRevenue.value;
  const productsSoldVal = backendConnected && dashboardData ? dashboardData.products_sold.toLocaleString('en-IN') : initialAdminStats.productsSold.value;
  const totalCustomersVal = backendConnected && dashboardData ? dashboardData.total_customers.toLocaleString('en-IN') : initialAdminStats.totalCustomers.value;

  const revenueTrend = backendConnected && dashboardData
    ? `Online ₹${Number(dashboardData.online_revenue || 0).toLocaleString('en-IN')} · COD Pending ₹${Number(dashboardData.pending_cod_amount || 0).toLocaleString('en-IN')}`
    : initialAdminStats.totalRevenue.trend;

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div className="admin-greeting-left">
          <Sun className="admin-sun-icon" strokeWidth={2.2} />
          <div className="admin-greeting-titles">
            <h1>Good Morning, Admin</h1>
            <p>
              {backendConnected
                ? 'Live store overview — collected revenue counts verified Paid orders only.'
                : "Here's what's happening with your KuttyKoodu store today."}
            </p>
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
                position: 'absolute', top: '46px', right: 0, background: '#ffffff',
                border: '1px solid #e2e8f0', borderRadius: '12px', boxShadow: 'var(--admin-shadow-md)',
                zIndex: 50, width: '210px', overflow: 'hidden', padding: '6px'
              }}
            >
              {datePresets.map((preset) => (
                <button
                  key={preset}
                  onClick={() => { setDateRange(preset); setShowDatePicker(false); }}
                  style={{
                    display: 'block', width: '100%', textAlign: 'left', padding: '8px 12px',
                    borderRadius: '8px', background: dateRange === preset ? '#ffeef3' : 'transparent',
                    color: dateRange === preset ? '#e85d88' : '#334155',
                    fontWeight: dateRange === preset ? 700 : 500, border: 'none', cursor: 'pointer', fontSize: '13px'
                  }}
                >
                  {preset}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="admin-stats-grid">
        <StatCard title="Total Orders" value={totalOrdersVal} trend={backendConnected ? 'Live database count' : initialAdminStats.totalOrders.trend} color="pink" icon={ShoppingCart} />
        <StatCard title="Collected Revenue" value={totalRevenueVal} trend={revenueTrend} color="cyan" icon={IndianRupee} />
        <StatCard title="Products Sold" value={productsSoldVal} trend={backendConnected ? 'Non-cancelled items' : initialAdminStats.productsSold.trend} color="amber" icon={Package} />
        <StatCard title="Registered Customers" value={totalCustomersVal} trend={backendConnected ? `${dashboardData?.low_stock_count || 0} low stock alerts` : initialAdminStats.totalCustomers.trend} color="purple" icon={Users} />
      </div>

      <div className="admin-analytics-grid">
        <RevenueChart />
        <OrderStatusChart />
        <CategoryBars />
      </div>

      <QuickActions onNavigateTab={onNavigateTab} />

      <div className="admin-lower-grid">
        <RecentProductsTable onNavigateTab={onNavigateTab} />
        <div className="admin-side-widgets">
          <LowStockWidget onNavigateTab={onNavigateTab} />
          <RecentOrdersWidget onNavigateTab={onNavigateTab} />
        </div>
      </div>
    </div>
  );
}
