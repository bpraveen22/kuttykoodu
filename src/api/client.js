// Centralized REST API client for KuttyKoodu FastAPI backend
// NEVER store or reference RAZORPAY_KEY_SECRET in frontend code!

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

const CUSTOMER_TOKEN_KEY = 'kk_customer_token';
const ADMIN_TOKEN_KEY = 'kk_admin_token';

export const tokenStore = {
  getCustomer() {
    try { return localStorage.getItem(CUSTOMER_TOKEN_KEY) || ''; } catch { return ''; }
  },
  setCustomer(token) {
    try {
      if (token) localStorage.setItem(CUSTOMER_TOKEN_KEY, token);
      else localStorage.removeItem(CUSTOMER_TOKEN_KEY);
    } catch {}
  },
  getAdmin() {
    try { return sessionStorage.getItem(ADMIN_TOKEN_KEY) || ''; } catch { return ''; }
  },
  setAdmin(token) {
    try {
      if (token) sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
      else sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    } catch {}
  },
};

export async function apiRequest(path, { method = 'GET', body, token, authType = 'none' } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const resolvedToken =
    token !== undefined
      ? token
      : authType === 'customer'
      ? tokenStore.getCustomer()
      : authType === 'admin'
      ? tokenStore.getAdmin()
      : '';

  if (resolvedToken) {
    headers['Authorization'] = `Bearer ${resolvedToken}`;
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    const err = new Error('Cannot reach the KuttyKoodu server. Please ensure the FastAPI backend is running on port 8000.');
    err.status = 0;
    err.networkError = true;
    throw err;
  }

  if (res.status === 204) return null;

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const detail = data?.detail;
    const message = Array.isArray(detail)
      ? detail.map(d => d.msg || String(d)).join(', ')
      : detail || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  health: () => apiRequest('/api/health'),

  // Catalog (public)
  getProducts: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '')).toString();
    return apiRequest(`/api/catalog/products${qs ? `?${qs}` : ''}`);
  },
  getCategories: () => apiRequest('/api/catalog/categories'),
  getCoupons: () => apiRequest('/api/catalog/coupons'),
  getStoreConfig: () => apiRequest('/api/catalog/store-config'),

  // Customer Auth & Profile Sync
  register: (payload) => apiRequest('/api/auth/register', { method: 'POST', body: payload }),
  login: (payload) => apiRequest('/api/auth/login', { method: 'POST', body: payload }),
  getMe: () => apiRequest('/api/auth/me', { authType: 'customer' }),
  updateMe: (payload) => apiRequest('/api/auth/me', { method: 'PUT', body: payload, authType: 'customer' }),
  syncState: (payload) => apiRequest('/api/auth/sync', { method: 'POST', body: payload, authType: 'customer' }),
  saveCart: (items) => apiRequest('/api/auth/cart', { method: 'POST', body: items, authType: 'customer' }),
  saveWishlist: (ids) => apiRequest('/api/auth/wishlist', { method: 'POST', body: ids, authType: 'customer' }),

  // Customer Addresses
  getAddresses: () => apiRequest('/api/addresses', { authType: 'customer' }),
  createAddress: (payload) => apiRequest('/api/addresses', { method: 'POST', body: payload, authType: 'customer' }),
  deleteAddress: (id) => apiRequest(`/api/addresses/${id}`, { method: 'DELETE', authType: 'customer' }),

  // Checkout & Razorpay / COD
  getQuote: (payload) => apiRequest('/api/checkout/quote', { method: 'POST', body: payload, authType: 'customer' }),
  placeCodOrder: (payload) => apiRequest('/api/checkout/cod', { method: 'POST', body: payload, authType: 'customer' }),
  createRazorpayOrder: (payload) => apiRequest('/api/checkout/razorpay/order', { method: 'POST', body: payload, authType: 'customer' }),
  verifyRazorpayPayment: (payload) => apiRequest('/api/checkout/razorpay/verify', { method: 'POST', body: payload }),
  reportRazorpayFailure: (payload) => apiRequest('/api/checkout/razorpay/failure', { method: 'POST', body: payload }),
  retryPayment: (orderId, email) => apiRequest(`/api/payments/retry/${encodeURIComponent(orderId)}${email ? `?email=${encodeURIComponent(email)}` : ''}`, { method: 'POST', authType: 'customer' }),

  // Customer Orders
  getMyOrders: () => apiRequest('/api/orders/my', { authType: 'customer' }),
  getOrder: (orderId, email) => apiRequest(`/api/orders/lookup/${encodeURIComponent(orderId)}${email ? `?email=${encodeURIComponent(email)}` : ''}`, { authType: 'customer' }),
  getInvoice: (orderId, email) => apiRequest(`/api/orders/${encodeURIComponent(orderId)}/invoice${email ? `?email=${encodeURIComponent(email)}` : ''}`, { authType: 'customer' }),
  cancelOrder: (orderId, reason, email) => apiRequest(`/api/orders/${encodeURIComponent(orderId)}/cancel${email ? `?email=${encodeURIComponent(email)}` : ''}`, { method: 'POST', body: { reason }, authType: 'customer' }),
  requestReturn: (orderId, reason) => apiRequest(`/api/orders/${encodeURIComponent(orderId)}/return`, { method: 'POST', body: { reason }, authType: 'customer' }),

  // Admin Auth & Management
  adminLogin: (payload) => apiRequest('/api/auth/admin/login', { method: 'POST', body: payload }),
  adminMe: () => apiRequest('/api/auth/admin/me', { authType: 'admin' }),
  adminDashboard: () => apiRequest('/api/admin/dashboard', { authType: 'admin' }),
  adminRevenue: () => apiRequest('/api/admin/analytics/revenue', { authType: 'admin' }),
  adminOrders: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== 'All')).toString();
    return apiRequest(`/api/admin/orders${qs ? `?${qs}` : ''}`, { authType: 'admin' });
  },
  adminUpdateOrderStatus: (orderId, order_status, note) =>
    apiRequest(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, { method: 'PUT', body: { order_status, note }, authType: 'admin' }),
  adminCollectCod: (orderId, note) =>
    apiRequest(`/api/admin/orders/${encodeURIComponent(orderId)}/cod-collect`, { method: 'POST', body: { note }, authType: 'admin' }),
  adminPayments: () => apiRequest('/api/admin/payments', { authType: 'admin' }),
  adminCreateRefund: (payload) => apiRequest('/api/admin/refunds', { method: 'POST', body: payload, authType: 'admin' }),
  adminProcessRefund: (refundId) => apiRequest(`/api/admin/refunds/${refundId}/process`, { method: 'PUT', authType: 'admin' }),
  adminProducts: () => apiRequest('/api/admin/products', { authType: 'admin' }),
  adminCreateProduct: (payload) => apiRequest('/api/admin/products', { method: 'POST', body: payload, authType: 'admin' }),
  adminUpdateProduct: (id, payload) => apiRequest(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'PUT', body: payload, authType: 'admin' }),
  adminDeleteProduct: (id) => apiRequest(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE', authType: 'admin' }),
  adminInventory: () => apiRequest('/api/admin/inventory', { authType: 'admin' }),
  adminAdjustStock: (payload) => apiRequest('/api/admin/inventory/adjust', { method: 'PUT', body: payload, authType: 'admin' }),
  adminCustomers: () => apiRequest('/api/admin/customers', { authType: 'admin' }),
  adminCoupons: () => apiRequest('/api/admin/coupons', { authType: 'admin' }),
  adminCreateCoupon: (payload) => apiRequest('/api/admin/coupons', { method: 'POST', body: payload, authType: 'admin' }),
  adminGetSettings: () => apiRequest('/api/admin/settings', { authType: 'admin' }),
  adminUpdateSettings: (settings) => apiRequest('/api/admin/settings', { method: 'PUT', body: { settings }, authType: 'admin' }),
};

// Dynamic Razorpay Standard Checkout SDK loader
let razorpayLoadPromise = null;
export function loadRazorpayScript() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (razorpayLoadPromise) return razorpayLoadPromise;
  razorpayLoadPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      razorpayLoadPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });
  return razorpayLoadPromise;
}
