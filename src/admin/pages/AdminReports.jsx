import React from 'react';
import { TrendingUp, Download, IndianRupee, ShoppingBag, CreditCard, Award } from 'lucide-react';
import { RevenueChart } from '../components/RevenueChart';
import { CategoryBars } from '../components/CategoryBars';

export function AdminReports() {
  const metrics = [
    { label: 'Net Monthly Revenue', value: '₹4,58,320', change: '+18%', icon: IndianRupee, color: 'pink' },
    { label: 'Average Order Value (AOV)', value: '₹1,850', change: '+6%', icon: ShoppingBag, color: 'cyan' },
    { label: 'Store Conversion Rate', value: '3.42%', change: '+0.8%', icon: TrendingUp, color: 'amber' },
    { label: 'Total Completed Deliveries', value: '849', change: '+12%', icon: Award, color: 'purple' },
  ];

  const handleExport = () => {
    alert('Exporting KuttyKoodu Financial & Revenue Report (CSV) for November 2024...');
  };

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 4px 0' }}>Revenue & Analytics</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px' }}>
            In-depth financial performance metrics and parenting stage purchasing trends.
          </p>
        </div>
        <button
          className="admin-btn-secondary"
          onClick={handleExport}
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <Download size={15} /> Export Report (CSV)
        </button>
      </div>

      <div className="admin-stats-grid">
        {metrics.map((m, idx) => {
          const Icon = m.icon;
          return (
            <div key={idx} className="admin-stat-card">
              <div className={`admin-stat-icon-wrap ${m.color}`}>
                <Icon size={24} />
              </div>
              <div className="admin-stat-body">
                <span className="admin-stat-label">{m.label}</span>
                <span className="admin-stat-value">{m.value}</span>
                <span className="admin-stat-trend">↑ {m.change} vs benchmark</span>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.7fr 1.3fr', gap: '20px' }}>
        <RevenueChart />
        <CategoryBars />
      </div>
    </div>
  );
}

