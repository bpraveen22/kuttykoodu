import React from 'react';
import { TrendingUp, Download, IndianRupee, CreditCard, Banknote, Clock, RotateCcw } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function AdminReports() {
  const { revenueAnalytics } = useAdmin();
  const rev = revenueAnalytics || {
    total_collected_revenue: 0,
    online_revenue: 0,
    cod_collected_revenue: 0,
    pending_cod_amount: 0,
    refunded_amount: 0,
    daily_revenue: [],
    monthly_revenue: [],
    product_revenue: [],
    category_revenue: [],
    order_revenue: [],
  };

  const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

  const exportCsv = () => {
    const header = 'Order ID,Date,Customer,Payment Method,Payment Status,Amount INR\n';
    const rows = (rev.order_revenue || [])
      .map(r => `${r.order_id},${r.date},"${r.customer}",${r.payment_method},${r.payment_status},${r.amount}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kuttykoodu-revenue-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 4px 0' }}>Revenue &amp; Analytics</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px' }}>
            Authoritative revenue strictly counts <strong>Paid / Collected</strong> payments only. Pending COD is tracked separately.
          </p>
        </div>
        <button className="admin-btn-secondary" onClick={exportCsv} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Download size={15} /> Export Collected Revenue (CSV)
        </button>
      </div>

      <div className="admin-stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))' }}>
        <div className="admin-stat-card">
          <div className="admin-stat-icon-wrap pink"><IndianRupee size={22} /></div>
          <div className="admin-stat-body">
            <span className="admin-stat-label">Total Collected Revenue</span>
            <span className="admin-stat-value">{fmt(rev.total_collected_revenue)}</span>
            <span className="admin-stat-trend">Verified Paid Only</span>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon-wrap cyan"><CreditCard size={22} /></div>
          <div className="admin-stat-body">
            <span className="admin-stat-label">Online (Razorpay) Revenue</span>
            <span className="admin-stat-value">{fmt(rev.online_revenue)}</span>
            <span className="admin-stat-trend">Captured Payments</span>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon-wrap amber"><Banknote size={22} /></div>
          <div className="admin-stat-body">
            <span className="admin-stat-label">COD Collected Revenue</span>
            <span className="admin-stat-value">{fmt(rev.cod_collected_revenue)}</span>
            <span className="admin-stat-trend">Cash Received</span>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon-wrap purple"><Clock size={22} /></div>
          <div className="admin-stat-body">
            <span className="admin-stat-label">Pending COD (Excluded)</span>
            <span className="admin-stat-value">{fmt(rev.pending_cod_amount)}</span>
            <span className="admin-stat-trend">Awaiting Collection</span>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon-wrap pink"><RotateCcw size={22} /></div>
          <div className="admin-stat-body">
            <span className="admin-stat-label">Processed Refunds</span>
            <span className="admin-stat-value">{fmt(rev.refunded_amount)}</span>
            <span className="admin-stat-trend">Refunded Orders</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginBottom: '20px' }}>
        <div className="admin-table-card">
          <div className="admin-table-header"><h3 className="admin-table-title"><TrendingUp size={18} /> Daily Collected Revenue</h3></div>
          <table className="admin-products-table">
            <thead><tr><th>Date</th><th>Collected</th></tr></thead>
            <tbody>
              {rev.daily_revenue.length === 0 ? <tr><td colSpan={2} style={{ color: '#94a3b8' }}>No collected payments yet.</td></tr> :
                rev.daily_revenue.map(d => <tr key={d.date}><td>{d.date}</td><td style={{ fontWeight: 800 }}>{fmt(d.amount)}</td></tr>)}
            </tbody>
          </table>
        </div>

        <div className="admin-table-card">
          <div className="admin-table-header"><h3 className="admin-table-title"><TrendingUp size={18} /> Monthly Revenue</h3></div>
          <table className="admin-products-table">
            <thead><tr><th>Month</th><th>Collected</th></tr></thead>
            <tbody>
              {rev.monthly_revenue.length === 0 ? <tr><td colSpan={2} style={{ color: '#94a3b8' }}>No monthly data yet.</td></tr> :
                rev.monthly_revenue.map(m => <tr key={m.month}><td>{m.month}</td><td style={{ fontWeight: 800 }}>{fmt(m.amount)}</td></tr>)}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        <div className="admin-table-card">
          <div className="admin-table-header"><h3 className="admin-table-title">Product-Wise Revenue</h3></div>
          <table className="admin-products-table">
            <thead><tr><th>Product</th><th>Units</th><th>Revenue</th></tr></thead>
            <tbody>
              {rev.product_revenue.length === 0 ? <tr><td colSpan={3} style={{ color: '#94a3b8' }}>No paid product sales yet.</td></tr> :
                rev.product_revenue.map(p => (
                  <tr key={p.product_id}>
                    <td style={{ fontWeight: 700 }}>{p.name}</td>
                    <td>{p.units}</td>
                    <td style={{ fontWeight: 800 }}>{fmt(p.revenue)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="admin-table-card">
          <div className="admin-table-header"><h3 className="admin-table-title">Order-Wise Collected Revenue</h3></div>
          <table className="admin-products-table">
            <thead><tr><th>Order</th><th>Method</th><th>Amount</th></tr></thead>
            <tbody>
              {rev.order_revenue.length === 0 ? <tr><td colSpan={3} style={{ color: '#94a3b8' }}>No paid orders yet.</td></tr> :
                rev.order_revenue.slice(0, 15).map(o => (
                  <tr key={o.order_id}>
                    <td style={{ fontWeight: 700 }}>{o.order_id}</td>
                    <td>{o.payment_method}</td>
                    <td style={{ fontWeight: 800 }}>{fmt(o.amount)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
