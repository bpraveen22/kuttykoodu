import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { products } from './data/products';
import { PurchaseDialog } from './components/PurchaseDialog';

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

  useEffect(() => {
    try {
      localStorage.setItem('kk-state', JSON.stringify(state));
    } catch (e) {
      console.warn('LocalStorage save error:', e);
    }
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const update = useCallback((key, value) => {
    setState(s => ({
      ...s,
      [key]: typeof value === 'function' ? value(s[key]) : value
    }));
  }, []);

  const add = useCallback((id, qty = 1, size = '') => {
    const p = products.find(p => p.id === id);
    if (!p?.available || !Number.isInteger(qty) || qty < 1) return false;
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
  }, [update]);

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
    const list = [...new Set(Array.isArray(ids) ? ids : [ids])].map(id => products.find(p => p.id === id)).filter(p => p?.available);
    if (!list.length) return;
    if (review || list.length > 1 || list.some(p => p.sizes.length)) setPending(list);
    else add(list[0].id);
  }, [add]);

  return (
    <Context.Provider value={{ state, update, add, requestAdd, wish, own, notify: setToast }}>
      {children}
      {pending && <PurchaseDialog products={pending} close={() => setPending(null)} confirm={sizes => { pending.forEach(p => add(p.id,1,sizes[p.id] || '')); setToast('Added '+pending.length+' item(s) to your cart'); setPending(null); }}/ >}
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
      notify: () => {}
    };
  }
  return ctx;
};
