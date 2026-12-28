import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import {
  Package,
  Printer,
  RotateCcw,
  XCircle,
  MapPin,
  Trash2,
  CheckCircle2,
  Clock,
  Truck,
  CreditCard,
  Banknote,
  FileText,
  X,
  Loader2,
} from 'lucide-react';
import { useStore } from '../store';
import { products, money } from '../data/products';
import { Photo, SectionTitle } from '../components/Products';
import { api, loadRazorpayScript } from '../api/client';

export { MyJourneyPage as BabyProfile } from './categories/MyJourneyPage';
export { MyEssentialsPage as Essentials } from './categories/MyEssentialsPage';

export function Registry() {
  const { state, update, notify } = useStore();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const encoded = params.get('shared');
  let shared = null;
  try {
    if (encoded) shared = JSON.parse(decodeURIComponent(atob(encoded)));
  } catch {}
  const r = shared || state.registry;
  const items = (r.items || []).filter(x => products.some(p => p.id === x.id));

  function save(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    update('registry', x => ({ ...x, name: f.get('name'), event: f.get('event') }));
    notify('Registry saved');
  }

  async function share() {
    const link = location.origin + '/registry?shared=' + encodeURIComponent(btoa(encodeURIComponent(JSON.stringify(state.registry))));
    try {
      await navigator.clipboard.writeText(link);
      notify('Registry preview link copied');
    } catch {
      setParams({ shared: btoa(encodeURIComponent(JSON.stringify(state.registry))) });
    }
  }

  return (
    <div className="page">
      <div className="page-heading">
        <p className="eyebrow">CELEBRATE A LITTLE NEW BEGINNING</p>
        <h1>{r.name || 'My baby registry'}</h1>
        <p>
          {shared
            ? 'A shared registry preview. Reservation changes are local to the owner’s browser.'
            : 'A thoughtful wish list for the people who love your little one.'}
        </p>
      </div>
      {!shared && (
        <div className="registry-setup panel">
          <form className="inline-form" onSubmit={save}>
            <label>
              Registry name
              <input required name="name" maxLength="80" placeholder="Aarav’s little welcome" defaultValue={r.name} />
            </label>
            <label>
              Celebration
              <select name="event" defaultValue={r.event}>
                {['Baby Shower', 'Newborn Celebration', 'Naming Ceremony', 'First Birthday', 'Custom Event'].map(e => (
                  <option key={e}>{e}</option>
                ))}
              </select>
            </label>
            <button className="button">Save registry</button>
            <button className="button secondary" type="button" onClick={share}>Copy preview link</button>
          </form>
        </div>
      )}
      <div className="section-title">
        <h2>{r.event}</h2>
        <span>{items.length} favourites · {items.filter(x => x.status === 'Needed').length} still needed</span>
      </div>
      {!items.length ? (
        <div className="empty">Your little wish list is waiting. Add a favourite below.</div>
      ) : (
        <div className="registry-grid">
          {items.map(x => {
            const p = products.find(p => p.id === x.id);
            return (
              <div className="registry-item panel" key={x.id}>
                <Link to={'/product/' + p.id}><Photo imageKey={p.imageKey} alt={p.name} /></Link>
                <h3>{p.name}</h3>
                <p>{money(p.price)}</p>
                {shared ? (
                  <span className="badge-static">{x.status}</span>
                ) : (
                  <>
                    <select
                      aria-label={'Registry status for ' + p.name}
                      value={x.status}
                      onChange={e =>
                        update('registry', r => ({
                          ...r,
                          items: r.items.map(i => (i.id === x.id ? { ...i, status: e.target.value } : i)),
                        }))
                      }
                    >
                      {['Needed', 'Reserved', 'Purchased'].map(s => <option key={s}>{s}</option>)}
                    </select>
                    <button
                      className="text-link"
                      onClick={() => update('registry', r => ({ ...r, items: r.items.filter(i => i.id !== x.id) }))}
                    >
                      Remove
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
      {!shared && (
        <>
          <SectionTitle title="Add a little favourite" />
          <input
            className="wide-input"
            aria-label="Find registry products"
            placeholder="Find a product for your registry"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <div className="registry-catalog">
            {products
              .filter(p => p.name.toLowerCase().includes(query.toLowerCase()))
              .slice(0, 8)
              .map(p => (
                <div key={p.id}>
                  <span>{p.name}<small>{money(p.price)}</small></span>
                  <button
                    className="button secondary"
                    disabled={items.some(x => x.id === p.id)}
                    onClick={() => update('registry', r => ({ ...r, items: [...r.items, { id: p.id, status: 'Needed' }] }))}
                  >
                    {items.some(x => x.id === p.id) ? 'Added' : 'Add'}
                  </button>
                </div>
              ))}
          </div>
          <p className="muted">Preview links contain a snapshot. This demo does not synchronize reservations between devices.</p>
        </>
      )}
    </div>
  );
}

const TRACK_STEPS = ['Confirmed', 'Processing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered'];

function OrderProgress({ status }) {
  if (['Cancelled', 'Return Requested', 'Returned', 'Refund Pending', 'Refunded'].includes(status)) {
    return (
      <div className="kk-order-status-note">
        <strong>Current status:</strong> {status}
      </div>
    );
  }
  const idx = TRACK_STEPS.indexOf(status);
  return (
    <div className="kk-track-bar">
      {TRACK_STEPS.map((step, i) => {
        const done = idx >= i;
        return (
          <div key={step} className={`kk-track-step ${done ? 'done' : ''}`}>
            <div className="kk-track-dot">{done ? <CheckCircle2 size={14} /> : <Clock size={12} />}</div>
            <span>{step}</span>
          </div>
        );
      })}
    </div>
  );
}

export function Account() {
  const { state, authUser, logoutCustomer, notify, refreshCatalog } = useStore();
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [expandedOrder, setExpandedOrder] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [invoice, setInvoice] = useState(null);
  const [busyOrderId, setBusyOrderId] = useState('');
  const [lookupId, setLookupId] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupError, setLookupError] = useState('');

  const legacyDemoOrders = state?.orders || [];

  const loadAccountData = useCallback(async () => {
    if (!authUser) {
      setOrders([]);
      setAddresses([]);
      return;
    }
    setLoadingOrders(true);
    try {
      const [ordRows, addrRows] = await Promise.all([api.getMyOrders(), api.getAddresses()]);
      setOrders(ordRows || []);
      setAddresses(addrRows || []);
    } catch {
      // Keep graceful empty state
    } finally {
      setLoadingOrders(false);
    }
  }, [authUser]);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  async function handleLookup(e) {
    e.preventDefault();
    setLookupError('');
    try {
      const found = await api.getOrder(lookupId.trim(), lookupEmail.trim());
      setOrders(prev => [found, ...prev.filter(o => o.id !== found.id)]);
      setExpandedOrder(found.id);
    } catch (err) {
      setLookupError(err.message || 'Order not found.');
    }
  }

  async function handleCancel(order) {
    const reason = window.prompt('Reason for cancelling this order?', 'Changed my mind');
    if (reason === null) return;
    setBusyOrderId(order.id);
    try {
      await api.cancelOrder(order.id, reason, order.customer_email);
      notify(`Order ${order.id} cancelled`);
      refreshCatalog();
      await loadAccountData();
    } catch (err) {
      notify(err.message || 'Could not cancel order');
    } finally {
      setBusyOrderId('');
    }
  }

  async function handleReturn(order) {
    const reason = window.prompt('Please share the reason for your return request:');
    if (!reason || reason.trim().length < 4) return;
    setBusyOrderId(order.id);
    try {
      await api.requestReturn(order.id, reason.trim());
      notify(`Return requested for ${order.id}`);
      await loadAccountData();
    } catch (err) {
      notify(err.message || 'Could not request return');
    } finally {
      setBusyOrderId('');
    }
  }

  async function handleViewInvoice(order) {
    try {
      const inv = await api.getInvoice(order.id, order.customer_email);
      setInvoice(inv);
    } catch (err) {
      notify(err.message || 'Unable to load invoice');
    }
  }

  async function handleRetryPayment(order) {
    setBusyOrderId(order.id);
    try {
      const res = await api.retryPayment(order.id, order.customer_email);
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        notify('Could not load Razorpay Checkout');
        return;
      }
      const rzp = new window.Razorpay({
        key: res.razorpay.key_id,
        amount: res.razorpay.amount,
        currency: res.razorpay.currency || 'INR',
        name: 'KuttyKoodu',
        description: `Retry Payment · Order ${order.id}`,
        order_id: res.razorpay.razorpay_order_id,
        prefill: res.razorpay.prefill,
        theme: { color: '#EFA6B8' },
        handler: async (resp) => {
          try {
            await api.verifyRazorpayPayment({
              order_id: order.id,
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            });
            notify(`Payment confirmed for ${order.id}!`);
            refreshCatalog();
            await loadAccountData();
          } catch (err) {
            notify(err.message || 'Payment verification failed');
          }
        },
        modal: {
          ondismiss: async () => {
            await api.reportRazorpayFailure({
              order_id: order.id,
              razorpay_order_id: res.razorpay.razorpay_order_id,
              cancelled: true,
              description: 'Retry cancelled by customer',
            }).catch(() => {});
            await loadAccountData();
          },
        },
      });
      rzp.open();
    } catch (err) {
      notify(err.message || 'Could not retry payment');
    } finally {
      setBusyOrderId('');
    }
  }

  async function handleDeleteAddress(id) {
    try {
      await api.deleteAddress(id);
      setAddresses(prev => prev.filter(a => a.id !== id));
      notify('Address removed');
    } catch (err) {
      notify(err.message || 'Could not remove address');
    }
  }

  return (
    <div className="page">
      <div className="page-heading">
        <h1>{authUser ? 'Hello, ' + authUser.name : state?.account ? 'Hello, ' + state.account.name : 'Your little corner'}</h1>
        <p>Keep your family’s favourites, delivery addresses, and order tracking together.</p>
      </div>

      <div className="account-grid">
        {[
          ['/baby-profile', 'My Journey', 'Your stage, your thoughtful recommendations.'],
          ['/essentials', 'My essentials', 'Tick off your lists and feel ready.'],
          ['/registry', 'Baby registry', 'A wish list for your special celebrations.'],
          ['/wishlist', 'Saved favourites', 'Little things you love.'],
          ['/cart', 'Shopping bag', 'Your next little essentials.'],
        ].map(([url, t, d]) => (
          <Link className="panel" to={url} key={url}>
            <h2>{t}</h2>
            <p>{d}</p>
          </Link>
        ))}
      </div>

      {!authUser ? (
        <div className="button-row" style={{ marginTop: '18px' }}>
          <Link className="button" to="/login">Sign in to your account</Link>
          <Link className="button secondary" to="/signup">Create account</Link>
        </div>
      ) : (
        <div style={{ marginTop: '12px' }}>
          <span className="muted" style={{ marginRight: '14px' }}>Signed in as <strong>{authUser.email}</strong></span>
          <button className="text-link" onClick={logoutCustomer}>Sign out</button>
        </div>
      )}

      <SectionTitle title="My Orders & Tracking" />

      {!authUser && (
        <form className="panel kk-lookup-form" onSubmit={handleLookup}>
          <p className="muted" style={{ marginBottom: '10px' }}>
            Placed a guest order? Track it using your Order ID and email.
          </p>
          <div className="kk-lookup-row">
            <input placeholder="Order ID (e.g. KK-20261228-...)" value={lookupId} onChange={e => setLookupId(e.target.value)} required />
            <input type="email" placeholder="Order email" value={lookupEmail} onChange={e => setLookupEmail(e.target.value)} required />
            <button type="submit" className="button secondary">Track Order</button>
          </div>
          {lookupError && <p className="kk-coupon-err">{lookupError}</p>}
        </form>
      )}

      {loadingOrders ? (
        <div className="panel"><Loader2 size={18} className="kk-spin" /> Loading your orders…</div>
      ) : orders.length === 0 ? (
        <div className="empty">
          <Package size={32} />
          <h3>No orders yet</h3>
          <p>When you place an order, you can track progress, download invoices, and manage returns here.</p>
          <Link className="button secondary" to="/shop">Explore essentials</Link>
        </div>
      ) : (
        <div className="kk-orders-list">
          {orders.map(o => {
            const isOpen = expandedOrder === o.id;
            return (
              <div className="panel kk-order-card" key={o.id}>
                <div className="kk-order-head">
                  <div>
                    <strong className="kk-order-id">{o.id}</strong>
                    <span className="muted">
                      {new Date(o.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                  <div className="kk-order-badges">
                    <span className="kk-pay-badge">
                      {o.payment_method === 'COD' ? <Banknote size={13} /> : <CreditCard size={13} />}
                      {o.payment_method === 'COD' ? 'COD' : 'Online'}
                    </span>
                    <span className={`kk-pill-status ${o.payment_status.toLowerCase().replace(/\s+/g, '-')}`}>
                      Pay: {o.payment_status}
                    </span>
                    <span className={`kk-pill-status ${o.order_status.toLowerCase().replace(/\s+/g, '-')}`}>
                      {o.order_status}
                    </span>
                  </div>
                </div>

                <OrderProgress status={o.order_status} />

                <div className="kk-order-summary-row">
                  <span>
                    {(o.items || []).reduce((s, it) => s + it.quantity, 0)} item(s) · <strong>{money(o.total_amount)}</strong>
                  </span>
                  <div className="kk-order-actions">
                    <button className="button secondary small-btn" onClick={() => setExpandedOrder(isOpen ? null : o.id)}>
                      {isOpen ? 'Hide details' : 'View details'}
                    </button>
                    <button className="button secondary small-btn" onClick={() => handleViewInvoice(o)}>
                      <FileText size={14} /> Invoice
                    </button>
                    {o.can_retry_payment && (
                      <button className="button small-btn" disabled={busyOrderId === o.id} onClick={() => handleRetryPayment(o)}>
                        <RotateCcw size={14} /> Retry Payment
                      </button>
                    )}
                    {o.can_cancel && (
                      <button className="button secondary small-btn kk-danger-btn" disabled={busyOrderId === o.id} onClick={() => handleCancel(o)}>
                        <XCircle size={14} /> Cancel
                      </button>
                    )}
                    {o.can_request_return && authUser && (
                      <button className="button secondary small-btn" disabled={busyOrderId === o.id} onClick={() => handleReturn(o)}>
                        <Truck size={14} /> Request Return
                      </button>
                    )}
                  </div>
                </div>

                {isOpen && (
                  <div className="kk-order-details">
                    <div className="kk-confirm-items">
                      {(o.items || []).map(it => (
                        <div key={it.id} className="kk-confirm-item-row">
                          <Photo imageKey={it.product_image} alt={it.product_name} />
                          <div>
                            <strong>{it.product_name}</strong>
                            <small>{it.size ? `Size ${it.size} · ` : ''}Qty {it.quantity} × {money(it.unit_price)}</small>
                          </div>
                          <strong>{money(it.line_total)}</strong>
                        </div>
                      ))}
                    </div>
                    <p className="muted" style={{ fontSize: '0.88rem' }}>
                      <strong>Delivery Address:</strong> {o.address.full_name} ({o.address.mobile}), {o.address.apartment}, {o.address.street}, {o.address.landmark ? `${o.address.landmark}, ` : ''}{o.address.city}, {o.address.state} - {o.address.pincode}
                    </p>
                    {o.status_history?.length > 0 && (
                      <div className="kk-history">
                        <h4>Order History</h4>
                        {o.status_history.map(h => (
                          <div key={h.id} className="kk-history-row">
                            <strong>{h.to_status}</strong>
                            <span>{h.note}</span>
                            <small>{new Date(h.created_at).toLocaleString('en-IN')}</small>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {authUser && addresses.length > 0 && (
        <>
          <SectionTitle title="Saved Delivery Addresses" />
          <div className="kk-addr-grid">
            {addresses.map(a => (
              <div className="panel kk-addr-card" key={a.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong><MapPin size={15} style={{ verticalAlign: '-2px', marginRight: '4px' }} />{a.label}</strong>
                  <button className="icon-button" aria-label="Delete address" onClick={() => handleDeleteAddress(a.id)}>
                    <Trash2 size={16} />
                  </button>
                </div>
                <p>{a.full_name} · {a.mobile}</p>
                <small className="muted">
                  {a.apartment}, {a.street}{a.landmark ? `, ${a.landmark}` : ''}, {a.city}, {a.state} - {a.pincode}
                </small>
              </div>
            ))}
          </div>
        </>
      )}

      {legacyDemoOrders.length > 0 && (
        <>
          <SectionTitle title="Previous Local Demo Orders" />
          {legacyDemoOrders.map(o => (
            <div className="panel" key={o.id} style={{ marginBottom: '10px' }}>
              <strong>{o.id}</strong>
              <p className="muted">{new Date(o.date).toLocaleDateString()} · {money(o.total)} · Local demo record</p>
            </div>
          ))}
        </>
      )}

      {invoice && (
        <div className="kk-modal-overlay" onClick={() => setInvoice(null)}>
          <div className="panel kk-invoice-modal" onClick={e => e.stopPropagation()}>
            <div className="kk-invoice-head">
              <div>
                <h2 style={{ margin: 0 }}>{invoice.seller.name} Invoice</h2>
                <small className="muted">{invoice.invoice_number} · {new Date(invoice.invoice_date).toLocaleDateString('en-IN')}</small>
              </div>
              <button className="icon-button" onClick={() => setInvoice(null)} aria-label="Close invoice"><X size={20} /></button>
            </div>
            <div className="kk-invoice-parties">
              <div>
                <strong>Sold By</strong>
                <p>{invoice.seller.name}<br />{invoice.seller.address}<br />{invoice.seller.email}</p>
              </div>
              <div>
                <strong>Delivered To</strong>
                <p>{invoice.buyer.name}<br />{invoice.buyer.address}<br />{invoice.buyer.mobile} · {invoice.buyer.email}</p>
              </div>
            </div>
            <table className="kk-invoice-table">
              <thead>
                <tr><th>Item</th><th>Size</th><th>Qty</th><th>Rate</th><th>Total</th></tr>
              </thead>
              <tbody>
                {invoice.items.map((it, i) => (
                  <tr key={i}>
                    <td>{it.product_name}</td>
                    <td>{it.size}</td>
                    <td>{it.quantity}</td>
                    <td>{money(it.unit_price)}</td>
                    <td>{money(it.line_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="kk-invoice-totals">
              <div><span>Subtotal</span><span>{money(invoice.subtotal)}</span></div>
              {invoice.coupon_discount > 0 && <div><span>Coupon ({invoice.coupon_code})</span><span>−{money(invoice.coupon_discount)}</span></div>}
              <div><span>Delivery</span><span>{invoice.delivery_charge ? money(invoice.delivery_charge) : 'Free'}</span></div>
              <div className="total"><strong>Total Payable</strong><strong>{money(invoice.total_amount)}</strong></div>
              <small className="muted">
                Payment: {invoice.payment_method} ({invoice.payment_status})
                {invoice.razorpay_payment_id ? ` · Ref: ${invoice.razorpay_payment_id}` : ''}
              </small>
            </div>
            <div className="button-row" style={{ marginTop: '14px' }}>
              <button className="button" onClick={() => window.print()}><Printer size={15} /> Print Invoice</button>
              <button className="button secondary" onClick={() => setInvoice(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function Auth({ signup = false }) {
  const { loginCustomer, registerCustomer, authUser } = useStore();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (signup) {
        await registerCustomer({ name: name.trim(), email: email.trim(), password, phone: phone.trim() || undefined });
      } else {
        await loginCustomer(email.trim(), password);
      }
      navigate('/profile');
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  }

  if (authUser) {
    return (
      <div className="page narrow">
        <div className="panel">
          <h2>You’re signed in as {authUser.name}.</h2>
          <p className="muted">Your cart, wishlist, saved addresses, and orders are synced with your account.</p>
          <div className="button-row">
            <Link className="button" to="/profile">View My Orders &amp; Profile</Link>
            <Link className="button secondary" to="/shop">Continue shopping</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page narrow">
      <div className="page-heading">
        <h1>{signup ? 'Make yourself at home' : 'Welcome to your little nest'}</h1>
        <p>Sign in securely to sync your bag, save delivery addresses, and track every order.</p>
      </div>
      <form className="panel form" onSubmit={handleSubmit}>
        {signup && (
          <>
            <label>
              Full name *
              <input required name="name" maxLength="60" value={name} onChange={e => setName(e.target.value)} />
            </label>
            <label>
              Mobile number (optional)
              <input
                name="phone"
                type="tel"
                inputMode="numeric"
                maxLength="10"
                placeholder="10-digit Indian mobile"
                value={phone}
                onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              />
            </label>
          </>
        )}
        <label>
          Email address *
          <input required type="email" name="email" value={email} onChange={e => setEmail(e.target.value)} />
        </label>
        <label>
          Password *
          <input
            required
            type="password"
            name="password"
            minLength={signup ? 6 : 1}
            placeholder={signup ? 'Minimum 6 characters' : 'Enter your password'}
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
        </label>
        {error && <div className="kk-error-banner" role="alert">{error}</div>}
        <button className="button" disabled={submitting}>
          {submitting ? <Loader2 size={16} className="kk-spin" /> : null}
          {signup ? 'Create account' : 'Sign in'}
        </button>
        <p>
          {signup ? 'Already have an account?' : 'New to KuttyKoodu?'}{' '}
          <Link to={signup ? '/login' : '/signup'}>{signup ? 'Sign in' : 'Create an account'}</Link>
        </p>
      </form>
    </div>
  );
}
