import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Lock,
  Minus,
  Plus,
  Printer,
  ShieldCheck,
  Tag,
  Trash2,
  Truck,
  Undo2,
  Zap,
} from 'lucide-react';
import HangifyLogo from './HangifyLogo.jsx';
import { FREE_SHIPPING_THRESHOLD } from '../data/storeData.js';
import { api } from '../api.js';
import { openMagicCheckout } from '../utils/magicCheckout.js';

export default function CheckoutPage({
  items,
  onBack,
  onUpdateQty,
  onRemove,
  onClearCart,
  onOrderCreated,
}) {
  const [magicStatus, setMagicStatus] = useState({ configured: false, loaded: false });
  const [magicBusy, setMagicBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const freeByTotal = subtotal === 0 || subtotal > FREE_SHIPPING_THRESHOLD;
  const shipping = freeByTotal ? 0 : 79;
  const grandTotal = subtotal + shipping;
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD + 1 - subtotal);

  useEffect(() => {
    api
      .magicStatus()
      .then((res) => setMagicStatus({ ...res, loaded: true }))
      .catch((err) => {
        setMagicStatus({ configured: false, loaded: true });
        setError(err.message || 'Unable to check checkout status.');
      });
  }, []);

  const handleLaunchMagic = async () => {
    if (items.length === 0 || magicBusy) return;
    setError('');
    setMagicBusy(true);
    await openMagicCheckout({
      items,
      onSuccess: (order) => {
        setMagicBusy(false);
        setConfirmedOrder(order);
        onOrderCreated?.(order);
        onClearCart();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      onError: (msg) => {
        setMagicBusy(false);
        setError(msg);
      },
      onDismiss: () => {
        setMagicBusy(false);
      },
    });
  };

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
    const isCod = confirmedOrder.payment?.method === 'COD';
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
                : 'Thank you! Your Razorpay payment is verified and your order is confirmed.'}
            </p>

            <div className="co-confirm-meta">
              <div>
                <span>Order ID</span>
                <strong>{confirmedOrder.id}</strong>
              </div>
              <div>
                <span>Payment</span>
                <strong>{isCod ? 'COD' : confirmedOrder.payment?.method || 'Prepaid'}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{confirmedOrder.status}</strong>
              </div>
              <div>
                <span>Total</span>
                <strong>₹{confirmedOrder.payment?.finalAmount}</strong>
              </div>
            </div>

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

  // Empty Bag Guard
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
        {/* LEFT: Magic Checkout Express Launch Only */}
        <section className="co-form-col">
          <div className="co-section-head">
            <h1 className="comic-title co-page-title">CHECKOUT</h1>
            <span className="co-cod-pill">Razorpay Magic</span>
          </div>

          <div className="co-card" style={{ padding: 26 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <span
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: '#ffc71f',
                  border: '2px solid #161616',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 0 #161616',
                  flexShrink: 0,
                }}
              >
                <Zap size={20} fill="#111111" color="#111111" />
              </span>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                  1-Click Magic Checkout
                </h2>
                <p style={{ margin: 0, fontSize: 12.5, color: '#5a554c', fontWeight: 600 }}>
                  Powered by Razorpay · Fastest way to complete your order
                </p>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                margin: '18px 0 22px',
                padding: '14px 16px',
                background: '#fcfaf6',
                border: '1.5px solid #e6dfd1',
                borderRadius: 13,
                fontSize: 13,
                fontWeight: 600,
                color: '#3d3932',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <Truck size={16} />
                <span>Saved delivery address autofill via quick OTP</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <Tag size={16} />
                <span>Apply Hangify promo codes directly inside checkout</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <Banknote size={16} />
                <span>Pay with UPI, Cards, Netbanking, or COD (+₹49)</span>
              </div>
            </div>

            {error && (
              <div className="co-submit-err" role="alert" style={{ marginBottom: 14 }}>
                {error}
              </div>
            )}

            <button
              type="button"
              className="btn-comic btn-comic-rect"
              style={{ width: '100%', padding: 15, fontSize: 14.5 }}
              disabled={magicBusy || !magicStatus.loaded || !magicStatus.configured}
              onClick={handleLaunchMagic}
            >
              <Zap size={16} fill="#111111" />
              {!magicStatus.loaded
                ? 'Preparing Magic Checkout...'
                : magicBusy
                ? 'Opening Razorpay Magic Checkout...'
                : magicStatus.configured
                ? `PROCEED WITH MAGIC CHECKOUT · ₹${grandTotal}`
                : 'Add Razorpay Keys to Enable'}
            </button>

            {magicStatus.loaded && !magicStatus.configured && (
              <p style={{ margin: '12px 0 0', fontSize: 12, color: '#92400e', fontWeight: 700, textAlign: 'center' }}>
                Add RAZORPAY_KEY_ID &amp; RAZORPAY_KEY_SECRET in backend environment variables to activate checkout.
              </p>
            )}

            <div className="co-trust-row" style={{ marginTop: 18, justifyContent: 'center', gap: 18, flexWrap: 'wrap' }}>
              <span><Lock size={13} /> 256-bit SSL</span>
              <span><ShieldCheck size={13} /> Safe Packing</span>
              <span><Undo2 size={13} /> 7-Day Returns</span>
            </div>
          </div>
        </section>

        {/* RIGHT: Clean Sticky Bag Summary */}
        <aside className="co-summary-col" aria-label="Order summary">
          <div className="co-summary-card">
            <h2 className="co-summary-title">
              Your Bag <span>({items.reduce((s, i) => s + i.qty, 0)})</span>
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

            <div className={`co-ship-hint ${shipping === 0 ? 'unlocked' : ''}`}>
              <Truck size={14} />
              <span>
                {shipping === 0
                  ? 'FREE Delivery unlocked!'
                  : `Add ₹${remainingForFree} more for FREE Delivery above ₹${FREE_SHIPPING_THRESHOLD}`}
              </span>
            </div>

            <div className="co-totals">
              <div>
                <span>Subtotal</span>
                <strong>₹{subtotal}</strong>
              </div>
              <div>
                <span>Est. Delivery</span>
                <strong className={shipping === 0 ? 'green' : ''}>
                  {shipping === 0 ? 'FREE' : `₹${shipping}`}
                </strong>
              </div>
              <div className="co-grand">
                <span>Est. Total</span>
                <strong>₹{grandTotal}</strong>
              </div>
              <p className="co-tax-note">Coupons &amp; COD fee (+₹49) applied in Magic Checkout</p>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
