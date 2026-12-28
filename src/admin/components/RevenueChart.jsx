import React from 'react';
import { TrendingUp } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function RevenueChart() {
  const { revenueAnalytics, backendConnected } = useAdmin();
  const daily = backendConnected ? (revenueAnalytics?.daily_revenue || []) : [];

  const maxVal = Math.max(...daily.map(d => d.amount), 1);

  return (
    <div className="admin-chart-card">
      <div className="admin-chart-header">
        <h3 className="admin-chart-title">
          <TrendingUp />
          Collected Revenue Overview
        </h3>
        <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#64748b' }}>
          {backendConnected ? 'Verified Paid Only' : 'Offline Preview'}
        </span>
      </div>

      <div className="admin-revenue-chart-wrap" style={{ minHeight: '185px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        {daily.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: '13px', padding: '24px' }}>
            Collected online &amp; COD payments will plot here automatically.
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px', height: '160px', padding: '12px 6px 4px' }}>
            {daily.slice(-10).map((d) => {
              const pct = Math.max(8, Math.round((d.amount / maxVal) * 100));
              return (
                <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', height: '100%', justifyContent: 'flex-end' }}>
                  <span style={{ fontSize: '10px', fontWeight: 700, color: '#334155' }}>₹{Number(d.amount).toLocaleString('en-IN')}</span>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: '34px',
                      height: `${pct}%`,
                      background: 'linear-gradient(180deg, #e85d88 0%, #f5b3c4 100%)',
                      borderRadius: '8px 8px 4px 4px',
                    }}
                    title={`${d.date}: ₹${d.amount}`}
                  />
                  <span style={{ fontSize: '9.5px', color: '#64748b', fontWeight: 600 }}>{d.date.slice(5)}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
