import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { products as localProducts } from './data/products';
import { PurchaseDialog } from './components/PurchaseDialog';
import { api, tokenStore } from './api/client';

const Context = createContext();

const defaultState = {
  cart: [],
  wishlist: [],
  profile: null,
  selectedStage: null,
  owned: [],
  checked: {},
  registry: { name: '', event: 'Baby Shower', items: [] },
  recent: [],
  orders: [],
  account: null
};

function read(k, fallback) {
  try {
    const raw = localStorage.getItem('kk-' + k);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      cart: Array.isArray(parsed.cart) ? parsed.cart : [],
      wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
      profile: parsed.profile || null,
      selectedStage: parsed.selectedStage || null,
      owned: [...new Set([...(Array.isArray(parsed.owned) ? parsed.owned : []), ...Object.values(parsed.checked || {}).filter(Array.isArray).flat()])],
      checked: parsed.checked && typeof parsed.checked === 'object' ? parsed.checked : {},
      registry: parsed.registry && typeof parsed.registry === 'object' ? { name: '', event: 'Baby Shower', ...parsed.registry, items: Array.isArray(parsed.registry.items) ? parsed.registry.items : [] } : { name: '', event: 'Baby Shower', items: [] },
      recent: Array.isArray(parsed.recent) ? parsed.recent : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      account: parsed.account || null
    };
  } catch {
    return fallback;
  }
}

