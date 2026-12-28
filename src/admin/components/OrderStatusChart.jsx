import React from 'react';
import { PieChart } from 'lucide-react';
import { useAdmin } from '../AdminContext';
import { orderStatusBreakdown as fallbackBreakdown } from '../adminData';

const STATUS_COLORS = {
  'Confirmed': '#10b981',
  'Delivered': '#0ea5e9',
  'Processing': '#f59e0b',
  'Packed': '#8b5cf6',
  'Shipped': '#6366f1',
  'Out for Delivery': '#14b8a6',
  'Pending Payment': '#f97316',
  'Cancelled': '#f43f5e',
  'Return Requested': '#ec4899',
  'Returned': '#64748b',
  'Refund Pending': '#eab308',
  'Refunded': '#94a3b8',
};

export function OrderStatusChart() {
  const { dashboardData, backendConnected } = useAdmin();
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  const liveRows = backendConnected ? (dashboardData?.status_breakdown || []) : [];
  const totalOrders = backendConnected ? (dashboardData?.total_orders || 0) : 1248;

  const breakdown = backendConnected
    ? liveRows.map((r) => ({
        status: r.status,
        count: r.count,
        percentage: totalOrders > 0 ? Math.round((r.count / totalOrders) * 100) : 0,
        color: STATUS_COLORS[r.status] || '#e85d88',
      }))
    : fallbackBreakdown;

  let cumulative = 0;
  const segments = breakdown.map((item) => {
    const strokeDasharray = `${(item.percentage / 100) * circumference} ${circumference}`;
    const strokeDashoffset = -((cumulative / 100) * circumference);
    cumulative += item.percentage;
    return { ...item, strokeDasharray, strokeDashoffset };
  });

  return (
    <div className="admin-chart-card">
      <div className="admin-chart-header">
        <h3 className="admin-chart-title">
          <PieChart />
          Orders by Status
        </h3>
      </div>

      <div className="admin-donut-wrap">
        <div className="admin-donut-container">
          <svg viewBox="0 0 140 140" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
            <circle cx="70" cy="70" r={radius} fill="transparent" stroke="#f1f3f7" strokeWidth="16" />
            {segments.map((seg, i) => (
              <circle
                key={i}
                cx="70"
                cy="70"
                r={radius}
                fill="transparent"
                stroke={seg.color}
                strokeWidth="16"
                strokeDasharray={seg.strokeDasharray}
                strokeDashoffset={seg.strokeDashoffset}
                strokeLinecap="butt"
                style={{ transition: 'stroke-dasharray 0.5s ease' }}
              />
            ))}
          </svg>

          <div className="admin-donut-center">
            <div className="admin-donut-center-value">{totalOrders.toLocaleString('en-IN')}</div>
            <div className="admin-donut-center-label">Total Orders</div>
          </div>
        </div>

        <div className="admin-donut-legend">
          {breakdown.length === 0 ? (
            <div style={{ fontSize: '12.5px', color: '#94a3b8' }}>No orders placed yet.</div>
          ) : (
            breakdown.map((item) => (
              <div key={item.status} className="admin-donut-legend-item">
                <div className="admin-donut-legend-left">
                  <span className="admin-legend-dot" style={{ backgroundColor: item.color }} />
                  <span>{item.status}</span>
                </div>
                <span className="admin-donut-legend-pct">{item.percentage}%</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
