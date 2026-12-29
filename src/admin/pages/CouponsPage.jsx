import { useState } from 'react';
import { Download, Edit3, Plus, Trash2, X } from 'lucide-react';
import { ConfirmDialog, DataTable, ExportModal, StatusBadge } from '../components/AdminUI.jsx';

const EMPTY_COUPON = {
  code: '',
  type: 'Percentage',
  value: 10,
  minOrder: 499,
  maxDiscount: 250,
  usageLimit: 200,
  perCustomerLimit: 1,
  startDate: new Date().toISOString().slice(0, 10),
  expiryDate: '2027-06-30',
  categories: [],
  products: [],
  excludedProducts: [],
  freeShipping: false,
  enabled: true,
};

export default function CouponsPage({
  coupons,
  categories,
  products,
  onSaveCoupon,
  onDeleteCoupon,
  onToggleCoupon,
  onNotify,
}) {
  const [editing, setEditing] = useState(null);
  const [showExport, setShowExport] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const totalUses = coupons.reduce((s, c) => s + (c.usageCount || 0), 0);
  const totalRev = coupons.reduce((s, c) => s + (c.revenueGenerated || 0), 0);
  const totalDisc = coupons.reduce((s, c) => s + (c.discountGiven || 0), 0);
  const totalOrd = coupons.reduce((s, c) => s + (c.ordersGenerated || 0), 0);

  const columns = [
    { key: 'code', label: 'Code', sortable: true, render: (r) => <strong style={{ fontFamily: 'monospace', fontSize: 13 }}>{r.code}</strong> },
    { key: 'type', label: 'Type' },
    { key: 'value', label: 'Value', sortable: true, render: (r) => (r.type === 'Percentage' ? `${r.value}%` : `₹${r.value}`) },
    { key: 'minOrder', label: 'Min Cart', render: (r) => `₹${r.minOrder}` },
    { key: 'maxDiscount', label: 'Max Disc.', render: (r) => `₹${r.maxDiscount}` },
    { key: 'usageCount', label: 'Usage', sortable: true, render: (r) => `${r.usageCount} / ${r.usageLimit}` },
    { key: 'dates', label: 'Validity', render: (r) => <span className="dash-muted">{r.startDate} → {r.expiryDate}</span> },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <button type="button" style={{ background: 'none', border: 'none', padding: 0 }} onClick={() => onToggleCoupon(r.id)}>
          <StatusBadge value={r.enabled ? 'Active' : 'Disabled'} />
        </button>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div style={{ display: 'flex', gap: 4 }}>
          <button type="button" className="icon-btn" style={{ width: 29, height: 29 }} onClick={() => setEditing({ ...r })}><Edit3 size={14} /></button>
          <button type="button" className="icon-btn" style={{ width: 29, height: 29, color: '#b91c1c' }} onClick={() => setDeleteTarget(r)}><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  const handleSave = (e) => {
    e.preventDefault();
    if (!editing.code.trim()) return;
    const isNew = !coupons.some((c) => c.id === editing.id);
    onSaveCoupon(
      {
        ...editing,
        id: isNew ? `CPN-${Date.now()}` : editing.id,
        code: editing.code.trim().toUpperCase(),
        value: Number(editing.value) || 0,
        minOrder: Number(editing.minOrder) || 0,
        maxDiscount: Number(editing.maxDiscount) || 0,
        usageLimit: Number(editing.usageLimit) || 100,
        perCustomerLimit: Number(editing.perCustomerLimit) || 1,
        usageCount: editing.usageCount || 0,
        revenueGenerated: editing.revenueGenerated || 0,
        discountGiven: editing.discountGiven || 0,
        ordersGenerated: editing.ordersGenerated || 0,
      },
      isNew
    );
    setEditing(null);
    onNotify(isNew ? 'Coupon created!' : 'Coupon updated!');
  };

  return (
    <div className="dash-content">
      <div className="adm-kpi-12" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))' }}>
        <div className="dash-kpi-card highlight"><span>Coupon Revenue</span><strong className="dash-kpi-val">₹{totalRev.toLocaleString('en-IN')}</strong></div>
        <div className="dash-kpi-card"><span>Total Usage</span><strong className="dash-kpi-val">{totalUses}</strong></div>
        <div className="dash-kpi-card"><span>Discount Given</span><strong className="dash-kpi-val">₹{totalDisc.toLocaleString('en-IN')}</strong></div>
        <div className="dash-kpi-card"><span>Coupon AOV</span><strong className="dash-kpi-val">₹{totalOrd ? Math.round(totalRev / totalOrd) : 0}</strong></div>
      </div>

      <div className="dash-panel">
        <div className="dash-panel-head">
          <div><h2>Coupons ({coupons.length})</h2><p>Click status badge to quickly enable or disable a coupon</p></div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn-ghost-dark" onClick={() => setShowExport(true)}><Download size={14} /> Export</button>
            <button type="button" className="btn-comic" style={{ padding: '8px 14px', fontSize: 11.5 }} onClick={() => setEditing({ ...EMPTY_COUPON })}>
              <Plus size={14} /> Create Coupon
            </button>
          </div>
        </div>
        <DataTable rows={coupons} columns={columns} />
      </div>

      {editing && (
        <div className="backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setEditing(null)}>
          <div className="modal-card" style={{ maxWidth: 560 }}>
            <div className="modal-header">
              <h2>{editing.id ? `EDIT ${editing.code}` : 'CREATE COUPON'}</h2>
              <button type="button" className="icon-btn" onClick={() => setEditing(null)}><X size={20} /></button>
            </div>
            <form className="modal-body dash-form" onSubmit={handleSave}>
              <div className="dash-form-2">
                <label>Coupon Code<input required placeholder="SAVE20" value={editing.code} onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })} /></label>
                <label>
                  Discount Type
                  <select value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value })}>
                    <option>Percentage</option><option>Fixed</option>
                  </select>
                </label>
                <label>Value ({editing.type === 'Percentage' ? '%' : '₹'})<input type="number" required value={editing.value} onChange={(e) => setEditing({ ...editing, value: e.target.value })} /></label>
                <label>Max Discount (₹)<input type="number" value={editing.maxDiscount} onChange={(e) => setEditing({ ...editing, maxDiscount: e.target.value })} /></label>
                <label>Minimum Cart (₹)<input type="number" value={editing.minOrder} onChange={(e) => setEditing({ ...editing, minOrder: e.target.value })} /></label>
                <label>Total Usage Limit<input type="number" value={editing.usageLimit} onChange={(e) => setEditing({ ...editing, usageLimit: e.target.value })} /></label>
                <label>Per-Customer Limit<input type="number" value={editing.perCustomerLimit} onChange={(e) => setEditing({ ...editing, perCustomerLimit: e.target.value })} /></label>
                <label>Start Date<input type="date" value={editing.startDate} onChange={(e) => setEditing({ ...editing, startDate: e.target.value })} /></label>
                <label>Expiry Date<input type="date" value={editing.expiryDate} onChange={(e) => setEditing({ ...editing, expiryDate: e.target.value })} /></label>
              </div>
              <label>
                Applicable Categories
                <div className="adm-col-grid" style={{ maxHeight: 110 }}>
                  {categories.map((c) => (
                    <label key={c.id} className="adm-col-check">
                      <input
                        type="checkbox"
                        checked={(editing.categories || []).includes(c.slug)}
                        onChange={() => {
                          const curr = editing.categories || [];
                          setEditing({ ...editing, categories: curr.includes(c.slug) ? curr.filter((x) => x !== c.slug) : [...curr, c.slug] });
                        }}
                      />
                      <span>{c.name}</span>
                    </label>
                  ))}
                </div>
              </label>
              <label>
                Excluded Products
                <select
                  multiple
                  style={{ height: 74 }}
                  value={editing.excludedProducts || []}
                  onChange={(e) => setEditing({ ...editing, excludedProducts: Array.from(e.target.selectedOptions, (o) => o.value) })}
                >
                  {products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </label>
              <label className="adm-toggle-row"><input type="checkbox" checked={!!editing.freeShipping} onChange={(e) => setEditing({ ...editing, freeShipping: e.target.checked })} /><span>Include Free Shipping</span></label>
              <label className="adm-toggle-row"><input type="checkbox" checked={!!editing.enabled} onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })} /><span>Coupon Enabled</span></label>
              <button type="submit" className="btn-comic btn-comic-rect">Save Coupon</button>
            </form>
          </div>
        </div>
      )}

      {showExport && (
        <ExportModal
          title="Coupons"
          filename="hangify_coupons"
          rows={coupons}
          columns={[
            { key: 'code', label: 'Code' },
            { key: 'type', label: 'Type' },
            { key: 'value', label: 'Value' },
            { key: 'minOrder', label: 'Min Cart' },
            { key: 'usageCount', label: 'Usage' },
            { key: 'revenueGenerated', label: 'Revenue (₹)' },
            { key: 'discountGiven', label: 'Discount Given (₹)' },
            { key: 'expiryDate', label: 'Expiry' },
          ]}
          onClose={() => setShowExport(false)}
          onDone={onNotify}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete Coupon"
          message={`Delete coupon "${deleteTarget.code}"?`}
          confirmLabel="Delete"
          onConfirm={() => { onDeleteCoupon(deleteTarget.id); setDeleteTarget(null); }}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
