import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  initialAdminStats,
  initialRecentProducts,
  initialLowStockProducts,
  initialRecentOrders,
  initialAdminCategories,
  initialAdminOffers,
  initialStageBoxes,
  initialAdminReviews,
  initialAdminUsers,
} from './adminData';

const AdminContext = createContext(null);

export function AdminProvider({ children }) {
  // Authentication - strictly requires login (defaults to false)
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    try {
      localStorage.removeItem('kk_admin_auth');
      const saved = sessionStorage.getItem('kk_admin_auth_session');
      return saved === 'true';
    } catch {
      return false;
    }
  });

  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('kk_admin_user');
    return saved ? JSON.parse(saved) : {
      name: 'Admin',
      role: 'KuttyKoodu',
      email: 'admin@kuttykoodu.com',
      avatar: '/images/kuttykoodu-icon.png'
    };
  });

  // Date Range Filter State
  const [dateRange, setDateRange] = useState('1 Nov 2024 - 30 Nov 2024');

  // Global Admin Search Filter
  const [searchQuery, setSearchQuery] = useState('');

  // Notifications
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'Low Stock Alert', desc: 'Newborn Swaddle Set has only 5 units left.', time: '10m ago', unread: true, type: 'warning' },
    { id: 2, title: 'New Order Received', desc: 'Order #KK1248 placed by Priya S. for ₹2,499', time: '45m ago', unread: true, type: 'order' },
    { id: 3, title: 'New 5-Star Review', desc: 'Deepika Raman reviewed Cotton Cloud Swaddle Set', time: '2h ago', unread: true, type: 'review' }
  ]);
  const [unreadCount, setUnreadCount] = useState(3);

  // Entities State
  const [products, setProducts] = useState(() => {
    const saved = localStorage.getItem('kk_admin_products');
    return saved ? JSON.parse(saved) : initialRecentProducts;
  });

  const [orders, setOrders] = useState(() => {
    const saved = localStorage.getItem('kk_admin_orders');
    return saved ? JSON.parse(saved) : initialRecentOrders;
  });

  const [categories, setCategories] = useState(() => {
    const saved = localStorage.getItem('kk_admin_categories');
    return saved ? JSON.parse(saved) : initialAdminCategories;
  });

  const [offers, setOffers] = useState(() => {
    const saved = localStorage.getItem('kk_admin_offers');
    return saved ? JSON.parse(saved) : initialAdminOffers;
  });

  const [stageBoxes, setStageBoxes] = useState(() => {
    const saved = localStorage.getItem('kk_admin_stageboxes');
    return saved ? JSON.parse(saved) : initialStageBoxes;
  });

  const [reviews, setReviews] = useState(() => {
    const saved = localStorage.getItem('kk_admin_reviews');
    return saved ? JSON.parse(saved) : initialAdminReviews;
  });

  const [users, setUsers] = useState(() => {
    const saved = localStorage.getItem('kk_admin_users');
    return saved ? JSON.parse(saved) : initialAdminUsers;
  });

  // Modal Controls
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Sync to sessionStorage
  useEffect(() => {
    try {
      if (isAuthenticated) {
        sessionStorage.setItem('kk_admin_auth_session', 'true');
      } else {
        sessionStorage.removeItem('kk_admin_auth_session');
      }
    } catch {}
  }, [isAuthenticated]);

  useEffect(() => {
    localStorage.setItem('kk_admin_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('kk_admin_orders', JSON.stringify(orders));
  }, [orders]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Auth Functions
  const login = (email, password) => {
    if (email.trim().toLowerCase() === 'admin@kuttykoodu.com' && password === 'admin123') {
      setIsAuthenticated(true);
      setCurrentUser({
        name: 'Admin',
        role: 'KuttyKoodu',
        email: 'admin@kuttykoodu.com',
        avatar: '/images/kuttykoodu-icon.png'
      });
      showToast('Welcome back, Admin!');
      return { success: true };
    }
    return { success: false, error: 'Invalid credentials. Use admin@kuttykoodu.com / admin123' };
  };

  const logout = () => {
    setIsAuthenticated(false);
    try {
      sessionStorage.removeItem('kk_admin_auth_session');
      localStorage.removeItem('kk_admin_auth');
    } catch {}
    showToast('Logged out of Admin Dashboard');
  };

  // Product Actions
  const addProduct = (newProduct) => {
    const id = Date.now();
    const sku = `KK${Math.floor(1000 + Math.random() * 9000)}`;
    const product = {
      id,
      sku,
      status: 'Active',
      image: newProduct.image || '/images/catalog/item-1.jpg',
      ...newProduct,
      price: Number(newProduct.price) || 0,
      stock: Number(newProduct.stock) || 0,
    };
    setProducts(prev => [product, ...prev]);
    showToast(`Added product "${product.name}"`);
  };

  const updateProduct = (id, updatedFields) => {
    setProducts(prev => prev.map(p => (p.id === id ? { ...p, ...updatedFields } : p)));
    showToast('Product updated successfully');
  };

  const deleteProduct = (id) => {
    setProducts(prev => prev.filter(p => p.id !== id));
    showToast('Product removed');
  };

  const updateStock = (id, newStock) => {
    setProducts(prev => prev.map(p => p.id === id ? { ...p, stock: Math.max(0, newStock) } : p));
    showToast('Stock level updated');
  };

  // Order Actions
  const updateOrderStatus = (orderId, newStatus) => {
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
    showToast(`Order #${orderId} marked as ${newStatus}`);
  };

  // Offer Actions
  const addOffer = (offer) => {
    setOffers(prev => [{ id: `OFFER${Date.now().toString().slice(-4)}`, usages: 0, status: 'Active', ...offer }, ...prev]);
    showToast(`Offer code "${offer.code}" created`);
  };

  // Review Actions
  const updateReviewStatus = (reviewId, status) => {
    setReviews(prev => prev.map(r => r.id === reviewId ? { ...r, status } : r));
    showToast(`Review ${status}`);
  };

  // Notifications
  const markNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, unread: false })));
    setUnreadCount(0);
  };

  return (
    <AdminContext.Provider
      value={{
        isAuthenticated,
        currentUser,
        login,
        logout,
        dateRange,
        setDateRange,
        searchQuery,
        setSearchQuery,
        notifications,
        unreadCount,
        markNotificationsRead,
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        updateStock,
        orders,
        updateOrderStatus,
        categories,
        setCategories,
        offers,
        addOffer,
        stageBoxes,
        setStageBoxes,
        reviews,
        updateReviewStatus,
        users,
        isAddProductModalOpen,
        setIsAddProductModalOpen,
        editingProduct,
        setEditingProduct,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return context;
}

