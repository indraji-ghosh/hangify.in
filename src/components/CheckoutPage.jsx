import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  Lock,
  Minus,
  Plus,
  Printer,
  ShieldCheck,
  Smartphone,
  Tag,
  Trash2,
  Truck,
  Undo2,
  X,
  Zap,
} from 'lucide-react';
import HangifyLogo from './HangifyLogo.jsx';
import { FREE_SHIPPING_THRESHOLD } from '../data/storeData.js';
import { api } from '../api.js';
import { openMagicCheckout } from '../utils/magicCheckout.js';

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

const PAYMENT_OPTIONS = [
  {
    id: 'COD',
    title: 'Cash on Delivery (COD)',
    subtitle: 'Pay cash or UPI at your doorstep',
    feeLabel: '+₹49 fee',
    icon: Banknote,
  },
  {
    id: 'UPI',
    title: 'UPI / QR',
    subtitle: 'GPay, PhonePe, Paytm (Demo)',
    feeLabel: 'No fee',
    icon: Smartphone,
  },
  {
    id: 'Card',
    title: 'Credit / Debit Card',
    subtitle: 'Visa, Mastercard, RuPay (Demo)',
    feeLabel: 'No fee',
    icon: CreditCard,
  },
];

export default function CheckoutPage({
  items,
  onBack,
  onUpdateQty,
  onRemove,
  onClearCart,
  onOrderCreated,
}) {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    line1: '',
    landmark: '',
    city: '',
    state: 'Maharashtra',
    pincode: '',
    notes: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [promoInput, setPromoInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [promoError, setPromoError] = useState('');
  const [checkingPromo, setCheckingPromo] = useState(false);

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [confirmedAddress, setConfirmedAddress] = useState(null);
  const [magicStatus, setMagicStatus] = useState({ configured: false, loaded: false });
  const [magicBusy, setMagicBusy] = useState(false);

  useEffect(() => {
    api
      .magicStatus()
      .then((res) => setMagicStatus({ ...res, loaded: true }))
      .catch(() => setMagicStatus({ configured: false, loaded: true }));
  }, []);

  const handleMagicCheckout = async () => {
    if (items.length === 0) return;
    setSubmitError('');
    setMagicBusy(true);
    await openMagicCheckout({
      items,
      customer: {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      },
      notes: form.notes.trim(),
      promoCode: appliedCoupon?.code || '',
      onSuccess: (order) => {
        setMagicBusy(false);
        setConfirmedOrder(order);
        onOrderCreated?.(order);
        onClearCart();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      onError: (msg) => {
        setMagicBusy(false);
        setSubmitError(msg);
      },
      onDismiss: () => {
        setMagicBusy(false);
      },
    });
  };

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discount = appliedCoupon?.discount || 0;
  const freeByTotal = subtotal === 0 || subtotal > FREE_SHIPPING_THRESHOLD;
  const shipping = freeByTotal || appliedCoupon?.freeShipping ? 0 : 79;
  const codCharge = paymentMethod === 'COD' && items.length > 0 ? 49 : 0;
  const grandTotal = Math.max(0, subtotal - discount + shipping + codCharge);
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD + 1 - subtotal);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleApplyPromo = async (e) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    setCheckingPromo(true);
    setPromoError('');
    try {
      const res = await api.validateCoupon(code, subtotal);
      setAppliedCoupon({
        code: res.code,
        discount: res.discount || 0,
        freeShipping: !!res.freeShipping,
      });
    } catch (err) {
      setAppliedCoupon(null);
      setPromoError(err.message || 'Invalid coupon code');
    } finally {
      setCheckingPromo(false);
    }
  };

  const validate = () => {
    const next = {};
    const digitsPhone = form.phone.replace(/\D/g, '');
    const digitsPin = form.pincode.replace(/\D/g, '');

    if (!form.name.trim()) next.name = 'Enter your full name';
    if (digitsPhone.length < 10) next.phone = 'Enter a valid 10-digit mobile number';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address';
    }
    if (!form.line1.trim()) next.line1 = 'Enter house no., building, and street';
    if (!form.city.trim()) next.city = 'Enter your city';
    if (digitsPin.length !== 6) next.pincode = 'Enter a 6-digit PIN code';

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (items.length === 0 || !validate()) return;
    setSubmitting(true);
    setSubmitError('');

    const fullLine1 = form.landmark.trim()
      ? `${form.line1.trim()}, Near ${form.landmark.trim()}`
      : form.line1.trim();

    const shippingAddress = {
      line1: fullLine1,
      city: form.city.trim(),
      state: form.state,
      pincode: form.pincode.replace(/\D/g, '').slice(0, 6),
      country: 'India',
    };

    try {
      const res = await api.createOrder({
        items: items.map((i) => ({
          productId: i.id,
          id: i.id,
          title: i.title,
          image: i.image,
          unitPrice: i.price,
          qty: i.qty,
          frameFinish: i.frameFinish || 'Matte Black',
        })),
        customer: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
        },
        shippingAddress,
        notes: form.notes.trim(),
        paymentMethod,
        promoCode: appliedCoupon?.code || '',
        source: 'Website',
        isGuest: false,
      });

      setConfirmedAddress({ name: form.name.trim(), phone: form.phone.trim(), ...shippingAddress });
      setConfirmedOrder(res.data);
      onOrderCreated?.(res.data);
      onClearCart();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(err.message || 'Could not place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Minimal Distraction-Free Top Bar
  const topBar = (
    <header className="co-header">
      <div className="container co-header-inner">
        <button type="button" className="co-back-btn" onClick={onBack}>
          <ArrowLeft size={16} />
          <span>Shop</span>
        </button>

        <button
          type="button"
          className="brand-logo co-logo-btn"
          onClick={onBack}
          aria-label="Hangify Home"
        >
          <HangifyLogo theme="light" />
        </button>

        <div className="co-secure-tag">
          <Lock size={13} />
          <span>Secure</span>
        </div>
      </div>
    </header>
  );

  // Order Confirmation State
  if (confirmedOrder) {
    const isCod = confirmedOrder.payment.method === 'COD';
    return (
      <div className="co-shell">
        {topBar}
        <main className="co-main">
          <div className="co-confirm-card">
            <div className="co-confirm-icon">
              <CheckCircle2 size={38} strokeWidth={2.2} />
            </div>
            <h1 className="comic-title co-confirm-title">ORDER CONFIRMED</h1>
            <p className="co-confirm-sub">
              {isCod
                ? `Thank you! Please keep ₹${confirmedOrder.payment.finalAmount} ready on delivery.`
                : `Thank you! Your order has been placed and saved.`}
            </p>

            <div className="co-confirm-meta">
              <div>
                <span>Order ID</span>
                <strong>{confirmedOrder.id}</strong>
              </div>
              <div>
                <span>Payment</span>
                <strong>
                  {isCod ? 'Cash on Delivery' : confirmedOrder.payment.method}
                </strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{confirmedOrder.status}</strong>
              </div>
              <div>
                <span>Total</span>
                <strong>₹{confirmedOrder.payment.finalAmount}</strong>
              </div>
            </div>

            {confirmedAddress && (
              <div className="co-confirm-box">
                <h3>Delivering To</h3>
                <p>
                  <strong>{confirmedAddress.name}</strong> · {confirmedAddress.phone}
                  <br />
                  {confirmedAddress.line1}
                  <br />
                  {confirmedAddress.city}, {confirmedAddress.state} – {confirmedAddress.pincode}
                </p>
              </div>
            )}

            <div className="co-confirm-box">
              <h3>Items ({confirmedOrder.items.reduce((s, i) => s + i.qty, 0)})</h3>
              <div className="co-confirm-items">
                {confirmedOrder.items.map((item, idx) => (
                  <div className="co-confirm-item" key={`${item.productId}-${idx}`}>
                    <img src={item.image} alt={item.title} />
                    <div>
                      <strong>{item.title}</strong>
                      <span>Qty {item.qty} · Matte Black A4</span>
                    </div>
                    <strong>₹{item.unitPrice * item.qty}</strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="co-confirm-note">
              <Truck size={15} />
              <span>Dispatched within 24–48 hours with tracking updates.</span>
            </div>

            <div className="co-confirm-actions">
              <button type="button" className="btn-comic" onClick={onBack}>
                Continue Shopping
              </button>
              <button
                type="button"
                className="btn-ghost-dark"
                onClick={() => window.print()}
              >
                <Printer size={14} /> Print Receipt
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Empty Cart Guard
  if (items.length === 0) {
    return (
      <div className="co-shell">
        {topBar}
        <main className="co-main">
          <div className="co-empty-card">
            <h1 className="comic-title" style={{ fontSize: 32, margin: '0 0 6px' }}>
              YOUR BAG IS EMPTY
            </h1>
            <p>Add an A4 matte-black framed poster before checking out.</p>
            <button type="button" className="btn-comic" onClick={onBack}>
              Browse Posters
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="co-shell">
      {topBar}

      <main className="container co-grid">
        {/* LEFT COLUMN: Clean Minimal Form */}
        <form id="hangify-page-checkout" className="co-form-col" onSubmit={handleSubmit} noValidate>
          <div className="co-section-head">
            <h1 className="comic-title co-page-title">CHECKOUT</h1>
            <span className="co-cod-pill">COD Available</span>
          </div>

          {/* Razorpay Magic Checkout Express Bar */}
          <section className="co-card" style={{ background: '#fff9e6' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <h2 style={{ margin: '0 0 2px', fontSize: 14.5, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Zap size={15} fill="#ffc71f" color="#111111" />
                  Razorpay Magic Checkout
                </h2>
                <p style={{ margin: 0, fontSize: 12, color: '#5a554c', fontWeight: 600 }}>
                  {magicStatus.configured
                    ? '1-click address prefill, coupons, UPI, Cards & COD inside Razorpay.'
                    : 'Integration ready — add RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET to server/.env to enable live 1-click checkout.'}
                </p>
              </div>
              <button
                type="button"
                className="btn-comic"
                disabled={magicBusy || !magicStatus.configured}
                onClick={handleMagicCheckout}
                style={{ opacity: magicStatus.configured ? 1 : 0.6 }}
              >
                <Zap size={14} />
                {magicBusy
                  ? 'Opening...'
                  : magicStatus.configured
                  ? `1-Click Checkout · ₹${grandTotal}`
                  : 'Awaiting Keys'}
              </button>
            </div>
          </section>

          {/* 1. Contact */}
          <section className="co-card">
            <h2 className="co-card-title">
              <span className="co-step-num">1</span> Contact Details
            </h2>

            <div className="co-fields">
              <label className="co-field">
                <span>Full Name *</span>
                <input
                  type="text"
                  autoComplete="name"
                  placeholder="Aarav Mehta"
                  value={form.name}
                  onChange={(e) => setField('name', e.target.value)}
                  className={errors.name ? 'has-error' : ''}
                />
                {errors.name && <em className="co-err">{errors.name}</em>}
              </label>

              <div className="co-row-2">
                <label className="co-field">
                  <span>Mobile Number *</span>
                  <input
                    type="tel"
                    autoComplete="tel"
                    inputMode="numeric"
                    maxLength={14}
                    placeholder="98201 11223"
                    value={form.phone}
                    onChange={(e) => setField('phone', e.target.value)}
                    className={errors.phone ? 'has-error' : ''}
                  />
                  {errors.phone && <em className="co-err">{errors.phone}</em>}
                </label>

                <label className="co-field">
                  <span>Email Address *</span>
                  <input
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) => setField('email', e.target.value)}
                    className={errors.email ? 'has-error' : ''}
                  />
                  {errors.email && <em className="co-err">{errors.email}</em>}
                </label>
              </div>
            </div>
          </section>

          {/* 2. Delivery Address */}
          <section className="co-card">
            <h2 className="co-card-title">
              <span className="co-step-num">2</span> Delivery Address
            </h2>

            <div className="co-fields">
              <label className="co-field">
                <span>Flat / House No., Building &amp; Street *</span>
                <input
                  type="text"
                  autoComplete="street-address"
                  placeholder="402, Palm Residency, MG Road"
                  value={form.line1}
                  onChange={(e) => setField('line1', e.target.value)}
                  className={errors.line1 ? 'has-error' : ''}
                />
                {errors.line1 && <em className="co-err">{errors.line1}</em>}
              </label>

              <label className="co-field">
                <span>Landmark (Optional)</span>
                <input
                  type="text"
                  placeholder="Opposite City Mall"
                  value={form.landmark}
                  onChange={(e) => setField('landmark', e.target.value)}
                />
              </label>

              <div className="co-row-3">
                <label className="co-field">
                  <span>City *</span>
                  <input
                    type="text"
                    autoComplete="address-level2"
                    placeholder="Mumbai"
                    value={form.city}
                    onChange={(e) => setField('city', e.target.value)}
                    className={errors.city ? 'has-error' : ''}
                  />
                  {errors.city && <em className="co-err">{errors.city}</em>}
                </label>

                <label className="co-field">
                  <span>State *</span>
                  <select
                    value={form.state}
                    onChange={(e) => setField('state', e.target.value)}
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="co-field">
                  <span>PIN Code *</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={6}
                    placeholder="400050"
                    value={form.pincode}
                    onChange={(e) => setField('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className={errors.pincode ? 'has-error' : ''}
                  />
                  {errors.pincode && <em className="co-err">{errors.pincode}</em>}
                </label>
              </div>

              <label className="co-field">
                <span>Delivery Note (Optional)</span>
                <input
                  type="text"
                  placeholder="e.g. Call before delivery"
                  value={form.notes}
                  onChange={(e) => setField('notes', e.target.value)}
                />
              </label>
            </div>
          </section>

          {/* 3. Payment Method */}
          <section className="co-card">
            <h2 className="co-card-title">
              <span className="co-step-num">3</span> Payment Method
            </h2>

            <div className="co-pay-list" role="radiogroup" aria-label="Payment method">
              {PAYMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`co-pay-option ${active ? 'active' : ''}`}
                    onClick={() => setPaymentMethod(opt.id)}
                  >
                    <span className={`co-radio ${active ? 'checked' : ''}`} />
                    <span className="co-pay-icon">
                      <Icon size={17} strokeWidth={2.1} />
                    </span>
                    <span className="co-pay-text">
                      <strong>{opt.title}</strong>
                      <small>{opt.subtitle}</small>
                    </span>
                    <span className={`co-pay-fee ${opt.id === 'COD' ? 'cod' : ''}`}>
                      {opt.feeLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'COD' && (
              <div className="co-cod-info">
                <Banknote size={15} />
                <span>
                  Pay <strong>₹{grandTotal}</strong> in cash or UPI when your order arrives. No advance payment needed.
                </span>
              </div>
            )}
          </section>

          {submitError && (
            <div className="co-submit-err" role="alert">
              {submitError}
            </div>
          )}

          {/* Mobile Primary CTA */}
          <button
            type="submit"
            className="btn-comic btn-comic-rect co-mobile-cta"
            disabled={submitting}
          >
            {submitting
              ? 'Placing Order...'
              : paymentMethod === 'COD'
              ? `PLACE COD ORDER · ₹${grandTotal}`
              : `PLACE ORDER · ₹${grandTotal}`}
          </button>
        </form>

        {/* RIGHT COLUMN: Sticky Minimal Order Summary */}
        <aside className="co-summary-col" aria-label="Order summary">
          <div className="co-summary-card">
            <h2 className="co-summary-title">
              Order Summary <span>({items.reduce((s, i) => s + i.qty, 0)})</span>
            </h2>

            <div className="co-items">
              {items.map((item) => (
                <div className="co-item" key={item.cartKey}>
                  <img src={item.image} alt={item.title} />
                  <div className="co-item-info">
                    <strong>{item.title}</strong>
                    <span>{item.format || 'A4 Framed Poster'}</span>
                    <div className="co-item-actions">
                      <div className="qty-control co-qty">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.cartKey, item.qty - 1)}
                          aria-label="Decrease quantity"
                        >
                          <Minus size={11} />
                        </button>
                        <span>{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.cartKey, item.qty + 1)}
                          aria-label="Increase quantity"
                        >
                          <Plus size={11} />
                        </button>
                      </div>
                      <button
                        type="button"
                        className="co-rm-btn"
                        onClick={() => onRemove(item.cartKey)}
                        aria-label={`Remove ${item.title}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <div className="co-item-price">₹{item.price * item.qty}</div>
                </div>
              ))}
            </div>

            {/* Free Delivery Hint */}
            <div className={`co-ship-hint ${shipping === 0 ? 'unlocked' : ''}`}>
              <Truck size={14} />
              <span>
                {shipping === 0
                  ? 'FREE Delivery unlocked!'
                  : `Add ₹${remainingForFree} more for FREE Delivery above ₹${FREE_SHIPPING_THRESHOLD}`}
              </span>
            </div>

            {/* Minimal Promo Input */}
            <form className="co-promo" onSubmit={handleApplyPromo}>
              <div className="co-promo-input">
                <Tag size={13} color="#6b6356" />
                <input
                  type="text"
                  placeholder="Promo code (HANG10)"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                />
                {appliedCoupon && (
                  <button
                    type="button"
                    className="co-promo-clear"
                    aria-label="Remove coupon"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setPromoInput('');
                      setPromoError('');
                    }}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
              <button type="submit" className="co-promo-btn" disabled={checkingPromo}>
                {checkingPromo ? '...' : 'Apply'}
              </button>
            </form>
            {promoError && <p className="co-err" style={{ marginTop: -4, marginBottom: 8 }}>{promoError}</p>}
            {appliedCoupon && (
              <p className="co-promo-ok">
                {appliedCoupon.code} applied — saving ₹{discount}
              </p>
            )}

            {/* Breakdown */}
            <div className="co-totals">
              <div>
                <span>Subtotal</span>
                <strong>₹{subtotal}</strong>
              </div>
              {discount > 0 && (
                <div className="green">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <strong>−₹{discount}</strong>
                </div>
              )}
              <div>
                <span>Delivery</span>
                <strong className={shipping === 0 ? 'green' : ''}>
                  {shipping === 0 ? 'FREE' : `₹${shipping}`}
                </strong>
              </div>
              {codCharge > 0 && (
                <div>
                  <span>COD Handling Fee</span>
                  <strong>₹{codCharge}</strong>
                </div>
              )}
              <div className="co-grand">
                <span>Total Payable</span>
                <strong>₹{grandTotal}</strong>
              </div>
              <p className="co-tax-note">Inclusive of all taxes</p>
            </div>

            <button
              type="submit"
              form="hangify-page-checkout"
              className="btn-comic btn-comic-rect co-desktop-cta"
              disabled={submitting}
            >
              {submitting
                ? 'Placing Order...'
                : paymentMethod === 'COD'
                ? `PLACE COD ORDER · ₹${grandTotal}`
                : `PLACE ORDER · ₹${grandTotal}`}
            </button>

            <div className="co-trust-row">
              <span><ShieldCheck size={14} /> Safe Packing</span>
              <span><Undo2 size={14} /> 7-Day Returns</span>
              <span><Truck size={14} /> Pan-India</span>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
