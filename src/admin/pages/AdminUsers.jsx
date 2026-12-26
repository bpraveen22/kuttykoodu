import React from 'react';
import { UserCheck, ShieldCheck, Plus } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export function AdminUsers() {
  const { users } = useAdmin();

  return (
    <div className="admin-content">
      <div className="admin-greeting-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 4px 0' }}>Administrators & Staff Roles</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px' }}>
            Grant backend access credentials, permissions, and staff roles for KuttyKoodu.
          </p>
        </div>
      </div>

      <div className="admin-table-card">
        <div className="admin-table-responsive">
          <table className="admin-products-table">
            <thead>
              <tr>
                <th>Admin Name</th>
                <th>Email ID</th>
                <th>Assigned Role</th>
                <th>Status</th>
                <th>Last Active</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div
                        style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '50%',
                          background: '#ffeef3',
                          color: '#e85d88',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          fontSize: '13px'
                        }}
                      >
                        {u.name.charAt(0)}
                      </div>
                      <span style={{ fontWeight: 800, color: '#1e2532' }}>{u.name}</span>
                    </div>
                  </td>
                  <td style={{ color: '#475569', fontSize: '13px' }}>{u.email}</td>
                  <td>
                    <span
                      style={{
                        padding: '4px 10px',
                        background: '#f1f5f9',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: 700,
                        color: '#334155'
                      }}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td>
                    <span className="admin-status-pill active">{u.status}</span>
                  </td>
                  <td style={{ fontSize: '12.5px', color: '#64748b' }}>{u.lastActive}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

