import { useEffect, useState } from 'react';
import { Minus, Plus, Trash2, Truck, X } from 'lucide-react';
import { FREE_SHIPPING_THRESHOLD } from '../data/storeData.js';
import { api } from '../api.js';

export default function CartDrawer({
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onProceedToCheckout,
}) {
  const [shipCfg, setShipCfg] = useState({
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    standardCharge: 79,
  });

  useEffect(() => {
    api
      .getStoreConfig()
      .then((res) => {
        if (res?.data) {
          setShipCfg({
            freeShippingThreshold: Number(res.data.freeShippingThreshold ?? FREE_SHIPPING_THRESHOLD),
            standardCharge: Number(res.data.standardCharge ?? 79),
          });
        }
      })
      .catch(() => {});
  }, []);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shipping = subtotal === 0 || subtotal > shipCfg.freeShippingThreshold ? 0 : shipCfg.standardCharge;
  const grandTotal = subtotal + shipping;
  const shippingRemaining = Math.max(0, shipCfg.freeShippingThreshold + 1 - subtotal);
  const shippingProgress = Math.min(100, (subtotal / Math.max(1, shipCfg.freeShippingThreshold)) * 100);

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
          <h2>YOUR BAG ({items.reduce((sum, i) => sum + i.qty, 0)})</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close bag">
            <X size={22} />
          </button>
        </div>

        <div className="drawer-body">
          <div className="progress-box">
            <p style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Truck size={14} />
              {shippingRemaining === 0
                ? "Unlocked! You've scored FREE Delivery on this order."
                : `Add ₹${shippingRemaining} more to unlock FREE Delivery above ₹${shipCfg.freeShippingThreshold}!`}
            </p>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${shippingProgress}%` }} />
            </div>
          </div>

          {items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 10px' }}>
              <p style={{ fontWeight: 800, fontSize: 15, marginBottom: 6 }}>Your bag is empty</p>
              <p style={{ fontSize: 12.5, color: '#5a554c', marginBottom: 18 }}>
                Add an A4 matte-black framed poster to get started.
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
        </div>

        {items.length > 0 && (
          <div className="drawer-footer">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
              <span style={{ color: '#5a554c', fontWeight: 600 }}>Delivery</span>
              <strong>{shipping === 0 ? 'FREE' : `₹${shipping}`}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 800, margin: '6px 0 12px' }}>
              <span>Total</span>
              <span>₹{grandTotal}</span>
            </div>

            <button
              type="button"
              className="btn-comic btn-comic-rect"
              onClick={onProceedToCheckout}
            >
              Proceed to Checkout · ₹{grandTotal}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
