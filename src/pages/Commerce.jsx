import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Minus,
  Plus,
  Trash2,
  CreditCard,
  Banknote,
  ShieldCheck,
  Tag,
  MapPin,
  AlertCircle,
  Loader2,
  RotateCcw,
  Truck,
  XCircle,
  ShoppingBag,
} from 'lucide-react';
import { useStore } from '../store';
import { products as localProducts, money } from '../data/products';
import { ProductGrid, Photo } from '../components/Products';
import { api, loadRazorpayScript } from '../api/client';

function makeIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return `kk-${crypto.randomUUID()}`;
  return `kk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function Wishlist() {
  const { state, catalog } = useStore();
  const catalogList = catalog?.length ? catalog : localProducts;
  const wishlist = state?.wishlist || [];
  const items = wishlist.map(id => catalogList.find(p => p.id === id) || localProducts.find(p => p.id === id)).filter(Boolean);

  return (
    <div className="page">
      <div className="page-heading">
        <p className="eyebrow">SAVED WITH LOVE</p>
        <h1>Your little favourites</h1>
        <p>Keep the things you love close. Add them to your cart whenever you’re ready.</p>
      </div>
      {items.length ? (
        <ProductGrid products={items} />
      ) : (
        <div className="empty">
          <h2>A little room for favourites.</h2>
          <p>Tap the heart on any product to save it here.</p>
          <Link className="button" to="/shop">Find your favourites</Link>
        </div>
      )}
    </div>
  );
}

const EMPTY_ADDRESS = {
  full_name: '',
  mobile: '',
  email: '',
  apartment: '',
  street: '',
  landmark: '',
  city: '',
  state: '',
  pincode: '',
};

const INDIAN_STATES = [
  'Tamil Nadu', 'Karnataka', 'Kerala', 'Telangana', 'Andhra Pradesh',
  'Maharashtra', 'Delhi', 'Gujarat', 'Rajasthan', 'West Bengal',
  'Uttar Pradesh', 'Madhya Pradesh', 'Punjab', 'Haryana', 'Bihar',
  'Odisha', 'Assam', 'Goa', 'Jharkhand', 'Chhattisgarh', 'Uttarakhand',
  'Himachal Pradesh', 'Jammu and Kashmir', 'Puducherry', 'Chandigarh',
];

export function Cart({ checkout = false }) {
  const { state, update, notify, catalog, refreshCatalog, authUser, backendOnline } = useStore();
  const catalogList = catalog?.length ? catalog : localProducts;
  const cartList = Array.isArray(state?.cart) ? state.cart : [];

  const lines = cartList
    .map(x => ({
      ...x,
      p: catalogList.find(p => p.id === x.id) || localProducts.find(p => p.id === x.id),
    }))
    .filter(x => x.p);

  // Local preview math (always replaced by authoritative FastAPI quote at checkout)
  const localMrp = lines.reduce((n, x) => n + (x.p.original || x.p.price) * x.qty, 0);
  const localSub = lines.reduce((n, x) => n + x.p.price * x.qty, 0);
  const localDel = localSub >= 999 || !localSub ? 0 : 79;

  // Checkout state
  const [address, setAddress] = useState(EMPTY_ADDRESS);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [saveAddress, setSaveAddress] = useState(true);
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('RAZORPAY');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [paymentPhase, setPaymentPhase] = useState(''); // '', 'creating', 'verifying'
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [failedState, setFailedState] = useState(null); // { order, reason, cancelled }
  const idempotencyRef = useRef(makeIdempotencyKey());

  // Reset idempotency key when cart/coupon/payment method meaningfully changes
  useEffect(() => {
    idempotencyRef.current = makeIdempotencyKey();
  }, [cartList.length, appliedCoupon, paymentMethod]);

  // Prefill from signed-in customer & load saved addresses
  useEffect(() => {
    if (!checkout) return;
    api.getCoupons().then(rows => setAvailableCoupons(rows || [])).catch(() => {});

    if (authUser) {
      setAddress(prev => ({
        ...prev,
        full_name: prev.full_name || authUser.name || '',
        email: prev.email || authUser.email || '',
        mobile: prev.mobile || authUser.phone || '',
      }));
      api.getAddresses()
        .then(rows => {
          setSavedAddresses(rows || []);
          const def = (rows || []).find(a => a.is_default) || rows?.[0];
          if (def) {
            setAddress(prev => (prev.apartment ? prev : {
              full_name: def.full_name,
              mobile: def.mobile,
              email: def.email,
              apartment: def.apartment,
              street: def.street,
              landmark: def.landmark || '',
              city: def.city,
              state: def.state,
              pincode: def.pincode,
            }));
          }
        })
        .catch(() => {});
    }
  }, [checkout, authUser]);

  // Live backend quote (prices, stock, coupon, delivery, COD eligibility)
  const fetchQuote = useCallback(async (couponCode = appliedCoupon, pin = address.pincode) => {
    if (!lines.length) {
      setQuote(null);
      return;
    }
    setQuoteLoading(true);
    setQuoteError('');
    try {
      const q = await api.getQuote({
        items: lines.map(x => ({ product_id: String(x.id), size: x.size || '', qty: x.qty })),
        coupon_code: couponCode || undefined,
        pincode: /^\d{6}$/.test(pin || '') ? pin : undefined,
      });
      setQuote(q);
      // If Razorpay isn't configured yet, gently guide user to COD (still clearly marked)
      if (!q.razorpay_enabled && q.cod?.eligible && paymentMethod === 'RAZORPAY') {
        setPaymentMethod('COD');
      }
    } catch (err) {
      setQuote(null);
      setQuoteError(err.message || 'Could not calculate live total from server.');
    } finally {
      setQuoteLoading(false);
    }
  }, [lines.map(x => `${x.id}:${x.size}:${x.qty}`).join(','), appliedCoupon, address.pincode]);

  useEffect(() => {
    if (checkout && lines.length > 0) {
      const t = setTimeout(() => fetchQuote(appliedCoupon, address.pincode), 250);
      return () => clearTimeout(t);
    }
  }, [checkout, fetchQuote, appliedCoupon, address.pincode]);

  function quantity(id, size, qty) {
    update('cart', c =>
      c.map(x => (x.id === id && x.size === size ? { ...x, qty: Math.max(1, Math.min(99, qty)) } : x))
    );
  }

  function removeLine(id, size) {
    update('cart', c => c.filter(p => !(p.id === id && p.size === size)));
  }

  function applySavedAddress(a) {
    setAddress({
      full_name: a.full_name,
      mobile: a.mobile,
      email: a.email,
      apartment: a.apartment,
      street: a.street,
      landmark: a.landmark || '',
      city: a.city,
      state: a.state,
      pincode: a.pincode,
    });
    setFieldErrors({});
  }

  function handleApplyCoupon(codeOverride) {
    const code = (codeOverride !== undefined ? codeOverride : couponInput).trim().toUpperCase();
    setCouponInput(code);
    setAppliedCoupon(code);
    fetchQuote(code, address.pincode);
  }

  function validateForm() {
    const errs = {};
    if (!address.full_name.trim() || address.full_name.trim().length < 2) errs.full_name = 'Enter your full name.';
    const mob = address.mobile.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(mob)) errs.mobile = 'Enter a valid 10-digit Indian mobile number.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address.email.trim())) errs.email = 'Enter a valid email address.';
    if (!address.apartment.trim() || address.apartment.trim().length < 2) errs.apartment = 'Enter house / flat / apartment.';
    if (!address.street.trim() || address.street.trim().length < 3) errs.street = 'Enter street / locality address.';
    if (!address.city.trim() || address.city.trim().length < 2) errs.city = 'Enter city.';
    if (!address.state.trim() || address.state.trim().length < 2) errs.state = 'Select or enter state.';
    if (!/^\d{6}$/.test(address.pincode.replace(/\D/g, ''))) errs.pincode = 'Enter a valid 6-digit PIN code.';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function clearCartAndMarkOwned(order) {
    const reusableIds = (order.items || []).filter(it => it.reusable).map(it => String(it.product_id));
    if (reusableIds.length) {
      update('owned', os => [...new Set([...(os || []), ...reusableIds])]);
    }
    update('cart', []);
    refreshCatalog();
  }

  function openRazorpayModal(order, razorpayConfig) {
    return new Promise(async (resolve) => {
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setSubmitError('Could not load Razorpay Checkout. Please check your internet connection and try again.');
        setPaymentPhase('');
        setSubmitting(false);
        resolve(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: razorpayConfig.key_id,
        amount: razorpayConfig.amount,
        currency: razorpayConfig.currency || 'INR',
        name: razorpayConfig.name || 'KuttyKoodu',
        description: razorpayConfig.description || `Order ${order.id}`,
        image: '/images/kuttykoodu-icon.png',
        order_id: razorpayConfig.razorpay_order_id,
        prefill: razorpayConfig.prefill,
        theme: { color: '#EFA6B8' },
        handler: async (resp) => {
          setPaymentPhase('verifying');
          try {
            const verified = await api.verifyRazorpayPayment({
              order_id: order.id,
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            });
            setFailedState(null);
            setConfirmedOrder(verified.order);
            clearCartAndMarkOwned(verified.order);
            notify('Payment verified! Order confirmed.');
            resolve(true);
          } catch (err) {
            setFailedState({
              order,
              reason: err.message || 'Payment verification failed on server. Do not worry — if amount was debited, our webhook will confirm it shortly.',
              cancelled: false,
            });
            resolve(false);
          } finally {
            setPaymentPhase('');
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: async () => {
            try {
              const failResp = await api.reportRazorpayFailure({
                order_id: order.id,
                razorpay_order_id: razorpayConfig.razorpay_order_id,
                cancelled: true,
                description: 'Payment popup closed before completion.',
              });
              setFailedState({
                order: failResp.order || order,
                reason: 'You closed the Razorpay checkout window before completing payment. Your reserved items were released safely — you can retry anytime.',
                cancelled: true,
              });
            } catch {
              setFailedState({
                order,
                reason: 'Payment was cancelled before completion. You can retry payment anytime.',
                cancelled: true,
              });
            } finally {
              setPaymentPhase('');
              setSubmitting(false);
              resolve(false);
            }
          },
        },
      });

      rzp.on('payment.failed', async (evt) => {
        const desc = evt?.error?.description || 'Payment failed at the bank or payment provider.';
        try {
          const failResp = await api.reportRazorpayFailure({
            order_id: order.id,
            razorpay_order_id: razorpayConfig.razorpay_order_id,
            razorpay_payment_id: evt?.error?.metadata?.payment_id,
            code: evt?.error?.code,
            description: desc,
            cancelled: false,
          });
          setFailedState({ order: failResp.order || order, reason: desc, cancelled: false });
        } catch {
          setFailedState({ order, reason: desc, cancelled: false });
        } finally {
          setPaymentPhase('');
          setSubmitting(false);
          resolve(false);
        }
      });

      rzp.open();
    });
  }

  async function handleCheckoutSubmit(e) {
    e.preventDefault();
    setSubmitError('');
    if (!validateForm()) {
      setSubmitError('Please review the highlighted delivery details.');
      return;
    }

    const payload = {
      items: lines.map(x => ({ product_id: String(x.id), size: x.size || '', qty: x.qty })),
      address: {
        ...address,
        full_name: address.full_name.trim(),
        mobile: address.mobile.replace(/\D/g, ''),
        email: address.email.trim().toLowerCase(),
        apartment: address.apartment.trim(),
        street: address.street.trim(),
        landmark: (address.landmark || '').trim(),
        city: address.city.trim(),
        state: address.state.trim(),
        pincode: address.pincode.replace(/\D/g, ''),
      },
      coupon_code: appliedCoupon || undefined,
      idempotency_key: idempotencyRef.current,
      save_address: Boolean(authUser && saveAddress),
      notes: notes.trim() || undefined,
    };

    setSubmitting(true);
    setPaymentPhase('creating');

    try {
      if (paymentMethod === 'COD') {
        const res = await api.placeCodOrder(payload);
        setFailedState(null);
        setConfirmedOrder(res.order);
        clearCartAndMarkOwned(res.order);
        notify('COD order confirmed!');
        setPaymentPhase('');
        setSubmitting(false);
      } else {
        const res = await api.createRazorpayOrder(payload);
        await openRazorpayModal(res.order, res.razorpay);
      }
    } catch (err) {
      setSubmitError(err.message || 'Could not place your order. Please try again.');
      setPaymentPhase('');
      setSubmitting(false);
    }
  }

  async function handleRetryFailedOrder() {
    if (!failedState?.order) return;
    setSubmitting(true);
    setPaymentPhase('creating');
    setSubmitError('');
    try {
      const res = await api.retryPayment(failedState.order.id, failedState.order.customer_email);
      await openRazorpayModal(res.order, res.razorpay);
    } catch (err) {
      setSubmitError(err.message || 'Could not initialize payment retry.');
      setPaymentPhase('');
      setSubmitting(false);
    }
  }

  // Order Confirmation Success Screen
  if (confirmedOrder) {
    const isCod = confirmedOrder.payment_method === 'COD';
    const paidRef = confirmedOrder.payments?.find(p => p.status === 'Paid')?.razorpay_payment_id;
    return (
      <div className="page narrow">
        <div className="panel confirmation kk-confirm-card">
          <div className="kk-confirm-icon">
            <Check size={36} />
          </div>
          <p className="eyebrow">{isCod ? 'CASH ON DELIVERY CONFIRMED' : 'PAYMENT VERIFIED & CONFIRMED'}</p>
          <h1>A little thank you, {confirmedOrder.customer_name.split(' ')[0]}!</h1>
          <p className="muted">
            Your KuttyKoodu order <strong>{confirmedOrder.id}</strong> is confirmed and being lovingly prepared.
          </p>

          <div className="kk-confirm-meta">
            <div><span>Order ID</span><strong>{confirmedOrder.id}</strong></div>
            <div><span>Payment Method</span><strong>{isCod ? 'Cash on Delivery' : 'Online (Razorpay)'}</strong></div>
            <div><span>Payment Status</span><strong className={isCod ? 'kk-amber-text' : 'kk-green-text'}>{confirmedOrder.payment_status}</strong></div>
            <div><span>Order Status</span><strong>{confirmedOrder.order_status}</strong></div>
            {paidRef && <div><span>Payment ID</span><strong style={{ fontFamily: 'monospace', fontSize: '0.84rem' }}>{paidRef}</strong></div>}
            <div><span>{isCod ? 'Payable on Delivery' : 'Amount Paid'}</span><strong>{money(confirmedOrder.total_amount)}</strong></div>
          </div>

          <div className="kk-confirm-items">
            {(confirmedOrder.items || []).map(it => (
              <div className="kk-confirm-item-row" key={it.id}>
                <Photo imageKey={it.product_image} alt={it.product_name} />
                <div>
                  <strong>{it.product_name}</strong>
                  <small>{it.size ? `Size ${it.size} · ` : ''}Qty {it.quantity} × {money(it.unit_price)}</small>
                </div>
                <strong>{money(it.line_total)}</strong>
              </div>
            ))}
          </div>

          <p className="muted" style={{ fontSize: '0.88rem', textAlign: 'left', width: '100%' }}>
            <strong>Delivering to:</strong> {confirmedOrder.address.full_name} ({confirmedOrder.address.mobile}),{' '}
            {confirmedOrder.address.apartment}, {confirmedOrder.address.street},{' '}
            {confirmedOrder.address.landmark ? `${confirmedOrder.address.landmark}, ` : ''}
            {confirmedOrder.address.city}, {confirmedOrder.address.state} - {confirmedOrder.address.pincode}
          </p>

          <div className="button-row" style={{ justifyContent: 'center', marginTop: '10px' }}>
            <Link className="button" to="/profile">Track My Order</Link>
            <Link className="button secondary" to="/shop">Continue Shopping</Link>
          </div>
        </div>
      </div>
    );
  }

  // Payment Failed / Cancelled Screen with Retry
  if (failedState) {
    return (
      <div className="page narrow">
        <div className="panel confirmation kk-confirm-card kk-failed-card">
          <div className="kk-confirm-icon failed">
            <XCircle size={36} />
          </div>
          <p className="eyebrow">{failedState.cancelled ? 'PAYMENT CANCELLED' : 'PAYMENT UNSUCCESSFUL'}</p>
          <h1>{failedState.cancelled ? 'Payment was paused' : 'We couldn’t confirm your payment'}</h1>
          <p className="muted">{failedState.reason}</p>

          <div className="kk-confirm-meta">
            <div><span>Order ID</span><strong>{failedState.order.id}</strong></div>
            <div><span>Total Payable</span><strong>{money(failedState.order.total_amount)}</strong></div>
            <div><span>Payment Status</span><strong className="kk-red-text">{failedState.order.payment_status || 'Pending'}</strong></div>
          </div>

          {submitError && <div className="kk-error-banner" role="alert">{submitError}</div>}

          <div className="button-row" style={{ justifyContent: 'center' }}>
            <button className="button" disabled={submitting} onClick={handleRetryFailedOrder}>
              {submitting ? <Loader2 size={16} className="kk-spin" /> : <RotateCcw size={16} />}
              Retry Online Payment
            </button>
            <button
              className="button secondary"
              onClick={() => {
                setFailedState(null);
                setPaymentMethod('COD');
              }}
            >
              Switch to Checkout / COD
            </button>
            <Link className="text-link" to="/profile">View in My Orders</Link>
          </div>
        </div>
      </div>
    );
  }

  // Summary numbers (authoritative backend quote preferred)
  const displayMrp = quote ? quote.mrp_subtotal : localMrp;
  const displaySubtotal = quote ? quote.subtotal : localSub;
  const displaySavings = quote ? quote.product_savings : Math.max(0, localMrp - localSub);
  const displayCouponDiscount = quote ? quote.coupon_discount : 0;
  const displayDelivery = quote ? quote.delivery_charge : localDel;
  const displayTotal = quote ? quote.total_amount : localSub + localDel;
  const freeThreshold = quote ? quote.free_delivery_threshold : 999;
  const codInfo = quote?.cod || { eligible: true, max_order_value: 5000 };
  const rzpEnabled = quote ? quote.razorpay_enabled : true;

  return (
    <div className="page">
      <div className="page-heading">
        <p className="eyebrow">A FEW LITTLE THINGS, A LOT OF LOVE</p>
        <h1>{checkout ? 'Secure Checkout' : 'Your shopping bag'}</h1>
        <p>
          {checkout
            ? 'Review your delivery details and choose Online Payment (Razorpay Test Mode) or Cash on Delivery.'
            : 'Thoughtful essentials, ready for your next chapter.'}
        </p>
      </div>

      {!lines.length ? (
        <div className="empty">
          <ShoppingBag size={36} style={{ marginBottom: '8px', opacity: 0.7 }} />
          <h2>Your bag is waiting for a little love.</h2>
          <Link className="button" to="/shop">Explore essentials</Link>
        </div>
      ) : (
        <div className="cart-layout kk-checkout-grid">
          <div className="kk-checkout-main">
            {checkout ? (
              <form id="checkout-form" onSubmit={handleCheckoutSubmit} noValidate>
                {/* 1. Saved Address Picker */}
                {savedAddresses.length > 0 && (
                  <div className="panel kk-section-card">
                    <h3><MapPin size={18} /> Choose a Saved Address</h3>
                    <div className="kk-saved-addr-row">
                      {savedAddresses.map(a => (
                        <button
                          type="button"
                          key={a.id}
                          className={`kk-saved-addr-chip ${address.apartment === a.apartment && address.pincode === a.pincode ? 'active' : ''}`}
                          onClick={() => applySavedAddress(a)}
                        >
                          <strong>{a.label}</strong>
                          <span>{a.apartment}, {a.city} - {a.pincode}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 2. Customer & Delivery Address Form */}
                <div className="panel form kk-section-card">
                  <div className="kk-card-title-row">
                    <h3>Customer &amp; Delivery Details</h3>
                    {!authUser && (
                      <Link className="text-link" to="/login">Sign in for saved addresses</Link>
                    )}
                  </div>

                  <label>
                    Full Name *
                    <input
                      required
                      name="full_name"
                      autoComplete="name"
                      placeholder="e.g. Priya Sharma"
                      value={address.full_name}
                      onChange={e => setAddress({ ...address, full_name: e.target.value })}
                    />
                    {fieldErrors.full_name && <small className="kk-field-err">{fieldErrors.full_name}</small>}
                  </label>

                  <div className="two-fields">
                    <label>
                      Mobile Number *
                      <input
                        required
                        type="tel"
                        inputMode="numeric"
                        maxLength="10"
                        autoComplete="tel"
                        placeholder="10-digit Indian mobile"
                        value={address.mobile}
                        onChange={e => setAddress({ ...address, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                      />
                      {fieldErrors.mobile && <small className="kk-field-err">{fieldErrors.mobile}</small>}
                    </label>
                    <label>
                      Email Address *
                      <input
                        required
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={address.email}
                        onChange={e => setAddress({ ...address, email: e.target.value })}
                      />
                      {fieldErrors.email && <small className="kk-field-err">{fieldErrors.email}</small>}
                    </label>
                  </div>

                  <label>
                    House / Apartment / Flat *
                    <input
                      required
                      name="apartment"
                      placeholder="e.g. Flat 4B, Nest Residency"
                      value={address.apartment}
                      onChange={e => setAddress({ ...address, apartment: e.target.value })}
                    />
                    {fieldErrors.apartment && <small className="kk-field-err">{fieldErrors.apartment}</small>}
                  </label>

                  <label>
                    Street Address / Area *
                    <input
                      required
                      name="street"
                      autoComplete="street-address"
                      placeholder="e.g. 12 Anna Nagar Main Road"
                      value={address.street}
                      onChange={e => setAddress({ ...address, street: e.target.value })}
                    />
                    {fieldErrors.street && <small className="kk-field-err">{fieldErrors.street}</small>}
                  </label>

                  <div className="two-fields">
                    <label>
                      Landmark (Optional)
                      <input
                        name="landmark"
                        placeholder="e.g. Near Tower Park"
                        value={address.landmark}
                        onChange={e => setAddress({ ...address, landmark: e.target.value })}
                      />
                    </label>
                    <label>
                      PIN Code *
                      <input
                        required
                        name="pincode"
                        inputMode="numeric"
                        maxLength="6"
                        autoComplete="postal-code"
                        placeholder="6-digit PIN code"
                        value={address.pincode}
                        onChange={e => setAddress({ ...address, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                      />
                      {fieldErrors.pincode && <small className="kk-field-err">{fieldErrors.pincode}</small>}
                    </label>
                  </div>

                  <div className="two-fields">
                    <label>
                      City *
                      <input
                        required
                        name="city"
                        autoComplete="address-level2"
                        placeholder="e.g. Chennai"
                        value={address.city}
                        onChange={e => setAddress({ ...address, city: e.target.value })}
                      />
                      {fieldErrors.city && <small className="kk-field-err">{fieldErrors.city}</small>}
                    </label>
                    <label>
                      State *
                      <input
                        required
                        name="state"
                        list="kk-indian-states"
                        placeholder="Select or enter state"
                        value={address.state}
                        onChange={e => setAddress({ ...address, state: e.target.value })}
                      />
                      <datalist id="kk-indian-states">
                        {INDIAN_STATES.map(s => <option key={s} value={s} />)}
                      </datalist>
                      {fieldErrors.state && <small className="kk-field-err">{fieldErrors.state}</small>}
                    </label>
                  </div>

                  <label>
                    Delivery Notes (Optional)
                    <input
                      name="notes"
                      maxLength="400"
                      placeholder="e.g. Call before arriving, gift wrap note"
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                    />
                  </label>

                  {authUser && (
                    <label className="checkbox-row">
                      <input type="checkbox" checked={saveAddress} onChange={e => setSaveAddress(e.target.checked)} />
                      Save this delivery address to my account
                    </label>
                  )}
                </div>

                {/* 3. Payment Method Selection */}
                <div className="panel kk-section-card">
                  <h3>Choose Payment Method</h3>
                  <div className="kk-pay-options">
                    <label className={`kk-pay-option ${paymentMethod === 'RAZORPAY' ? 'selected' : ''} ${!rzpEnabled ? 'disabled' : ''}`}>
                      <input
                        type="radio"
                        name="payment_method"
                        value="RAZORPAY"
                        checked={paymentMethod === 'RAZORPAY'}
                        onChange={() => setPaymentMethod('RAZORPAY')}
                      />
                      <div className="kk-pay-option-icon online"><CreditCard size={20} /></div>
                      <div className="kk-pay-option-body">
                        <div className="kk-pay-title-line">
                          <strong>Online Payment (Razorpay)</strong>
                          <span className="kk-test-pill">Test Mode</span>
                        </div>
                        <small>
                          {rzpEnabled
                            ? 'Pay securely using UPI, Cards, NetBanking, or Wallets via Razorpay.'
                            : 'Razorpay keys not configured yet in backend/.env — add rzp_test_* keys to enable or use COD below.'}
                        </small>
                      </div>
                    </label>

                    <label className={`kk-pay-option ${paymentMethod === 'COD' ? 'selected' : ''} ${!codInfo.eligible ? 'disabled' : ''}`}>
                      <input
                        type="radio"
                        name="payment_method"
                        value="COD"
                        disabled={!codInfo.eligible}
                        checked={paymentMethod === 'COD'}
                        onChange={() => setPaymentMethod('COD')}
                      />
                      <div className="kk-pay-option-icon cod"><Banknote size={20} /></div>
                      <div className="kk-pay-option-body">
                        <div className="kk-pay-title-line">
                          <strong>Cash on Delivery (COD)</strong>
                          {codInfo.eligible && <span className="kk-cod-pill">Available</span>}
                        </div>
                        <small>
                          {codInfo.eligible
                            ? `Pay in cash or UPI when your parcel arrives (up to ${money(codInfo.max_order_value)}).`
                            : codInfo.reason || 'COD is unavailable for this order.'}
                        </small>
                      </div>
                    </label>
                  </div>

                  {submitError && (
                    <div className="kk-error-banner" role="alert" style={{ marginTop: '14px' }}>
                      <AlertCircle size={16} /> <span>{submitError}</span>
                    </div>
                  )}
                </div>

                {/* 4. Order Items Review */}
                <div className="panel checkout-products kk-section-card">
                  <div className="kk-card-title-row">
                    <h3>Review Items ({lines.reduce((s, x) => s + x.qty, 0)})</h3>
                    <Link className="text-link" to="/cart">Edit bag</Link>
                  </div>
                  <div className="kk-confirm-items">
                    {lines.map(x => (
                      <div className="kk-confirm-item-row" key={x.id + x.size}>
                        <Photo imageKey={x.p.imageKey} alt={x.p.name} />
                        <div>
                          <strong>{x.p.name}</strong>
                          <small>
                            {x.size ? `Size ${x.size} · ` : ''}Qty {x.qty} × {money(x.p.price)}
                          </small>
                        </div>
                        <strong>{money(x.p.price * x.qty)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </form>
            ) : (
              /* Shopping Bag Line Items */
              <div className="kk-bag-list">
                {lines.map(x => (
                  <div className="cart-item" key={x.id + x.size}>
                    <Link to={'/product/' + x.id}><Photo imageKey={x.p.imageKey} alt={x.p.name} /></Link>
                    <div>
                      <Link className="product-title" to={'/product/' + x.id}>{x.p.name}</Link>
                      <p className="muted">
                        {x.size ? `Size ${x.size}` : x.p.reusable ? 'Reusable favourite' : 'Everyday essential'}
                        {typeof x.p.available_stock === 'number' && x.p.available_stock <= 8 && x.p.available_stock > 0 && (
                          <span className="kk-low-stock-tag"> · Only {x.p.available_stock} left</span>
                        )}
                      </p>
                      <div className="qty">
                        <button aria-label={'Decrease ' + x.p.name} disabled={x.qty === 1} onClick={() => quantity(x.id, x.size, x.qty - 1)}>
                          <Minus size={14} />
                        </button>
                        <span>{x.qty}</span>
                        <button aria-label={'Increase ' + x.p.name} disabled={x.qty === 99} onClick={() => quantity(x.id, x.size, x.qty + 1)}>
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="cart-price">
                      <strong>{money(x.p.price * x.qty)}</strong>
                      {x.p.original > x.p.price && <small className="kk-strike">{money(x.p.original * x.qty)}</small>}
                      <button className="icon-button" aria-label={'Remove ' + x.p.name} onClick={() => removeLine(x.id, x.size)}>
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Order Summary Sidebar */}
          <aside className="panel summary kk-summary-card">
            <h2>Order Summary</h2>

            {/* Coupon Box on Checkout */}
            {checkout && (
              <div className="kk-coupon-box">
                <div className="kk-coupon-row">
                  <input
                    placeholder="Coupon code (e.g. NESTLOVE)"
                    value={couponInput}
                    onChange={e => setCouponInput(e.target.value.toUpperCase())}
                    aria-label="Coupon code"
                  />
                  <button
                    type="button"
                    className="button secondary small-btn"
                    onClick={() => handleApplyCoupon()}
                  >
                    Apply
                  </button>
                </div>
                {quote?.coupon_code && (
                  <p className="kk-coupon-ok">
                    <Tag size={13} /> <strong>{quote.coupon_code}</strong>: {quote.coupon_message || 'Applied!'}
                    <button type="button" className="kk-coupon-clear" onClick={() => handleApplyCoupon('')}>Remove</button>
                  </p>
                )}
                {quote?.coupon_error && <p className="kk-coupon-err">{quote.coupon_error}</p>}
                {availableCoupons.length > 0 && !quote?.coupon_code && (
                  <div className="kk-coupon-chips">
                    {availableCoupons.slice(0, 3).map(c => (
                      <button
                        key={c.code}
                        type="button"
                        className="kk-coupon-chip"
                        onClick={() => handleApplyCoupon(c.code)}
                        title={c.description}
                      >
                        {c.code}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {quoteError && (
              <div className="kk-error-banner" style={{ marginBottom: '10px', fontSize: '0.84rem' }}>
                <AlertCircle size={15} /> <span>{quoteError}</span>
              </div>
            )}

            <div><span>Bag MRP</span><span>{money(displayMrp)}</span></div>
            {displaySavings > 0 && (
              <div className="kk-saving-row"><span>Product Savings</span><span>−{money(displaySavings)}</span></div>
            )}
            <div><span>Subtotal</span><span>{money(displaySubtotal)}</span></div>
            {displayCouponDiscount > 0 && (
              <div className="kk-saving-row">
                <span>Coupon ({quote?.coupon_code})</span>
                <span>−{money(displayCouponDiscount)}</span>
              </div>
            )}
            <div>
              <span>Delivery</span>
              <span>{displayDelivery ? money(displayDelivery) : 'Free'}</span>
            </div>
            <div className="total">
              <strong>Final Payable</strong>
              <strong>{quoteLoading ? '…' : money(displayTotal)}</strong>
            </div>

            {checkout ? (
              <button
                className="button kk-place-btn"
                form="checkout-form"
                type="submit"
                disabled={submitting || quoteLoading || (paymentMethod === 'COD' && !codInfo.eligible)}
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="kk-spin" />
                    {paymentPhase === 'verifying' ? 'Verifying Payment…' : 'Preparing Order…'}
                  </>
                ) : paymentMethod === 'COD' ? (
                  `Place COD Order · ${money(displayTotal)}`
                ) : (
                  `Pay Securely · ${money(displayTotal)}`
                )}
              </button>
            ) : (
              <Link className="button" to="/checkout">Proceed to Checkout</Link>
            )}

            <p className="kk-free-ship-note">
              <Truck size={14} style={{ verticalAlign: '-2px', marginRight: '5px' }} />
              {displaySubtotal < freeThreshold
                ? `Add ${money(freeThreshold - displaySubtotal)} more for free delivery.`
                : 'Your order qualifies for free delivery!'}
            </p>

            <small className="kk-trust-note">
              <ShieldCheck size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
              {backendOnline
                ? 'Prices & stock verified by KuttyKoodu FastAPI server.'
                : 'Connect FastAPI backend to complete live checkout.'}
            </small>
          </aside>
        </div>
      )}
    </div>
  );
}
