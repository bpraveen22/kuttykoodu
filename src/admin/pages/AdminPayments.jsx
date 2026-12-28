import React, { useState } from 'react';
import {
  CreditCard,
  Banknote,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function AdminPayments() {
  const { paymentsData, refreshAdminData, createRefund, processRefund } = useAdmin();
  const [subTab, setSubTab] = useState('transactions');
  const [refundOrderId, setRefundOrderId] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [markProcessed, setMarkProcessed] = useState(false);

  const summary = paymentsData?.summary || {};
  const transactions = paymentsData?.transactions || [];
  const events = paymentsData?.events || [];
  const refunds = paymentsData?.refunds || [];

  const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

  const handleRefundSubmit = async (e) => {
    e.preventDefault();
    if (!refundOrderId.trim() || !refundReason.trim()) return;
    const res = await createRefund({
      order_id: refundOrderId.trim(),
      amount: refundAmount ? Number(refundAmount) : undefined,
      reason: refundReason.trim(),
      mark_processed: markProcessed,
    });
    if (res.success) {
      setRefundOrderId('');
      setRefundAmount('');
      setRefundReason('');
      setMarkProcessed(false);
    }
  };

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 4px 0' }}>Payments, Razorpay &amp; Refunds</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px' }}>
            Monitor verified online transactions, COD collections, webhook events, and refunds.
          </p>
        </div>
        <button className="admin-btn-secondary" onClick={refreshAdminData} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="admin-stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))' }}>
        <div className="admin-stat-card">
          <div className="admin-stat-icon-wrap cyan"><CreditCard size={22} /></div>
          <div className="admin-stat-body">
            <span className="admin-stat-label">Online Orders / Revenue</span>
            <span className="admin-stat-value">{fmt(summary.online_collected_revenue)}</span>
            <span className="admin-stat-trend">{summary.total_online_orders || 0} online orders</span>
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-icon-wrap amber"><Banknote size={22} /></div>
          <div className="admin-stat-body">
            <span className="admin-stat-label">COD Collected</span>
            <span className="admin-stat-value">{fmt(summary.cod_collected_revenue)}</span>
            <span className="admin-stat-trend">{summary.total_cod_orders || 0} COD orders · Pending {fmt(summary.pending_cod_amount)}</span>
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-icon-wrap pink"><CheckCircle2 size={22} /></div>
          <div className="admin-stat-body">
            <span className="admin-stat-label">Transactions</span>
            <span className="admin-stat-value">{summary.successful_count || 0} Paid</span>
            <span className="admin-stat-trend">{summary.pending_count || 0} Pending · {summary.failed_count || 0} Failed</span>
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-icon-wrap purple"><RotateCcw size={22} /></div>
          <div className="admin-stat-body">
            <span className="admin-stat-label">Processed Refunds</span>
            <span className="admin-stat-value">{fmt(summary.total_refunds)}</span>
            <span className="admin-stat-trend">{refunds.length} refund records</span>
          </div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
        {[
          ['transactions', `Transactions (${transactions.length})`],
          ['refunds', `Refunds (${refunds.length})`],
          ['events', `Webhook & Audit Log (${events.length})`],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setSubTab(id)}
            style={{
              padding: '8px 16px',
              borderRadius: '20px',
              border: '1px solid',
              fontWeight: 700,
              fontSize: '13px',
              cursor: 'pointer',
              borderColor: subTab === id ? '#e85d88' : '#e2e8f0',
              background: subTab === id ? '#ffeef3' : '#fff',
              color: subTab === id ? '#e85d88' : '#475569',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === 'transactions' && (
        <div className="admin-table-card">
          <div className="admin-table-responsive">
            <table className="admin-products-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Razorpay Payment ID</th>
                  <th>Status</th>
                  <th>Verified</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr><td colSpan={8} style={{ textAlign: 'center', color: '#94a3b8', padding: '24px' }}>No payment transactions yet.</td></tr>
                ) : (
                  transactions.map(t => (
                    <tr key={t.id}>
                      <td style={{ fontWeight: 800 }}>{t.order_id}</td>
                      <td>{t.customer_name || '—'}</td>
                      <td>{t.method}</td>
                      <td style={{ fontWeight: 800 }}>{fmt(t.amount)}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                        {t.razorpay_payment_id || t.razorpay_order_id || (t.method === 'COD' ? 'COD' : '—')}
                      </td>
                      <td><span className={`admin-order-pill ${t.status}`}>{t.status}</span></td>
                      <td>
                        {t.verified ? (
                          <span style={{ color: '#16a34a', fontWeight: 700, fontSize: '12px' }}>✓ Verified</span>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: '12px' }}>Pending</span>
                        )}
                      </td>
                      <td style={{ fontSize: '12px', color: '#64748b' }}>
                        {t.created_at ? new Date(t.created_at).toLocaleString('en-IN') : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'refunds' && (
        <div>
          <form
            onSubmit={handleRefundSubmit}
            className="admin-stat-card"
            style={{ marginBottom: '18px', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-end' }}
          >
            <div className="admin-form-group" style={{ flex: '1 1 180px' }}>
              <label>Order ID</label>
              <input className="admin-form-input" required placeholder="KK-20261228-..." value={refundOrderId} onChange={e => setRefundOrderId(e.target.value)} />
            </div>
            <div className="admin-form-group" style={{ flex: '0 1 140px' }}>
              <label>Amount (optional)</label>
              <input className="admin-form-input" type="number" min="1" placeholder="Full amount" value={refundAmount} onChange={e => setRefundAmount(e.target.value)} />
            </div>
            <div className="admin-form-group" style={{ flex: '2 1 220px' }}>
              <label>Reason</label>
              <input className="admin-form-input" required placeholder="Customer cancellation / damaged item" value={refundReason} onChange={e => setRefundReason(e.target.value)} />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 600 }}>
              <input type="checkbox" checked={markProcessed} onChange={e => setMarkProcessed(e.target.checked)} />
              Mark Processed Now
            </label>
            <button type="submit" className="admin-btn-primary">Create Refund</button>
          </form>

          <div className="admin-table-card">
            <div className="admin-table-responsive">
              <table className="admin-products-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Order ID</th>
                    <th>Amount</th>
                    <th>Razorpay Refund ID</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {refunds.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', color: '#94a3b8', padding: '24px' }}>No refunds recorded.</td></tr>
                  ) : (
                    refunds.map(r => (
                      <tr key={r.id}>
                        <td>#{r.id}</td>
                        <td style={{ fontWeight: 800 }}>{r.order_id}</td>
                        <td style={{ fontWeight: 800 }}>{fmt(r.amount)}</td>
                        <td style={{ fontFamily: 'monospace', fontSize: '12px' }}>{r.razorpay_refund_id || 'Manual / Pending'}</td>
                        <td>{r.reason}</td>
                        <td><span className={`admin-order-pill ${r.status}`}>{r.status}</span></td>
                        <td>
                          {r.status === 'Pending' ? (
                            <button className="admin-btn-primary" style={{ padding: '5px 10px', fontSize: '12px' }} onClick={() => processRefund(r.id)}>
                              Mark Processed
                            </button>
                          ) : (
                            <span style={{ color: '#16a34a', fontSize: '12px', fontWeight: 700 }}>Done</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'events' && (
        <div className="admin-table-card">
          <div className="admin-table-responsive">
            <table className="admin-products-table">
              <thead>
                <tr>
                  <th>Event Type</th>
                  <th>Source</th>
                  <th>Order ID</th>
                  <th>Payment ID</th>
                  <th>Signature</th>
                  <th>Note</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {events.length === 0 ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', color: '#94a3b8', padding: '24px' }}>No webhook or payment events logged yet.</td></tr>
                ) : (
                  events.map(ev => (
                    <tr key={ev.id}>
                      <td style={{ fontWeight: 700 }}>{ev.event_type}</td>
                      <td>{ev.source}</td>
                      <td style={{ fontWeight: 700 }}>{ev.order_id || '—'}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: '12px' }}>{ev.razorpay_payment_id || '—'}</td>
                      <td>
                        {ev.signature_valid ? (
                          <span style={{ color: '#16a34a', fontWeight: 700, fontSize: '12px' }}><ShieldCheck size={13} style={{ verticalAlign: '-2px' }} /> Valid</span>
                        ) : (
                          <span style={{ color: '#dc2626', fontWeight: 700, fontSize: '12px' }}><XCircle size={13} style={{ verticalAlign: '-2px' }} /> Invalid</span>
                        )}
                      </td>
                      <td style={{ fontSize: '12px', color: '#475569' }}>{ev.processing_note}</td>
                      <td style={{ fontSize: '12px', color: '#64748b' }}>
                        {ev.created_at ? new Date(ev.created_at).toLocaleString('en-IN') : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
