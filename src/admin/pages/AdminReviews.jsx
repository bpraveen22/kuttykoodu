import React from 'react';
import { Star, CheckCircle, XCircle } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function AdminReviews() {
  const { reviews, updateReviewStatus } = useAdmin();

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 4px 0' }}>Customer Reviews & Ratings</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px' }}>
            Moderate verified customer experiences, feedback, and product ratings.
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {reviews.map((rev) => (
          <div
            key={rev.id}
            className="admin-stat-card"
            style={{
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: '12px',
              padding: '20px 24px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
              <div>
                <strong style={{ fontSize: '14.5px', color: '#1e2532' }}>{rev.customer}</strong>
                <span style={{ fontSize: '12.5px', color: '#64748b', marginLeft: '10px' }}>
                  on <i>{rev.product}</i> · {rev.date}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '3px' }}>
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={15}
                    fill={i < rev.rating ? '#f59e0b' : 'none'}
                    color={i < rev.rating ? '#f59e0b' : '#cbd5e1'}
                  />
                ))}
              </div>
            </div>

            <p style={{ margin: 0, fontSize: '13.5px', color: '#475569', lineHeight: 1.5 }}>
              "{rev.comment}"
            </p>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                width: '100%',
                alignItems: 'center',
                borderTop: '1px solid #f1f3f7',
                paddingTop: '10px',
              }}
            >
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: rev.status === 'Approved' ? '#16a34a' : '#ea580c',
                }}
              >
                ● Status: {rev.status}
              </span>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  className="admin-action-icon-btn"
                  style={{ width: 'auto', padding: '0 12px', gap: '6px', fontSize: '12px', color: '#16a34a' }}
                  onClick={() => updateReviewStatus(rev.id, 'Approved')}
                >
                  <CheckCircle size={14} /> Approve
                </button>
                <button
                  className="admin-action-icon-btn delete"
                  style={{ width: 'auto', padding: '0 12px', gap: '6px', fontSize: '12px' }}
                  onClick={() => updateReviewStatus(rev.id, 'Hidden')}
                >
                  <XCircle size={14} /> Hide
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

