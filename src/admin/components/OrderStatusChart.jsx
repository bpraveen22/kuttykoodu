import React from 'react';
import { PieChart } from 'lucide-react';
import { orderStatusBreakdown } from '../adminData';

export function OrderStatusChart() {
  const radius = 52;
  const circumference = 2 * Math.PI * radius; // ~326.72

  // Calculate segment stroke dashes
  let cumulative = 0;
  const segments = orderStatusBreakdown.map((item) => {
    const strokeDasharray = `${(item.percentage / 100) * circumference} ${circumference}`;
    const strokeDashoffset = -((cumulative / 100) * circumference);
    cumulative += item.percentage;
    return {
      ...item,
      strokeDasharray,
      strokeDashoffset,
    };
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
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="transparent"
              stroke="#f1f3f7"
              strokeWidth="16"
            />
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
            <div className="admin-donut-center-value">1,248</div>
            <div className="admin-donut-center-label">Total Orders</div>
          </div>
        </div>

        <div className="admin-donut-legend">
          {orderStatusBreakdown.map((item) => (
            <div key={item.status} className="admin-donut-legend-item">
              <div className="admin-donut-legend-left">
                <span className="admin-legend-dot" style={{ backgroundColor: item.color }} />
                <span>{item.status}</span>
              </div>
              <span className="admin-donut-legend-pct">{item.percentage}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

