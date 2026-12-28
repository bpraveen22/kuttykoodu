import React from 'react';
import { BarChart3 } from 'lucide-react';
import { useAdmin } from '../AdminContext';
import { topCategoriesRevenue as fallbackCats } from '../adminData';

const BAR_COLORS = ['#e85d88', '#38bdf8', '#fbbf24', '#a78bfa', '#34d399', '#fb7185'];

export function CategoryBars() {
  const { revenueAnalytics, backendConnected } = useAdmin();

  const liveCats = backendConnected ? (revenueAnalytics?.category_revenue || []) : [];
  const maxAmt = Math.max(...liveCats.map(c => c.amount), 1);

  const bars = backendConnected
    ? liveCats.slice(0, 6).map((c, idx) => ({
        name: c.category,
        percentage: Math.max(8, Math.round((c.amount / maxAmt) * 100)),
        formatted: `₹${Number(c.amount).toLocaleString('en-IN')}`,
        color: BAR_COLORS[idx % BAR_COLORS.length],
      }))
    : fallbackCats;

  return (
    <div className="admin-chart-card">
      <div className="admin-chart-header">
        <h3 className="admin-chart-title">
          <BarChart3 />
          Top Categories by Revenue
        </h3>
      </div>

      <div className="admin-category-bars-list">
        {bars.length === 0 ? (
          <div style={{ color: '#94a3b8', fontSize: '13px', padding: '20px 0' }}>
            Category revenue will appear once paid orders arrive.
          </div>
        ) : (
          bars.map((cat) => (
            <div key={cat.name} className="admin-cat-bar-item">
              <span className="admin-cat-bar-name">{cat.name}</span>
              <div className="admin-cat-bar-track">
                <div
                  className="admin-cat-bar-fill"
                  style={{
                    width: `${cat.percentage}%`,
                    backgroundColor: cat.color,
                  }}
                />
              </div>
              <span className="admin-cat-bar-amount">{cat.formatted}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
