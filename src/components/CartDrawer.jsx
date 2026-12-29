import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Minus, Plus, Trash2, Truck, X } from 'lucide-react';
import { FREE_SHIPPING_THRESHOLD } from '../data/storeData.js';
import { api } from '../api.js';

export default function CartDrawer({
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onClearCart,
  onOrderCreated,
  onProceedToCheckout,
}) {
  const [step, setStep] = useState('bag'); // 'bag' | 'checkout' | 'done'
  const [promoInput, setPromoInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null); // { code, discount, freeShipping }
  const [promoError, setPromoError] = useState('');
  const [checkingPromo, setCheckingPromo] = useState(false);

  const [customer, setCustomer] = useState({
    name: '',
    phone: '',
    email: '',
    line1: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discount = appliedCoupon?.discount || 0;
  const freeByTotal = subtotal === 0 || subtotal > FREE_SHIPPING_THRESHOLD;
  const shipping = freeByTotal || appliedCoupon?.freeShipping ? 0 : 79;
  const codCharge = paymentMethod === 'COD' && step === 'checkout' ? 49 : 0;
  const grandTotal = Math.max(0, subtotal - discount + shipping + codCharge);

  const shippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD + 1 - subtotal);
  const shippingProgress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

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

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!customer.name.trim() || !customer.phone.trim() || !customer.email.trim() || !customer.line1.trim() || !customer.city.trim() || !customer.pincode.trim()) {
      setCheckoutError('Please fill in all required shipping details.');
      return;
    }
    setSubmitting(true);
    setCheckoutError('');
    try {
      const res = await api.createOrder({
        items: items.map((i) => ({
          productId: i.id,
          id: i.id,
          title: i.title,
          image: i.image,
          unitPrice: i.price,
          qty: i.qty,
          frameFinish: i.frameFinish || 'A4 Framed',
        })),
        customer: {
          name: customer.name.trim(),
          phone: customer.phone.trim(),
          email: customer.email.trim(),
        },
        shippingAddress: {
          line1: customer.line1.trim(),
          city: customer.city.trim(),
          state: customer.state.trim() || 'Maharashtra',
          pincode: customer.pincode.trim(),
          country: 'India',
        },
        paymentMethod,
        promoCode: appliedCoupon?.code || '',
        source: 'Website',
        isGuest: false,
      });
      setConfirmedOrder(res.data);
      setStep('done');
      onOrderCreated?.(res.data);
      onClearCart();
    } catch (err) {
      setCheckoutError(err.message || 'Could not place order. Check backend server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="backdrop right"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer">
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {step === 'checkout' && (
              <button
                type="button"
                className="icon-btn"
                style={{ width: 32, height: 32 }}
                onClick={() => setStep('bag')}
                aria-label="Back to bag"
              >
                <ArrowLeft size={18} />
              </button>
            )}
            <h2>
              {step === 'done'
                ? 'ORDER CONFIRMED'
                : step === 'checkout'
                ? 'CHECKOUT'
                : `YOUR BAG (${items.reduce((sum, i) => sum + i.qty, 0)})`}
            </h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close bag">
            <X size={22} />
          </button>
        </div>

        <div className="drawer-body">
          {step === 'done' && confirmedOrder && (
            <div style={{ textAlign: 'center', padding: '32px 12px' }}>
              <CheckCircle2 size={56} color="#16a34a" style={{ margin: '0 auto 12px' }} />
              <h3 style={{ fontFamily: "'Bangers', sans-serif", fontSize: 32, margin: '0 0 6px' }}>
                ORDER SAVED!
              </h3>
              <p style={{ fontSize: 13, fontWeight: 800, margin: '0 0 8px' }}>
                Order ID: <span style={{ color: '#9a3412' }}>{confirmedOrder.id}</span>
              </p>
              <p style={{ fontSize: 13, color: '#5a554c', margin: '0 0 18px', lineHeight: 1.5 }}>
                Your order of <strong>₹{confirmedOrder.payment.finalAmount}</strong> ({confirmedOrder.payment.method}) is saved live in MongoDB and visible inside the Admin Dashboard.
              </p>
              <div style={{ background: '#fff', border: '1.5px solid #e4dccb', borderRadius: 12, padding: 12, fontSize: 12, textAlign: 'left', marginBottom: 20 }}>
                <div><strong>Status:</strong> {confirmedOrder.status}</div>
                <div><strong>Shipping:</strong> {confirmedOrder.payment.shippingCharge === 0 ? 'FREE Delivery' : `₹${confirmedOrder.payment.shippingCharge}`}</div>
                <div><strong>Payment:</strong> {confirmedOrder.payment.status}</div>
              </div>
              <button type="button" className="btn-comic" onClick={onClose}>
                Continue Shopping
              </button>
            </div>
          )}

          {step === 'bag' && (
            <>
              <div className="progress-box">
                <p style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Truck size={14} />
                  {shippingRemaining === 0
                    ? "Unlocked! You've scored FREE Delivery on this order."
                    : `Add ₹${shippingRemaining} more to unlock FREE Delivery above ₹${FREE_SHIPPING_THRESHOLD}!`}
                </p>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${shippingProgress}%` }} />
                </div>
              </div>

              {items.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 10px' }}>
                  <p style={{ fontWeight: 800, fontSize: 15, marginBottom: 6 }}>Your bag is empty</p>
                  <p style={{ fontSize: 12.5, color: '#5a554c', marginBottom: 18 }}>
                    Add an A4 framed gallery set to get started.
                  </p>
                  <button type="button" className="btn-comic" onClick={onClose}>
                    Explore Posters
                  </button>
                </div>
              ) : (
                items.map((item) => (
                  <div className="cart-item" key={item.cartKey}>
                    <img src={item.image} alt={item.title} />
                    <div className="cart-item-info">
                      <h4>{item.title}</h4>
                      <p>{item.format}</p>
                      <div className="qty-row">
                        <div className="qty-control">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.cartKey, item.qty - 1)}
                            aria-label="Decrease quantity"
                          >
                            <Minus size={12} />
                          </button>
                          <span>{item.qty}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.cartKey, item.qty + 1)}
                            aria-label="Increase quantity"
                          >
                            <Plus size={12} />
                          </button>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <strong style={{ fontSize: 13.5 }}>₹{item.price * item.qty}</strong>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 28, height: 28 }}
                            onClick={() => onRemove(item.cartKey)}
                            aria-label={`Remove ${item.title}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="hangify-checkout-form" className="dash-form" onSubmit={handlePlaceOrder}>
              <label>
                Full Name *
                <input
                  required
                  placeholder="Aarav Mehta"
                  value={customer.name}
                  onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                />
              </label>
              <div className="dash-form-2">
                <label>
                  Phone *
                  <input
                    required
                    placeholder="+91 98201 11223"
                    value={customer.phone}
                    onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                  />
                </label>
                <label>
                  Email *
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={customer.email}
                    onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                  />
                </label>
              </div>
              <label>
                Shipping Address *
                <input
                  required
                  placeholder="Flat, building, street"
                  value={customer.line1}
                  onChange={(e) => setCustomer({ ...customer, line1: e.target.value })}
                />
              </label>
              <div className="dash-form-2">
                <label>
                  City *
                  <input
                    required
                    placeholder="Mumbai"
                    value={customer.city}
                    onChange={(e) => setCustomer({ ...customer, city: e.target.value })}
                  />
                </label>
                <label>
                  State
                  <input
                    placeholder="Maharashtra"
                    value={customer.state}
                    onChange={(e) => setCustomer({ ...customer, state: e.target.value })}
                  />
                </label>
              </div>
              <label>
                PIN Code *
                <input
                  required
                  maxLength={6}
                  inputMode="numeric"
                  placeholder="400050"
                  value={customer.pincode}
                  onChange={(e) => setCustomer({ ...customer, pincode: e.target.value })}
                />
              </label>

              <div>
                <span style={{ display: 'block', fontSize: 11.5, fontWeight: 800, textTransform: 'uppercase', marginBottom: 6 }}>
                  Payment Method
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {['UPI', 'Card', 'COD'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`filter-chip ${paymentMethod === m ? 'active' : ''}`}
                      onClick={() => setPaymentMethod(m)}
                      style={{ justifyContent: 'center' }}
                    >
                      {m === 'COD' ? 'COD (+₹49)' : m}
                    </button>
                  ))}
                </div>
              </div>

              {checkoutError && (
                <p style={{ margin: 0, fontSize: 12, color: '#b91c1c', fontWeight: 700 }}>
                  {checkoutError}
                </p>
              )}
            </form>
          )}
        </div>

        {step === 'bag' && items.length > 0 && (
          <div className="drawer-footer">
            <form onSubmit={handleApplyPromo} style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
              <input
                type="text"
                placeholder="Promo code (HANG10)"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                style={{
                  flex: 1,
                  border: '1.5px solid #262320',
                  borderRadius: 999,
                  padding: '8px 12px',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              />
              <button type="submit" className="btn-ghost-dark" disabled={checkingPromo}>
                {checkingPromo ? '...' : 'Apply'}
              </button>
            </form>
            {promoError && (
              <p style={{ fontSize: 11, color: '#b45309', margin: '-4px 0 8px', fontWeight: 600 }}>
                {promoError}
              </p>
            )}
            {appliedCoupon && (
              <p style={{ fontSize: 11, color: '#15803d', margin: '-4px 0 8px', fontWeight: 700 }}>
                {appliedCoupon.code} applied — saving ₹{discount}!
              </p>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
              <span style={{ color: '#5a554c', fontWeight: 600 }}>Delivery</span>
              <strong>{shipping === 0 ? 'FREE' : `₹${shipping}`}</strong>
            </div>
            {discount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4, color: '#15803d' }}>
                <span style={{ fontWeight: 600 }}>Promo Discount</span>
                <strong>−₹{discount}</strong>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 800, margin: '8px 0 12px' }}>
              <span>Total</span>
              <span>₹{grandTotal}</span>
            </div>

            <button
              type="button"
              className="btn-comic btn-comic-rect"
              onClick={() => (onProceedToCheckout ? onProceedToCheckout() : setStep('checkout'))}
            >
              Proceed to Checkout · ₹{grandTotal}
            </button>
          </div>
        )}

        {step === 'checkout' && (
          <div className="drawer-footer">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
              <span style={{ color: '#5a554c', fontWeight: 600 }}>Delivery</span>
              <strong>{shipping === 0 ? 'FREE' : `₹${shipping}`}</strong>
            </div>
            {codCharge > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                <span style={{ color: '#5a554c', fontWeight: 600 }}>COD Fee</span>
                <strong>₹{codCharge}</strong>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 800, margin: '6px 0 10px' }}>
              <span>Payable</span>
              <span>₹{grandTotal}</span>
            </div>
            <button
              type="submit"
              form="hangify-checkout-form"
              className="btn-comic btn-comic-rect"
              disabled={submitting}
            >
              {submitting ? 'Placing Order...' : `Place Order · ₹${grandTotal}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
