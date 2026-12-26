import React from 'react';
import { Gift, Plus, PackageCheck } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function AdminStageBoxes() {
  const { stageBoxes } = useAdmin();

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 4px 0' }}>Stage Curated Boxes</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px' }}>
            Milestone subscription boxes designed for every stage of pregnancy and early childhood.
          </p>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
          gap: '20px',
        }}
      >
        {stageBoxes.map((box) => (
          <div
            key={box.id}
            className="admin-stat-card"
            style={{
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: '14px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
              <span
                style={{
                  background: '#e0f2fe',
                  color: '#0369a1',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                }}
              >
                {box.stage}
              </span>
              <span className="admin-status-pill active">{box.status}</span>
            </div>

            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 800, margin: '0 0 4px 0', color: '#1e2532' }}>
                {box.title}
              </h3>
              <p style={{ margin: 0, fontSize: '12.5px', color: '#64748b' }}>
                Contains {box.itemsCount} curated developmental products
              </p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'baseline' }}>
              <span style={{ fontSize: '20px', fontWeight: 800, color: '#e85d88' }}>
                ₹{box.price.toLocaleString('en-IN')}
              </span>
              <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#475569' }}>
                {box.subscribers} Active Subscribers
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

