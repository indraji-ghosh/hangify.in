import { useMemo, useState } from 'react';
import { Download, Eye, MapPin, Plus, X } from 'lucide-react';
import { SHIPPING_STATUSES } from '../seedData.js';
import { DataTable, ExportModal, StatusBadge } from '../components/AdminUI.jsx';

export default function ShippingPage({
  orders,
  customers,
  pickupAddresses,
  onSavePickup,
  onOpenOrder,
  onNotify,
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [showExport, setShowExport] = useState(false);
  const [showPickupModal, setShowPickupModal] = useState(false);
  const [pkForm, setPkForm] = useState({ label: '', name: '', phone: '', line1: '', city: '', state: '', pincode: '' });

  const stats = useMemo(() => {
    const cnt = (s) => orders.filter((o) => o.shipping.status === s).length;
    return {
      total: orders.filter((o) => o.shipping.status !== 'Not Created').length,
      pending: cnt('Not Created'),
      pickupPending: cnt('Pickup Pending'),
      inTransit: cnt('In Transit') + cnt('Picked Up'),
      ofd: cnt('Out for Delivery'),
      delivered: cnt('Delivered'),
      failed: cnt('Failed Delivery'),
      rto: cnt('RTO'),
      cancelled: cnt('Cancelled'),
    };
  }, [orders]);

  const filtered = useMemo(
    () =>
      orders
        .filter((o) => statusFilter === 'All' || o.shipping.status === statusFilter)
        .map((o) => ({ ...o, customer: customers.find((c) => c.id === o.customerId) })),
    [orders, customers, statusFilter]
  );

  const columns = [
    { key: 'id', label: 'Order ID', sortable: true, render: (r) => <strong>{r.id}</strong> },
    { key: 'customer', label: 'Customer', render: (r) => `${r.customer?.name || 'Guest'} · ${r.customer?.shippingAddress?.city || ''}` },
    { key: 'awb', label: 'AWB Number', render: (r) => <span style={{ fontFamily: 'monospace', fontSize: 11 }}>{r.shipping.awb || 'Not generated'}</span> },
    { key: 'weight', label: 'Weight', render: (r) => `${r.shipping.weightKg} kg` },
    { key: 'cost', label: 'Ship Charge', render: (r) => `₹${r.shipping.shippingCost || 0}` },
    { key: 'shipStatus', label: 'Status', render: (r) => <StatusBadge value={r.shipping.status} /> },
    { key: 'actions', label: 'Manage', render: (r) => <button type="button" className="icon-btn" style={{ width: 29, height: 29 }} onClick={() => onOpenOrder(r.id)}><Eye size={14} /></button> },
  ];

  const handleAddPickup = (e) => {
    e.preventDefault();
    if (!pkForm.label.trim() || !pkForm.city.trim()) return;
    onSavePickup({ ...pkForm, id: `pk-${Date.now()}`, country: 'India', isDefault: false });
    setPkForm({ label: '', name: '', phone: '', line1: '', city: '', state: '', pincode: '' });
    setShowPickupModal(false);
    onNotify('Pickup address added!');
  };

  return (
    <div className="dash-content">
      {/* 9 Shipping Overview KPIs */}
      <div className="adm-kpi-12" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))' }}>
        {[
          { label: 'Total Shipments', val: stats.total, hl: true },
          { label: 'Pending Ship', val: stats.pending },
          { label: 'Pickup Pending', val: stats.pickupPending },
          { label: 'In Transit', val: stats.inTransit },
          { label: 'Out for Deliv.', val: stats.ofd },
          { label: 'Delivered', val: stats.delivered },
          { label: 'Failed Deliv.', val: stats.failed },
          { label: 'RTO', val: stats.rto },
          { label: 'Cancelled', val: stats.cancelled },
        ].map((k) => (
          <div key={k.label} className={`dash-kpi-card ${k.hl ? 'highlight' : ''}`}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#4c473f' }}>{k.label}</span>
            <strong className="dash-kpi-val" style={{ fontSize: 22 }}>{k.val}</strong>
          </div>
        ))}
      </div>

      {/* Pickup Addresses */}
      <section className="dash-panel">
        <div className="dash-panel-head">
          <div><h2><MapPin size={15} style={{ verticalAlign: 'middle' }} /> Pickup Addresses</h2></div>
          <button type="button" className="btn-ghost-dark" onClick={() => setShowPickupModal(true)}><Plus size={13} /> Add</button>
        </div>
        <div className="adm-grid-3">
          {pickupAddresses.map((p) => (
            <div key={p.id} className="adm-note-item" style={{ marginBottom: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 12.5 }}>{p.label}</strong>
                {p.isDefault && <span className="save-pill">Default</span>}
              </div>
              <p style={{ margin: '3px 0' }}>{p.line1}, {p.city}, {p.state} — {p.pincode}</p>
              <span>{p.name} · {p.phone}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Shipments Table */}
      <section className="dash-panel">
        <div className="dash-panel-head">
          <div><h2>All Shipments ({filtered.length})</h2></div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select className="adm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All Shipping Statuses</option>
              {SHIPPING_STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <button type="button" className="btn-ghost-dark" onClick={() => setShowExport(true)}><Download size={14} /> Export</button>
          </div>
        </div>
        <DataTable rows={filtered} columns={columns} onRowClick={(r) => onOpenOrder(r.id)} />
      </section>

      {showPickupModal && (
        <div className="backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setShowPickupModal(false)}>
          <div className="modal-card" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h2>ADD PICKUP ADDRESS</h2>
              <button type="button" className="icon-btn" onClick={() => setShowPickupModal(false)}><X size={20} /></button>
            </div>
            <form className="modal-body dash-form" onSubmit={handleAddPickup}>
              <label>Location Label<input required value={pkForm.label} onChange={(e) => setPkForm({ ...pkForm, label: e.target.value })} placeholder="South Studio" /></label>
              <div className="dash-form-2">
                <label>Contact Name<input required value={pkForm.name} onChange={(e) => setPkForm({ ...pkForm, name: e.target.value })} /></label>
                <label>Phone<input required value={pkForm.phone} onChange={(e) => setPkForm({ ...pkForm, phone: e.target.value })} /></label>
              </div>
              <label>Address Line<input required value={pkForm.line1} onChange={(e) => setPkForm({ ...pkForm, line1: e.target.value })} /></label>
              <div className="dash-form-2">
                <label>City<input required value={pkForm.city} onChange={(e) => setPkForm({ ...pkForm, city: e.target.value })} /></label>
                <label>State<input required value={pkForm.state} onChange={(e) => setPkForm({ ...pkForm, state: e.target.value })} /></label>
                <label>PIN Code<input required value={pkForm.pincode} onChange={(e) => setPkForm({ ...pkForm, pincode: e.target.value })} /></label>
              </div>
              <button type="submit" className="btn-comic btn-comic-rect">Save Pickup Address</button>
            </form>
          </div>
        </div>
      )}

      {showExport && (
        <ExportModal
          title="Shipping Report"
          filename="hangify_shipments"
          rows={filtered}
          columns={[
            { key: 'id', label: 'Order ID' },
            { key: 'courier', label: 'Courier', get: (r) => r.shipping.provider },
            { key: 'awb', label: 'AWB', get: (r) => r.shipping.awb || '—' },
            { key: 'status', label: 'Shipping Status', get: (r) => r.shipping.status },
            { key: 'weight', label: 'Weight (kg)', get: (r) => r.shipping.weightKg },
            { key: 'cost', label: 'Charge (₹)', get: (r) => r.shipping.shippingCost || 0 },
          ]}
          onClose={() => setShowExport(false)}
          onDone={onNotify}
        />
      )}
    </div>
  );
}
