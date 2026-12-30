import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Mail,
  MapPin,
  Package,
  Printer,
  RotateCcw,
  Send,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import { ORDER_STATUSES } from '../seedData.js';
import { ConfirmDialog, StatusBadge } from '../components/AdminUI.jsx';
import { printOrderDocument } from '../exportUtils.js';

export default function OrderDetailPage({
  order,
  customer,
  customerOrders = [],
  pickupAddresses,
  settings,
  onBack,
  onOpenCustomer,
  onUpdateOrder,
  onAddAudit,
  onNotify,
}) {
  const [noteText, setNoteText] = useState('');
  const [shipForm, setShipForm] = useState({
    provider: order.shipping.provider || 'Shadowfax',
    awb: order.shipping.awb || '',
    trackingUrl: order.shipping.trackingUrl || '',
    status: order.shipping.status || 'Not Created',
    weightKg: order.shipping.weightKg || 1.2,
    dimensions: order.shipping.dimensions || '34 × 26 × 6 cm',
    packageType: order.shipping.packageType || 'Rigid Corner-Guard Box',
    pickupAddressId: order.shipping.pickupAddressId || pickupAddresses[0]?.id || 'pk-1',
    mode: order.shipping.mode || 'Surface',
  });
  const [editingAddr, setEditingAddr] = useState(false);
  const [addrDraft, setAddrDraft] = useState(customer?.shippingAddress || {});
  const [confirmRefund, setConfirmRefund] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const prevSpend = customerOrders.reduce((s, o) => s + o.payment.finalAmount, 0);
  const isDispatched = ['Shipped', 'Out for delivery', 'Delivered'].includes(order.status);

  const pushTimeline = (existing, title) => [
    ...existing,
    { title, time: new Date().toLocaleString(), by: 'Admin' },
  ];

  const handleStatusChange = (nextStatus) => {
    onUpdateOrder(order.id, (o) => ({
      ...o,
      status: nextStatus,
      timeline: pushTimeline(o.timeline, `Order marked ${nextStatus}`),
    }));
    onAddAudit(`Changed ${order.id} status to ${nextStatus}`);
    onNotify(`Order ${order.id} → ${nextStatus}`);
  };

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    onUpdateOrder(order.id, (o) => ({
      ...o,
      notes: [{ text: noteText.trim(), time: new Date().toLocaleString(), by: 'Admin' }, ...(o.notes || [])],
      timeline: pushTimeline(o.timeline, 'Added internal order note'),
    }));
    setNoteText('');
    onNotify('Note saved to order');
  };

  const handleSaveShipping = () => {
    const cleanAwb = String(shipForm.awb || '').trim();
    const cleanCourier = String(shipForm.provider || 'Courier').trim();
    const cleanUrl = String(shipForm.trackingUrl || '').trim();
    const nextShipStatus =
      cleanAwb && shipForm.status === 'Not Created' ? 'Pickup Pending' : shipForm.status;

    onUpdateOrder(order.id, (o) => ({
      ...o,
      status:
        cleanAwb && (o.status === 'New' || o.status === 'Confirmed' || o.status === 'Processing' || o.status === 'Packed')
          ? 'Ready to ship'
          : o.status,
      shipping: {
        ...o.shipping,
        ...shipForm,
        provider: cleanCourier,
        awb: cleanAwb,
        trackingUrl: cleanUrl,
        status: nextShipStatus,
        pickupScheduled: Boolean(cleanAwb),
        history: [
          ...(o.shipping.history || []),
          {
            label: cleanAwb ? `AWB saved (${cleanAwb})` : 'Shipping details updated',
            time: new Date().toLocaleString(),
            detail: `${cleanCourier} · ${shipForm.mode} · ${nextShipStatus}`,
          },
        ],
      },
      timeline: pushTimeline(
        o.timeline,
        cleanAwb
          ? `Shipping updated · ${cleanCourier} AWB: ${cleanAwb}`
          : `Shipping details updated (${cleanCourier})`
      ),
    }));
    setShipForm((prev) => ({ ...prev, status: nextShipStatus, awb: cleanAwb, provider: cleanCourier, trackingUrl: cleanUrl }));
    onAddAudit(
      cleanAwb
        ? `Saved manual AWB ${cleanAwb} (${cleanCourier}) for ${order.id}`
        : `Updated shipping details for ${order.id}`
    );
    onNotify(cleanAwb ? `Saved AWB: ${cleanAwb}` : 'Shipping details saved!');
  };

  const handleCancelShipment = () => {
    onUpdateOrder(order.id, (o) => ({
      ...o,
      shipping: {
        ...o.shipping,
        status: 'Cancelled',
        pickupScheduled: false,
        history: [...(o.shipping.history || []), { label: 'Shipment cancelled', time: new Date().toLocaleString(), detail: 'Cancelled by Admin' }],
      },
      timeline: pushTimeline(o.timeline, 'Shipment cancelled'),
    }));
    onAddAudit(`Cancelled shipment for ${order.id}`);
    onNotify('Shipment cancelled');
  };

  const handleMarkRto = () => {
    onUpdateOrder(order.id, (o) => ({
      ...o,
      status: 'Returned',
      shipping: {
        ...o.shipping,
        status: 'RTO',
        rtoReason: 'Return to origin initiated by Admin',
        history: [...(o.shipping.history || []), { label: 'RTO initiated', time: new Date().toLocaleString(), detail: 'Returning to studio' }],
      },
      timeline: pushTimeline(o.timeline, 'RTO / Return initiated'),
    }));
    onAddAudit(`Marked ${order.id} as RTO`);
    onNotify('Order flagged as RTO');
  };

  const handleQtyChange = (idx, delta) => {
    onUpdateOrder(order.id, (o) => {
      const items = o.items
        .map((it, i) => (i === idx ? { ...it, qty: Math.max(1, it.qty + delta) } : it));
      const subtotal = items.reduce((s, i) => s + i.unitPrice * i.qty, 0);
      const taxable = Math.max(0, subtotal - o.payment.productDiscount - o.payment.couponDiscount);
      const finalAmount = taxable + o.payment.shippingCharge + o.payment.codCharge;
      return {
        ...o,
        items,
        payment: { ...o.payment, subtotal, taxAmount: Math.round(taxable * 0.12), finalAmount },
        timeline: pushTimeline(o.timeline, 'Updated line-item quantity before dispatch'),
      };
    });
    onNotify('Order item quantity updated');
  };

  const handleSaveAddr = () => {
    onUpdateOrder(order.id, (o) => ({
      ...o,
      shippingAddressOverride: { ...addrDraft },
      timeline: pushTimeline(o.timeline, 'Updated shipping address before dispatch'),
    }));
    setEditingAddr(false);
    onNotify('Shipping address updated');
  };

  const displayAddr = order.shippingAddressOverride || customer?.shippingAddress || {
    line1: 'Online Address',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
    country: 'India',
  };

  return (
    <div className="dash-content">
      {/* Header Bar */}
      <div className="adm-od-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <button type="button" className="btn-ghost-dark" onClick={onBack}>
            <ArrowLeft size={14} /> Back to Orders
          </button>
          <h2 className="comic-title" style={{ fontSize: 28 }}>{order.id}</h2>
          <StatusBadge value={order.status} />
          <StatusBadge value={order.payment.status} />
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select
            className="adm-select"
            value={order.status}
            onChange={(e) => handleStatusChange(e.target.value)}
            aria-label="Update order status"
          >
            {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <button type="button" className="btn-ghost-dark" onClick={() => printOrderDocument('invoice', order, customer, settings)}>
            <Printer size={14} /> Invoice PDF
          </button>
          <button type="button" className="btn-ghost-dark" onClick={() => printOrderDocument('slip', order, customer, settings)}>
            <FileText size={14} /> Packing Slip
          </button>
          <button type="button" className="btn-comic" style={{ padding: '8px 14px', fontSize: 11.5 }} onClick={() => printOrderDocument('label', order, customer, settings)}>
            <Truck size={14} /> Shipping Label
          </button>
        </div>
      </div>

      <div className="dash-split-2">
        {/* LEFT MAIN COLUMN */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* C. Ordered Products */}
          <section className="dash-panel">
            <div className="dash-panel-head">
              <div><h2><Package size={16} style={{ verticalAlign: 'middle' }} /> Ordered Products</h2><p>{order.items.length} line item(s) · Editable before dispatch</p></div>
            </div>
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Options</th>
                    <th>Qty</th>
                    <th>Unit</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((it, idx) => (
                    <tr key={`${it.sku}-${idx}`}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <img src={it.image} alt={it.title} className="dash-prod-thumb" />
                          <strong>{it.title}</strong>
                        </div>
                      </td>
                      <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{it.sku}</td>
                      <td>{it.size} · {it.frame} · {it.variant}</td>
                      <td>
                        {!isDispatched ? (
                          <div className="qty-control">
                            <button type="button" onClick={() => handleQtyChange(idx, -1)}>−</button>
                            <span>{it.qty}</span>
                            <button type="button" onClick={() => handleQtyChange(idx, 1)}>+</button>
                          </div>
                        ) : (
                          it.qty
                        )}
                      </td>
                      <td>₹{it.unitPrice}</td>
                      <td><strong>₹{it.unitPrice * it.qty}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* E. Manual AWB & Shipping Label Management */}
          <section className="dash-panel">
            <div className="dash-panel-head">
              <div>
                <h2><Truck size={16} style={{ verticalAlign: 'middle' }} /> Shipping &amp; Manual AWB</h2>
                <p>Enter your courier AWB / tracking details manually and print shipping labels</p>
              </div>
              <StatusBadge value={order.shipping.status} />
            </div>

            <div className="dash-form-2" style={{ marginBottom: 12 }}>
              <label className="adm-field">
                <span>Courier Name</span>
                <input
                  type="text"
                  placeholder="e.g. Shadowfax, Delhivery, BlueDart"
                  value={shipForm.provider}
                  onChange={(e) => setShipForm({ ...shipForm, provider: e.target.value })}
                />
              </label>
              <label className="adm-field">
                <span>AWB / Tracking Number</span>
                <input
                  type="text"
                  placeholder="Enter AWB number"
                  value={shipForm.awb}
                  onChange={(e) => setShipForm({ ...shipForm, awb: e.target.value })}
                />
              </label>
              <label className="adm-field">
                <span>Tracking URL (Optional)</span>
                <input
                  type="url"
                  placeholder="https://..."
                  value={shipForm.trackingUrl}
                  onChange={(e) => setShipForm({ ...shipForm, trackingUrl: e.target.value })}
                />
              </label>
              <label className="adm-field">
                <span>Shipping Status</span>
                <select value={shipForm.status} onChange={(e) => setShipForm({ ...shipForm, status: e.target.value })}>
                  <option>Not Created</option>
                  <option>Pickup Pending</option>
                  <option>In Transit</option>
                  <option>Out for delivery</option>
                  <option>Delivered</option>
                  <option>Failed Delivery</option>
                  <option>RTO</option>
                  <option>Cancelled</option>
                </select>
              </label>
              <label className="adm-field">
                <span>Shipping Mode</span>
                <select value={shipForm.mode} onChange={(e) => setShipForm({ ...shipForm, mode: e.target.value })}>
                  <option value="Surface">Surface</option>
                  <option value="Air">Air Express</option>
                </select>
              </label>
              <label className="adm-field">
                <span>Package Weight (kg)</span>
                <input type="number" step="0.1" value={shipForm.weightKg} onChange={(e) => setShipForm({ ...shipForm, weightKg: e.target.value })} />
              </label>
              <label className="adm-field">
                <span>Dimensions (L × W × H)</span>
                <input type="text" value={shipForm.dimensions} onChange={(e) => setShipForm({ ...shipForm, dimensions: e.target.value })} />
              </label>
              <label className="adm-field">
                <span>Package Type</span>
                <select value={shipForm.packageType} onChange={(e) => setShipForm({ ...shipForm, packageType: e.target.value })}>
                  <option>Rigid Corner-Guard Box</option>
                  <option>Flat Corrugated Mailer</option>
                  <option>Tube (Print Only)</option>
                </select>
              </label>
              <label className="adm-field">
                <span>Pickup Address</span>
                <select value={shipForm.pickupAddressId} onChange={(e) => setShipForm({ ...shipForm, pickupAddressId: e.target.value })}>
                  {pickupAddresses.map((p) => <option key={p.id} value={p.id}>{p.label} — {p.city}</option>)}
                </select>
              </label>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
              <button type="button" className="btn-comic" style={{ padding: '8px 14px', fontSize: 11.5 }} onClick={handleSaveShipping}>
                Save AWB &amp; Shipping Details
              </button>
              <button type="button" className="btn-ghost-dark" onClick={() => printOrderDocument('label', order, customer, settings)}>
                <Printer size={14} /> Print Shipping Label
              </button>
              <button type="button" className="btn-ghost-dark" onClick={() => handleStatusChange('Ready to ship')}>Mark Ready to Ship</button>
              {order.shipping.awb && (
                <>
                  <button type="button" className="btn-ghost-dark" style={{ color: '#b45309' }} onClick={handleMarkRto}>Mark RTO</button>
                  <button type="button" className="btn-ghost-dark" style={{ color: '#b91c1c' }} onClick={handleCancelShipment}>Cancel Shipment</button>
                </>
              )}
            </div>

            {order.shipping.awb && (
              <div className="adm-awb-card">
                <div>
                  <strong>AWB: {order.shipping.awb}</strong> · {order.shipping.provider} ({order.shipping.mode})
                  {order.shipping.trackingUrl && (
                    <>
                      {' · '}
                      <a href={order.shipping.trackingUrl} target="_blank" rel="noreferrer" style={{ color: '#111', fontWeight: 800 }}>
                        Track Parcel ↗
                      </a>
                    </>
                  )}
                </div>
                {order.shipping.rtoReason && (
                  <div style={{ color: '#b91c1c', fontWeight: 700, marginTop: 4 }}>RTO Reason: {order.shipping.rtoReason}</div>
                )}
                <div className="adm-track-list">
                  {(order.shipping.history || []).map((h, i) => (
                    <div key={i} className="adm-track-row">
                      <span className="adm-track-dot" />
                      <div><strong>{h.label}</strong> — {h.detail} <span className="dash-muted">({h.time})</span></div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* D. Payment Information */}
          <section className="dash-panel">
            <div className="dash-panel-head">
              <div><h2>Payment Breakdown</h2><p>{order.payment.gateway} · Txn: {order.payment.transactionId}</p></div>
              <StatusBadge value={order.payment.status} />
            </div>
            <div className="adm-kv-grid">
              <div><span>Method</span><strong>{order.payment.method}</strong></div>
              <div><span>Subtotal</span><strong>₹{order.payment.subtotal}</strong></div>
              <div><span>Product Discount</span><strong>−₹{order.payment.productDiscount}</strong></div>
              <div><span>Coupon Discount</span><strong>−₹{order.payment.couponDiscount}</strong></div>
              <div><span>Shipping Charge</span><strong>₹{order.payment.shippingCharge}</strong></div>
              <div><span>Tax (Included GST)</span><strong>₹{order.payment.taxAmount}</strong></div>
              <div><span>COD Charge</span><strong>₹{order.payment.codCharge}</strong></div>
              <div><span>Final Payable</span><strong style={{ fontSize: 16 }}>₹{order.payment.finalAmount}</strong></div>
              <div><span>Refund Status</span><strong>{order.payment.refundStatus} (₹{order.payment.refundAmount})</strong></div>
            </div>
          </section>

          {/* G. Order Timeline */}
          <section className="dash-panel">
            <div className="dash-panel-head"><div><h2>Order Timeline &amp; Admin History</h2></div></div>
            <div className="adm-timeline">
              {order.timeline.map((ev, i) => (
                <div className="adm-tl-item" key={i}>
                  <CheckCircle2 size={15} color="#15803d" />
                  <div><strong>{ev.title}</strong><span>{ev.by} · {ev.time}</span></div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* RIGHT SIDEBAR COLUMN */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* A. Order Information & Actions */}
          <section className="dash-panel">
            <div className="dash-panel-head"><div><h2>Order Info &amp; Actions</h2></div></div>
            <div className="adm-kv-col">
              <div><span>Created</span><strong>{order.createdAt}</strong></div>
              <div><span>Source</span><strong>{order.source}</strong></div>
              <div><span>Checkout</span><strong>{order.isGuest ? 'Guest Checkout' : 'Registered Account'}</strong></div>
            </div>
            <div className="adm-action-stack">
              <button type="button" className="btn-comic btn-comic-rect" onClick={() => handleStatusChange('Confirmed')}>Confirm Order</button>
              <button type="button" className="btn-ghost-dark" onClick={() => { onNotify('Customer notification queued!'); onAddAudit(`Sent update to customer for ${order.id}`); }}>
                <Mail size={14} /> Send Notification
              </button>
              <button type="button" className="btn-ghost-dark" onClick={() => { printOrderDocument('invoice', order, customer, settings); onNotify('Invoice resent / opened'); }}>
                <Send size={14} /> Resend Invoice
              </button>
              <button type="button" className="btn-ghost-dark" style={{ color: '#b45309' }} onClick={() => setConfirmRefund(true)}>
                <RotateCcw size={14} /> Initiate Refund
              </button>
              <button type="button" className="btn-ghost-dark" style={{ color: '#b91c1c' }} onClick={() => setConfirmCancel(true)}>
                <XCircle size={14} /> Cancel Order
              </button>
            </div>
          </section>

          {/* B. Customer Information */}
          <section className="dash-panel">
            <div className="dash-panel-head">
              <div><h2><User size={15} style={{ verticalAlign: 'middle' }} /> Customer</h2></div>
              {customer && (
                <button type="button" className="section-link" onClick={() => onOpenCustomer(customer.id)}>
                  View Profile →
                </button>
              )}
            </div>
            <div className="adm-kv-col">
              <div><span>Name</span><strong>{customer?.name || 'Guest'}</strong></div>
              <div><span>Phone</span><strong>{customer?.phone || '—'}</strong></div>
              <div><span>Email</span><strong>{customer?.email || '—'}</strong></div>
              <div><span>Prev Orders</span><strong>{customerOrders.length}</strong></div>
              <div><span>Total Spend</span><strong>₹{prevSpend.toLocaleString('en-IN')}</strong></div>
            </div>
            <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px dashed #d7cebc' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <strong style={{ fontSize: 11.5 }}><MapPin size={12} style={{ verticalAlign: 'middle' }} /> Shipping Address</strong>
                {!isDispatched && (
                  <button type="button" className="section-link" onClick={() => { setAddrDraft(displayAddr); setEditingAddr((v) => !v); }}>
                    {editingAddr ? 'Close' : 'Edit'}
                  </button>
                )}
              </div>
              {editingAddr ? (
                <div className="dash-form" style={{ marginTop: 6 }}>
                  <input value={addrDraft.line1 || ''} onChange={(e) => setAddrDraft({ ...addrDraft, line1: e.target.value })} placeholder="Address line" />
                  <div className="dash-form-2">
                    <input value={addrDraft.city || ''} onChange={(e) => setAddrDraft({ ...addrDraft, city: e.target.value })} placeholder="City" />
                    <input value={addrDraft.pincode || ''} onChange={(e) => setAddrDraft({ ...addrDraft, pincode: e.target.value })} placeholder="PIN" />
                  </div>
                  <button type="button" className="btn-comic" style={{ padding: '7px 12px', fontSize: 11 }} onClick={handleSaveAddr}>Save Address</button>
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: 12, color: '#4c473f', lineHeight: 1.5 }}>
                  {displayAddr.line1}, {displayAddr.city}, {displayAddr.state} — {displayAddr.pincode}, {displayAddr.country}
                </p>
              )}
            </div>
          </section>

          {/* Internal Notes */}
          <section className="dash-panel">
            <div className="dash-panel-head"><div><h2>Internal Notes</h2></div></div>
            <form onSubmit={handleAddNote} style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
              <input
                type="text"
                className="adm-inline-input"
                placeholder="Add note for fulfillment team..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              />
              <button type="submit" className="btn-ghost-dark">Add</button>
            </form>
            {(order.notes || []).length === 0 ? (
              <p style={{ fontSize: 12, color: '#5a554c', margin: 0 }}>No internal notes yet.</p>
            ) : (
              order.notes.map((n, i) => (
                <div key={i} className="adm-note-item">
                  <p>{n.text}</p>
                  <span>{n.by} · {n.time}</span>
                </div>
              ))
            )}
          </section>
        </div>
      </div>

      {confirmRefund && (
        <ConfirmDialog
          title="Initiate Refund"
          message={`Issue full refund of ₹${order.payment.finalAmount} for order ${order.id}?`}
          confirmLabel="Confirm Refund"
          onConfirm={() => {
            onUpdateOrder(order.id, (o) => ({
              ...o,
              status: 'Refunded',
              payment: { ...o.payment, status: 'Refunded', refundAmount: o.payment.finalAmount, refundStatus: 'Completed' },
              timeline: pushTimeline(o.timeline, `Refunded ₹${o.payment.finalAmount}`),
            }));
            onAddAudit(`Refunded ₹${order.payment.finalAmount} for ${order.id}`);
            onNotify('Refund recorded');
            setConfirmRefund(false);
          }}
          onCancel={() => setConfirmRefund(false)}
        />
      )}

      {confirmCancel && (
        <ConfirmDialog
          title="Cancel Order"
          message={`Cancel order ${order.id}? This will mark the order Cancelled and notify the timeline.`}
          confirmLabel="Cancel Order"
          onConfirm={() => {
            handleStatusChange('Cancelled');
            setConfirmCancel(false);
          }}
          onCancel={() => setConfirmCancel(false)}
        />
      )}
    </div>
  );
}
