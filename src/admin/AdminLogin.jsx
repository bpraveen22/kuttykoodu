import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Mail, ArrowRight, ShieldCheck, ArrowLeft, Loader2 } from 'lucide-react';
import { useAdmin } from './AdminContext';

export function AdminLogin() {
  const { login, isAuthenticated } = useAdmin();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  React.useEffect(() => {
    if (isAuthenticated) {
      navigate('/admin', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const res = await login(email, password);
    setBusy(false);
    if (res.success) {
      navigate('/admin');
    } else {
      setError(res.error || 'Invalid credentials');
    }
  };

  const handleQuickLogin = async () => {
    setEmail('admin@kuttykoodu.com');
    setPassword('admin123');
    setError('');
    setBusy(true);
    const res = await login('admin@kuttykoodu.com', 'admin123');
    setBusy(false);
    if (res.success) navigate('/admin');
    else setError(res.error || 'Ensure the FastAPI backend is running on port 8000.');
  };

  return (
    <div className="admin-root admin-login-wrapper">
      <div className="admin-login-card">
        <div className="admin-login-header">
          <img
            src="/images/admin-horizontal-logo.png"
            alt="KuttyKoodu Admin"
            className="admin-login-logo"
            style={{ width: '250px', height: 'auto', objectFit: 'contain' }}
            onError={(e) => { e.target.src = '/images/kuttykoodu-icon.png'; }}
          />
          <h1>Admin Portal Login</h1>
          <p>Sign in with your verified JWT admin account</p>
        </div>

        <div className="admin-credentials-box">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
            <ShieldCheck size={16} />
            <strong>Seeded Development Admin Account:</strong>
          </div>
          <div className="admin-credentials-row">
            <span>Email:</span>
            <code>admin@kuttykoodu.com</code>
          </div>
          <div className="admin-credentials-row">
            <span>Password:</span>
            <code>admin123</code>
          </div>
          <button type="button" className="admin-quick-fill-btn" disabled={busy} onClick={handleQuickLogin}>
            {busy ? 'Signing in...' : 'Fill & Sign In via FastAPI'}
          </button>
        </div>

        {error && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '10px',
              background: '#fee2e2',
              color: '#b91c1c',
              fontSize: '13px',
              fontWeight: 600,
              marginBottom: '16px',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="admin-form-group">
            <label>Admin Email ID</label>
            <div style={{ position: 'relative' }}>
              <input
                type="email"
                required
                className="admin-form-input"
                style={{ paddingLeft: '38px' }}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@kuttykoodu.com"
              />
              <Mail size={16} style={{ position: 'absolute', left: '12px', top: '13px', color: '#94a3b8' }} />
            </div>
          </div>

          <div className="admin-form-group">
            <label>Admin Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type="password"
                required
                className="admin-form-input"
                style={{ paddingLeft: '38px' }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
              <Lock size={16} style={{ position: 'absolute', left: '12px', top: '13px', color: '#94a3b8' }} />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="admin-btn-primary"
            style={{ width: '100%', padding: '12px', fontSize: '14px', marginTop: '6px' }}
          >
            {busy ? <Loader2 size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} /> : null}
            Log In to Admin Dashboard <ArrowRight size={16} style={{ verticalAlign: 'middle', marginLeft: '6px' }} />
          </button>

          <div style={{ textAlign: 'center', marginTop: '8px' }}>
            <Link
              to="/"
              style={{
                fontSize: '13px',
                color: '#64748b',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontWeight: 600,
              }}
            >
              <ArrowLeft size={14} /> Return to KuttyKoodu Storefront
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
