import React, { useState } from 'react';
import { Image, Layers, Plus, Check } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function AdminContent() {
  const { showToast } = useAdmin();
  const [announcementText, setAnnouncementText] = useState(
    'Special maternity wear, baby dresses & toys. Free shipping on orders over ₹999.'
  );

  const banners = [
    { id: 1, title: 'Hero Carousel: Bump to Little Steps', position: 'Homepage Top', active: true, image: '/images/hero.jpg' },
    { id: 2, title: 'Maternity Comfort Collection', position: 'Category Highlight', active: true, image: '/images/maternity.jpg' },
    { id: 3, title: 'Nursery Gentle Beginnings', position: 'Section Mid-Page', active: true, image: '/images/nursery.jpg' },
    { id: 4, title: 'Travel & Outings Gear', position: 'Seasonal Promo', active: false, image: '/images/travel.jpg' },
  ];

  const handleSaveAnnouncement = (e) => {
    e.preventDefault();
    showToast('Top announcement bar updated successfully!');
  };

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 4px 0' }}>Banners & Storefront Content</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px' }}>
            Manage hero banners, announcement bar ribbons, and seasonal campaign creatives.
          </p>
        </div>
      </div>

      {/* Announcement Bar Form */}
      <div className="admin-stat-card" style={{ flexDirection: 'column', alignItems: 'stretch', marginBottom: '24px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 800, margin: '0 0 12px 0' }}>Store Top Announcement Banner</h3>
        <form onSubmit={handleSaveAnnouncement} style={{ display: 'flex', gap: '12px' }}>
          <input
            className="admin-form-input"
            value={announcementText}
            onChange={(e) => setAnnouncementText(e.target.value)}
          />
          <button type="submit" className="admin-btn-primary" style={{ whiteSpace: 'nowrap' }}>
            Save Banner Text
          </button>
        </form>
      </div>

      {/* Banners Grid */}
      <h3 style={{ fontSize: '17px', fontWeight: 800, margin: '0 0 16px 0' }}>Active Homepage Creative Banners</h3>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '18px',
        }}
      >
        {banners.map((b) => (
          <div key={b.id} className="admin-stat-card" style={{ flexDirection: 'column', alignItems: 'stretch', padding: '16px' }}>
            <img
              src={b.image}
              alt={b.title}
              style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '10px', marginBottom: '12px' }}
              onError={(e) => { e.target.src = '/images/kuttykoodu-icon.png'; }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '14px', fontWeight: 800 }}>{b.title}</h4>
                <span style={{ fontSize: '12px', color: '#64748b' }}>{b.position}</span>
              </div>
              <span className={`admin-status-pill ${b.active ? 'active' : 'inactive'}`}>
                {b.active ? 'Published' : 'Draft'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

