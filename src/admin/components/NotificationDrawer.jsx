import React from 'react';
import { Bell, Check, AlertTriangle, ShoppingCart, Star } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function NotificationDrawer({ isOpen, onClose }) {
  const { notifications, markNotificationsRead } = useAdmin();

  if (!isOpen) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'warning':
        return <AlertTriangle size={16} color="#f97316" />;
      case 'order':
        return <ShoppingCart size={16} color="#0ea5e9" />;
      case 'review':
        return <Star size={16} color="#e85d88" />;
      default:
        return <Bell size={16} color="#8b5cf6" />;
    }
  };

  return (
    <div
      style={{
        position: 'absolute',
        top: '64px',
        right: '24px',
        width: '340px',
        background: '#ffffff',
        borderRadius: '16px',
        boxShadow: '0 12px 35px rgba(0,0,0,0.12)',
        border: '1px solid #f0f2f7',
        zIndex: 150,
        overflow: 'hidden',
        animation: 'slideUp 0.15s ease-out'
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        style={{
          padding: '14px 18px',
          borderBottom: '1px solid #f1f3f7',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span style={{ fontWeight: 800, fontSize: '14px', color: '#1e2532' }}>Notifications</span>
        <button
          onClick={markNotificationsRead}
          style={{
            background: 'none',
            border: 'none',
            color: '#e85d88',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}
        >
          <Check size={13} /> Mark all read
        </button>
      </div>

      <div style={{ maxHeight: '320px', overflowY: 'auto' }}>
        {notifications.map((n) => (
          <div
            key={n.id}
            style={{
              padding: '12px 16px',
              borderBottom: '1px solid #f8f9fa',
              display: 'flex',
              gap: '12px',
              backgroundColor: n.unread ? '#fff9fa' : '#ffffff',
            }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: '#f8fafc',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {getIcon(n.type)}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                <span style={{ fontWeight: 700, fontSize: '13px', color: '#1e293b' }}>{n.title}</span>
                <span style={{ fontSize: '11px', color: '#94a3b8' }}>{n.time}</span>
              </div>
              <p style={{ margin: 0, fontSize: '12px', color: '#64748b', lineHeight: 1.35 }}>{n.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

