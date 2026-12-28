import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  initialRecentProducts,
  initialRecentOrders,
  initialAdminCategories,
  initialAdminOffers,
  initialStageBoxes,
  initialAdminReviews,
  initialAdminUsers,
} from './adminData';
import { api, tokenStore } from '../api/client';

const AdminContext = createContext(null);

export function AdminProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(tokenStore.getAdmin()));
  const [backendConnected, setBackendConnected] = useState(false);
  const [loading, setLoading] = useState(false);

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('kk_admin_user');
      return saved ? JSON.parse(saved) : {
        name: 'Admin',
        role: 'KuttyKoodu',
        email: 'admin@kuttykoodu.com',
        avatar: '/images/kuttykoodu-icon.png'
      };
    } catch {
      return { name: 'Admin', role: 'KuttyKoodu', email: 'admin@kuttykoodu.com', avatar: '/images/kuttykoodu-icon.png' };
    }
  });

  const [dateRange, setDateRange] = useState('This Month');
  const [searchQuery, setSearchQuery] = useState('');

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Live backend entities (fallback to baseline arrays if backend isn't reachable)
  const [dashboardData, setDashboardData] = useState(null);
  const [revenueAnalytics, setRevenueAnalytics] = useState(null);
  const [paymentsData, setPaymentsData] = useState({ summary: {}, transactions: [], events: [], refunds: [] });
  const [inventoryRows, setInventoryRows] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [storeSettings, setStoreSettings] = useState({});

  const [products, setProducts] = useState(() => {
    try {
      const saved = localStorage.getItem('kk_admin_products');
      return saved ? JSON.parse(saved) : initialRecentProducts;
    } catch {
      return initialRecentProducts;
    }
  });

  const [orders, setOrders] = useState(() => {
    try {
      const saved = localStorage.getItem('kk_admin_orders');
      return saved ? JSON.parse(saved) : initialRecentOrders;
    } catch {
      return initialRecentOrders;
    }
  });

  const [categories, setCategories] = useState(initialAdminCategories);
  const [offers, setOffers] = useState(initialAdminOffers);
  const [stageBoxes, setStageBoxes] = useState(initialStageBoxes);
  const [reviews, setReviews] = useState(initialAdminReviews);
  const [users] = useState(initialAdminUsers);

  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  }, []);

  const refreshAdminData = useCallback(async () => {
    if (!tokenStore.getAdmin()) return;
    setLoading(true);
    try {
      const [dash, rev, ordList, payData, prodList, invList, custList, couponList, settingsObj] = await Promise.all([
        api.adminDashboard(),
        api.adminRevenue(),
        api.adminOrders(),
        api.adminPayments(),
        api.adminProducts(),
        api.adminInventory(),
        api.adminCustomers(),
        api.adminCoupons(),
        api.adminGetSettings(),
      ]);

      setBackendConnected(true);
      setDashboardData(dash);
      setRevenueAnalytics(rev);
      setPaymentsData(payData || { summary: {}, transactions: [], events: [], refunds: [] });
      setInventoryRows(invList || []);
      setCustomers(custList || []);
      setStoreSettings(settingsObj || {});

      // Normalize products for existing AdminProducts / RecentProductsTable components
      setProducts(
        (prodList || []).map(p => ({
          ...p,
          category: p.category_id,
          image: p.imageKey,
          stock: p.total_stock ?? 0,
        }))
      );

      // Normalize orders for existing widgets & upgraded AdminOrders
      setOrders(
        (ordList || []).map(o => ({
          ...o,
          customer: o.customer_name,
          email: o.customer_email,
          amount: o.total_amount,
          status: o.order_status,
          date: o.created_at ? new Date(o.created_at).toLocaleString('en-IN') : '',
          paymentMethod: o.payment_method,
          itemNames: (o.items || []).map(it => `${it.product_name}${it.size ? ` (${it.size})` : ''} ×${it.quantity}`),
        }))
      );

      setOffers(
        (couponList || []).map(c => ({
          id: String(c.id),
          code: c.code,
          discount:
            c.discount_type === 'percent'
              ? `${c.discount_value}% OFF`
              : c.discount_type === 'flat'
              ? `₹${c.discount_value} Flat`
              : 'Free Shipping',
          type: c.discount_type,
          minOrder: `₹${c.min_order_value}`,
          expiry: c.first_order_only ? 'First Order Only' : 'Active',
          status: c.is_active ? 'Active' : 'Inactive',
          usages: c.usage_count || 0,
        }))
      );

      // Build live notifications from low stock & recent orders
      const alerts = (dash?.low_stock_alerts || []).slice(0, 3).map((a, i) => ({
        id: `low-${i}`,
        title: a.available_qty <= 0 ? 'Out of Stock Alert' : 'Low Stock Alert',
        desc: `${a.name}${a.size ? ` (${a.size})` : ''} has ${a.available_qty} available units.`,
        time: 'Live',
        unread: true,
        type: 'warning',
      }));
      const ordNotifs = (dash?.recent_orders || []).slice(0, 2).map((o, i) => ({
        id: `ord-${i}`,
        title: `Order ${o.id}`,
        desc: `${o.customer_name} · ₹${o.total_amount.toLocaleString('en-IN')} (${o.payment_method})`,
        time: o.order_status,
        unread: true,
        type: 'order',
      }));
      const allNotifs = [...alerts, ...ordNotifs];
      setNotifications(allNotifs);
      setUnreadCount(allNotifs.length);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        tokenStore.setAdmin('');
        setIsAuthenticated(false);
        showToast('Admin session expired. Please sign in again.');
      } else {
        setBackendConnected(false);
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  // Restore session & load live data
  useEffect(() => {
    if (!tokenStore.getAdmin()) return;
    api.adminMe()
      .then(admin => {
        setCurrentUser(admin);
        setIsAuthenticated(true);
        refreshAdminData();
      })
      .catch(() => {
        tokenStore.setAdmin('');
        setIsAuthenticated(false);
      });
  }, [refreshAdminData]);

  // Auth Functions (JWT via FastAPI)
  const login = async (email, password) => {
    try {
      const res = await api.adminLogin({ email: email.trim(), password });
      tokenStore.setAdmin(res.access_token);
      setCurrentUser(res.admin);
      localStorage.setItem('kk_admin_user', JSON.stringify(res.admin));
      setIsAuthenticated(true);
      showToast(`Welcome back, ${res.admin.name}!`);
      await refreshAdminData();
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message || 'Invalid admin credentials.' };
    }
  };

  const logout = () => {
    tokenStore.setAdmin('');
    setIsAuthenticated(false);
    setBackendConnected(false);
    try {
      sessionStorage.removeItem('kk_admin_auth_session');
      localStorage.removeItem('kk_admin_auth');
    } catch {}
    showToast('Logged out of Admin Dashboard');
  };

  const resolveCategoryId = useCallback((rawCat) => {
    const val = String(rawCat || 'newborn').trim().toLowerCase();
    const map = {
      'maternity': 'maternity',
      'newborn': 'newborn',
      'baby': 'baby',
      'kids': 'kids',
      'feeding': 'feeding',
      'bath & care': 'bath-care',
      'bath and care': 'bath-care',
      'bath-care': 'bath-care',
      'bath': 'bath-care',
      'toys': 'toys',
      'travel': 'travel',
      'nursery': 'nursery',
      'gift sets': 'gift-sets',
      'gift-sets': 'gift-sets',
      'gifts': 'gift-sets',
      'hospital': 'hospital',
      'hospital bags': 'hospital',
      'weaning': 'weaning',
      'weaning & first foods': 'weaning',
    };
    if (map[val]) return map[val];
    return val.replace(/&/g, '').replace(/\s+/g, '-').replace(/[^a-z-]/g, '').replace(/-+/g, '-') || 'newborn';
  }, []);

  // Product Actions (wired to FastAPI)
  const addProduct = async (newProduct) => {
    try {
      const catId = resolveCategoryId(newProduct.category || newProduct.category_id);
      await api.adminCreateProduct({
        name: newProduct.name,
        category_id: catId,
        price: Number(newProduct.price) || 1,
        original_price: Number(newProduct.original_price || newProduct.price) || 1,
        stock: Number(newProduct.stock) || 0,
        image_key: newProduct.image || '/images/catalog/item-1.jpg',
        status: newProduct.status || 'Active',
      });
      showToast(`Added product "${newProduct.name}"`);
      await refreshAdminData();
    } catch (err) {
      showToast(err.message || 'Could not add product');
    }
  };

  const updateProduct = async (id, updatedFields) => {
    try {
      const payload = {};
      if (updatedFields.name !== undefined) payload.name = updatedFields.name;
      if (updatedFields.category !== undefined || updatedFields.category_id !== undefined) {
        payload.category_id = resolveCategoryId(updatedFields.category_id || updatedFields.category);
      }
      if (updatedFields.price !== undefined) payload.price = Number(updatedFields.price);
      if (updatedFields.stock !== undefined) payload.stock = Number(updatedFields.stock);
      if (updatedFields.status !== undefined) payload.status = updatedFields.status;
      if (updatedFields.image !== undefined) payload.image_key = updatedFields.image;
      await api.adminUpdateProduct(String(id), payload);
      showToast('Product updated successfully');
      await refreshAdminData();
    } catch (err) {
      showToast(err.message || 'Could not update product');
    }
  };

  const deleteProduct = async (id) => {
    try {
      await api.adminDeleteProduct(String(id));
      showToast('Product removed');
      await refreshAdminData();
    } catch (err) {
      showToast(err.message || 'Could not remove product');
    }
  };

  const updateStock = async (productId, newStock, size = '') => {
    try {
      await api.adminAdjustStock({ product_id: String(productId), size: size || '', stock_qty: Math.max(0, Number(newStock)) });
      showToast('Stock level updated');
      await refreshAdminData();
    } catch (err) {
      showToast(err.message || 'Could not update stock');
    }
  };

  // Order Actions (wired to FastAPI)
  const updateOrderStatus = async (orderId, newStatus, note = '') => {
    try {
      await api.adminUpdateOrderStatus(orderId, newStatus, note || undefined);
      showToast(`Order ${orderId} updated to ${newStatus}`);
      await refreshAdminData();
    } catch (err) {
      showToast(err.message || 'Could not update order status');
    }
  };

  const markCodCollected = async (orderId, note = 'Cash collected on delivery') => {
    try {
      await api.adminCollectCod(orderId, note);
      showToast(`COD payment collected for ${orderId}!`);
      await refreshAdminData();
    } catch (err) {
      showToast(err.message || 'Could not mark COD collected');
    }
  };

  const createRefund = async (payload) => {
    try {
      await api.adminCreateRefund(payload);
      showToast(`Refund recorded for ${payload.order_id}`);
      await refreshAdminData();
      return { success: true };
    } catch (err) {
      showToast(err.message || 'Could not create refund');
      return { success: false, error: err.message };
    }
  };

  const processRefund = async (refundId) => {
    try {
      await api.adminProcessRefund(refundId);
      showToast(`Refund #${refundId} marked as processed`);
      await refreshAdminData();
    } catch (err) {
      showToast(err.message || 'Could not process refund');
    }
  };

  const addOffer = async (offer) => {
    try {
      const valNum = Number(String(offer.discount).replace(/\D/g, '')) || 10;
      const isFlat = /₹|flat/i.test(offer.discount);
      const isShip = /ship/i.test(offer.discount);
      await api.adminCreateCoupon({
        code: offer.code.trim().toUpperCase(),
        description: offer.discount,
        discount_type: isShip ? 'shipping' : isFlat ? 'flat' : 'percent',
        discount_value: isShip ? 0 : valNum,
        min_order_value: Number(String(offer.minOrder || '0').replace(/\D/g, '')) || 0,
      });
      showToast(`Coupon "${offer.code}" created!`);
      await refreshAdminData();
    } catch (err) {
      showToast(err.message || 'Could not create coupon');
    }
  };

  const saveStoreSettings = async (settingsMap) => {
    try {
      const updated = await api.adminUpdateSettings(settingsMap);
      setStoreSettings(updated);
      showToast('Store & COD settings saved!');
      return { success: true };
    } catch (err) {
      showToast(err.message || 'Could not save settings');
      return { success: false, error: err.message };
    }
  };

  const updateReviewStatus = (reviewId, status) => {
    setReviews(prev => prev.map(r => r.id === reviewId ? { ...r, status } : r));
    showToast(`Review ${status}`);
  };

  const markNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, unread: false })));
    setUnreadCount(0);
  };

  return (
    <AdminContext.Provider
      value={{
        isAuthenticated,
        backendConnected,
        loading,
        refreshAdminData,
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
        dashboardData,
        revenueAnalytics,
        paymentsData,
        inventoryRows,
        customers,
        storeSettings,
        saveStoreSettings,
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        updateStock,
        orders,
        updateOrderStatus,
        markCodCollected,
        createRefund,
        processRefund,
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