export function Store({ children }) {
  const [state, setState] = useState(() => read('state', defaultState));
  const [toast, setToast] = useState('');
  const [pending, setPending] = useState(null);
  const [catalog, setCatalog] = useState(localProducts);
  const [backendOnline, setBackendOnline] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  // Persist existing kk-state structure to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('kk-state', JSON.stringify(state));
    } catch (e) {
      console.warn('LocalStorage save error:', e);
    }
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  // Hydrate catalog stock & prices from FastAPI when available (graceful fallback to localProducts)
  const refreshCatalog = useCallback(async () => {
    try {
      const remote = await api.getProducts();
      if (Array.isArray(remote) && remote.length > 0) {
        setCatalog(remote);
        setBackendOnline(true);
      }
    } catch {
      setBackendOnline(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  // Restore customer JWT session on load
  useEffect(() => {
    let active = true;
    async function restore() {
      const token = tokenStore.getCustomer();
      if (!token) {
        if (active) setAuthReady(true);
        return;
      }
      try {
        const user = await api.getMe();
        if (!active) return;
        setAuthUser(user);
        setBackendOnline(true);
        setState(s => ({
          ...s,
          account: { name: user.name, email: user.email, phone: user.phone, id: user.id, verified: true },
          owned: [...new Set([...(s.owned || []), ...(user.owned || [])])],
          wishlist: [...new Set([...(s.wishlist || []), ...(user.wishlist || [])])],
          profile: s.profile || user.journey_profile || null,
          selectedStage: s.selectedStage || user.selected_stage || null,
        }));
      } catch {
        tokenStore.setCustomer('');
        if (active) setAuthUser(null);
      } finally {
        if (active) setAuthReady(true);
      }
    }
    restore();
    return () => { active = false; };
  }, []);

  // Sync cart/wishlist updates to backend when logged in
  useEffect(() => {
    if (!authUser || !tokenStore.getCustomer()) return;
    const timer = setTimeout(() => {
      api.saveCart(state.cart || []).catch(() => {});
    }, 500);
    return () => clearTimeout(timer);
  }, [state.cart, authUser]);

  useEffect(() => {
    if (!authUser || !tokenStore.getCustomer()) return;
    const timer = setTimeout(() => {
      api.saveWishlist(state.wishlist || []).catch(() => {});
    }, 500);
    return () => clearTimeout(timer);
  }, [state.wishlist, authUser]);

  const applyAuthenticatedCustomer = useCallback(async (res) => {
    tokenStore.setCustomer(res.access_token);
    setAuthUser(res.user);
    setBackendOnline(true);

    // Safely migrate existing browser localStorage data (cart, wishlist, owned, registry, profile) to DB
    let mergedUser = res.user;
    try {
      mergedUser = await api.syncState({
        cart: state.cart || [],
        wishlist: state.wishlist || [],
        owned: state.owned || [],
        checked: state.checked || {},
        registry: state.registry || {},
        journey_profile: state.profile || null,
        selected_stage: state.selectedStage || null,
      });
    } catch {}

    setAuthUser(mergedUser);
    setState(s => ({
      ...s,
      account: { name: mergedUser.name, email: mergedUser.email, phone: mergedUser.phone, id: mergedUser.id, verified: true },
      cart: Array.isArray(mergedUser.cart) && mergedUser.cart.length ? mergedUser.cart : s.cart,
      wishlist: [...new Set([...(s.wishlist || []), ...(mergedUser.wishlist || [])])],
      owned: [...new Set([...(s.owned || []), ...(mergedUser.owned || [])])],
      profile: mergedUser.journey_profile || s.profile,
      selectedStage: mergedUser.selected_stage || s.selectedStage,
    }));
    return mergedUser;
  }, [state.cart, state.wishlist, state.owned, state.checked, state.registry, state.profile, state.selectedStage]);

  const loginCustomer = useCallback(async (email, password) => {
    const res = await api.login({ email, password });
    const user = await applyAuthenticatedCustomer(res);
    setToast(`Welcome back, ${user.name}!`);
    return user;
  }, [applyAuthenticatedCustomer]);

  const registerCustomer = useCallback(async (payload) => {
    const res = await api.register(payload);
    const user = await applyAuthenticatedCustomer(res);
    setToast(`Welcome to KuttyKoodu, ${user.name}!`);
    return user;
  }, [applyAuthenticatedCustomer]);

  const logoutCustomer = useCallback(() => {
    tokenStore.setCustomer('');
    setAuthUser(null);
    setState(s => ({ ...s, account: null }));
    setToast('Signed out');
  }, []);

  const update = useCallback((key, value) => {
    setState(s => ({
      ...s,
      [key]: typeof value === 'function' ? value(s[key]) : value
    }));
  }, []);

  const findProduct = useCallback((id) => {
    return catalog.find(p => p.id === id) || localProducts.find(p => p.id === id);
  }, [catalog]);

  const add = useCallback((id, qty = 1, size = '') => {
    const p = findProduct(id);
    if (!p?.available || !Number.isInteger(qty) || qty < 1) {
      if (p && !p.available) setToast('This item is currently out of stock');
      return false;
    }
    if (p.sizes.length && !p.sizes.includes(size)) { setToast('Choose a size first'); return false; }
    update('cart', (c = []) => {
      const list = Array.isArray(c) ? c : [];
      const x = list.find(x => x.id === id && x.size === size);
      return x
        ? list.map(y => (y === x ? { ...y, qty: Math.min(99, y.qty + qty) } : y))
        : [...list, { id, qty: Math.min(99, qty), size }];
    });
    setToast('Added to your cart');
    return true;
  }, [findProduct, update]);

  const wish = useCallback(id => {
    update('wishlist', (w = []) => {
      const list = Array.isArray(w) ? w : [];
      return list.includes(id) ? list.filter(x => x !== id) : [...list, id];
    });
  }, [update]);

  const own = useCallback(id => {
    setState(s => ({...s,
      owned: s.owned.includes(id) ? s.owned.filter(x => x !== id) : [...s.owned,id],
      checked: Object.fromEntries(Object.entries(s.checked).map(([key, ids]) => [key, Array.isArray(ids) ? ids.filter(x => x !== id) : []]))
    }));
  }, []);

  const requestAdd = useCallback((ids, review = false) => {
    const list = [...new Set(Array.isArray(ids) ? ids : [ids])].map(id => findProduct(id)).filter(p => p?.available);
    if (!list.length) return;
    if (review || list.length > 1 || list.some(p => p.sizes.length)) setPending(list);
    else add(list[0].id);
  }, [add, findProduct]);

  return (
    <Context.Provider
      value={{
        state,
        update,
        add,
        requestAdd,
        wish,
        own,
        notify: setToast,
        catalog,
        refreshCatalog,
        backendOnline,
        authUser,
        authReady,
        loginCustomer,
        registerCustomer,
        logoutCustomer,
      }}
    >
      {children}
      {pending && (
        <PurchaseDialog
          products={pending}
          close={() => setPending(null)}
          confirm={sizes => {
            pending.forEach(p => add(p.id, 1, sizes[p.id] || ''));
            setToast('Added ' + pending.length + ' item(s) to your cart');
            setPending(null);
          }}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </Context.Provider>
  );
}

export const useStore = () => {
  const ctx = useContext(Context);
  if (!ctx) {
    return {
      state: defaultState,
      update: () => {},
      add: () => false,
      requestAdd: () => {},
      wish: () => {},
      own: () => {},
      notify: () => {},
      catalog: localProducts,
      refreshCatalog: () => {},
      backendOnline: false,
      authUser: null,
      authReady: true,
      loginCustomer: async () => {},
      registerCustomer: async () => {},
      logoutCustomer: () => {},
    };
  }
  return ctx;
};
