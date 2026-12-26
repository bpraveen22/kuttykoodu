import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import {
  Home,
  Package,
  LayoutGrid,
  ShoppingCart,
  Users,
  BarChart3,
  Archive,
  Tag,
  Gift,
  Star,
  Image as ImageIcon,
  UserCheck,
  Settings,
  ExternalLink,
  Search,
  Bell,
  Menu,
  X,
  LogOut,
  ChevronDown
} from 'lucide-react';
import { useAdmin } from './AdminContext';
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminProducts } from './pages/AdminProducts';
import { AdminCategories } from './pages/AdminCategories';
import { AdminOrders } from './pages/AdminOrders';
import { AdminCustomers } from './pages/AdminCustomers';
import { AdminReports } from './pages/AdminReports';
import { AdminInventory } from './pages/AdminInventory';
import { AdminOffers } from './pages/AdminOffers';
import { AdminStageBoxes } from './pages/AdminStageBoxes';
import { AdminReviews } from './pages/AdminReviews';
import { AdminContent } from './pages/AdminContent';
import { AdminUsers } from './pages/AdminUsers';
import { AdminSettings } from './pages/AdminSettings';
import { ProductModal } from './components/ProductModal';
import { NotificationDrawer } from './components/NotificationDrawer';
import './admin.css';

export function AdminLayout() {
  const {
    isAuthenticated,
    currentUser,
    logout,
    searchQuery,
    setSearchQuery,
    unreadCount,
    toastMessage,
  } = useAdmin();

  const navigate = useNavigate();
  const location = useLocation();

  // Active navigation tab
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  // If not authenticated, immediately redirect to login page (no dashboard render)
  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  // Sync sub-path if provided e.g. /admin/products -> products tab
  useEffect(() => {
    const pathParts = location.pathname.split('/').filter(Boolean);
    if (pathParts.length > 1 && pathParts[1] !== 'login') {
      setActiveTab(pathParts[1]);
    }
  }, [location.pathname]);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: LayoutGrid },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'inventory', label: 'Inventory', icon: Archive },
    { id: 'offers', label: 'Offers & Coupons', icon: Tag },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleNavClick = (id) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <AdminDashboard onNavigateTab={handleNavClick} />;
      case 'products':
        return <AdminProducts />;
      case 'categories':
        return <AdminCategories />;
      case 'orders':
        return <AdminOrders />;
      case 'customers':
        return <AdminCustomers />;
      case 'revenue':
      case 'reports':
        return <AdminReports />;
      case 'inventory':
        return <AdminInventory />;
      case 'offers':
        return <AdminOffers />;
      case 'stage-boxes':
        return <AdminStageBoxes />;
      case 'reviews':
        return <AdminReviews />;
      case 'content':
        return <AdminContent />;
      case 'users':
        return <AdminUsers />;
      case 'settings':
        return <AdminSettings />;
      default:
        return <AdminDashboard onNavigateTab={handleNavClick} />;
    }
  };

  if (!isAuthenticated) return null;

  return (
    <div className="admin-root" onClick={() => { setShowNotifications(false); setShowProfileMenu(false); }}>
      <div className="admin-layout-container">
        {/* Left Sidebar */}
        <aside className={`admin-sidebar ${mobileMenuOpen ? 'open' : ''}`}>
          <Link to="/admin" className="admin-sidebar-logo" onClick={() => handleNavClick('dashboard')} aria-label="KuttyKoodu Admin">
            <img
              src="/images/admin-horizontal-logo.png"
              alt="KuttyKoodu Admin"
              className="admin-sidebar-logo-img"
            />
          </Link>

          <ul className="admin-nav-list">
            {navItems.map((item) => {
              const IconComp = item.icon;
              const isActive = activeTab === item.id;
              return (
                <li key={item.id} className={`admin-nav-item ${isActive ? 'active' : ''}`}>
                  <button onClick={() => handleNavClick(item.id)}>
                    <IconComp className="admin-nav-icon" />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="admin-sidebar-footer">
            <Link to="/" className="admin-view-store-btn" title="View Customer Storefront">
              <ExternalLink size={16} />
              <span>View Store</span>
            </Link>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="admin-main-wrapper">
          {/* Topbar */}
          <header className="admin-topbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <button
                className="admin-mobile-toggle"
                onClick={(e) => { e.stopPropagation(); setMobileMenuOpen(!mobileMenuOpen); }}
                aria-label="Toggle admin sidebar"
              >
                {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>

              <div className="admin-search-container">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Search products, orders, customers..."
                  className="admin-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="admin-topbar-right">
              {/* Notifications Bell */}
              <div style={{ position: 'relative' }}>
                <button
                  className="admin-icon-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowNotifications(!showNotifications);
                    setShowProfileMenu(false);
                  }}
                  aria-label="View notifications"
                >
                  <Bell size={19} />
                  {unreadCount > 0 && <span className="admin-badge-count">{unreadCount}</span>}
                </button>

                <NotificationDrawer
                  isOpen={showNotifications}
                  onClose={() => setShowNotifications(false)}
                />
              </div>

              {/* Admin Profile */}
              <div style={{ position: 'relative' }}>
                <div
                  className="admin-profile-chip"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowProfileMenu(!showProfileMenu);
                    setShowNotifications(false);
                  }}
                >
                  <img
                    src={currentUser?.avatar || '/images/kuttykoodu-icon.png'}
                    alt="Admin Avatar"
                    className="admin-avatar"
                  />
                  <div className="admin-profile-info">
                    <span className="admin-profile-name">{currentUser?.name || 'Admin'}</span>
                    <span className="admin-profile-role">{currentUser?.role || 'KuttyKoodu'}</span>
                  </div>
                  <ChevronDown size={14} color="#8b96a5" style={{ marginLeft: '2px' }} />
                </div>

                {showProfileMenu && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '52px',
                      right: 0,
                      background: '#ffffff',
                      border: '1px solid #f0f2f7',
                      borderRadius: '14px',
                      boxShadow: 'var(--admin-shadow-md)',
                      width: '200px',
                      padding: '8px',
                      zIndex: 100,
                      animation: 'slideUp 0.15s ease-out'
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div style={{ padding: '8px 12px', borderBottom: '1px solid #f6f7fb', marginBottom: '4px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: '#1e2532' }}>{currentUser?.name}</div>
                      <div style={{ fontSize: '11px', color: '#8b96a5' }}>{currentUser?.email}</div>
                    </div>
                    <button
                      onClick={() => { handleNavClick('settings'); setShowProfileMenu(false); }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        width: '100%',
                        padding: '8px 12px',
                        border: 'none',
                        background: 'none',
                        fontSize: '13px',
                        fontWeight: 600,
                        color: '#475569',
                        cursor: 'pointer',
                        borderRadius: '8px',
                        textAlign: 'left'
                      }}
                    >
                      <Settings size={15} /> Store Settings
                    </button>
                    <button
                      onClick={() => { logout(); setShowProfileMenu(false); }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        width: '100%',
                        padding: '8px 12px',
                        border: 'none',
                        background: 'none',
                        fontSize: '13px',
                        fontWeight: 700,
                        color: '#e11d48',
                        cursor: 'pointer',
                        borderRadius: '8px',
                        textAlign: 'left'
                      }}
                    >
                      <LogOut size={15} /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Render Active View / Category */}
          <main style={{ flex: 1 }}>
            {renderActiveView()}
          </main>
        </div>
      </div>

      {/* Global Product Modal */}
      <ProductModal />

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="admin-toast">
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

