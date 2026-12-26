import React, { useEffect, useRef, useState } from 'react';
import { money } from '../data/products';

export function PurchaseDialog({ products, confirm, close }) {
  const dialog = useRef(null);
  const [sizes, setSizes] = useState({});
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current.showModal();
    return () => previous?.focus();
  }, []);
  const ready = products.every(p => !p.sizes.length || sizes[p.id]);
  return <dialog ref={dialog} className="purchase-dialog" onCancel={close} onClick={e => { if(e.target === dialog.current) close(); }} aria-labelledby="purchase-title">
    <form onSubmit={e => { e.preventDefault(); if(ready) confirm(sizes); }}>
      <div className="section-title"><h2 id="purchase-title">{products.length === 1 && products[0].sizes.length ? 'Select Size' : 'Review Your Essentials'}</h2><button type="button" className="icon-button" aria-label="Close selection" onClick={close}>×</button></div>
      <p>Choose the fit you need before adding to your cart.</p>
      {products.map(p => <div className="purchase-item" key={p.id}><strong>{p.name}</strong><span>{money(p.price)}</span>{p.sizes.length > 0 && <label>Size for {p.name}<select required value={sizes[p.id] || ''} onChange={e => setSizes(s => ({...s,[p.id]:e.target.value}))}><option value="">Select size</option>{p.sizes.map(size => <option key={size}>{size}</option>)}</select></label>}</div>)}
      <p><strong>{products.length} {products.length === 1 ? 'item' : 'items'} · {money(products.reduce((total,p) => total+p.price,0))}</strong></p>
      <div className="button-row"><button type="submit" className="button" disabled={!ready}>Confirm & Add to Cart</button><button type="button" className="button secondary" onClick={close}>Cancel</button></div>
    </form>
  </dialog>;
}
