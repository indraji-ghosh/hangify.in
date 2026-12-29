import { useMemo, useState } from 'react';
import { ArrowLeft, Ban, Download, Mail, Search } from 'lucide-react';
import { ConfirmDialog, DataTable, ExportModal, StatusBadge } from '../components/AdminUI.jsx';

export default function CustomersPage({
  customers,
  orders,
  products,
  initialCustomerId = null,
  onOpenCustomer,
  onClearInitial,
  onUpdateCustomer,
  onOpenOrder,
  onNotify,
}) {
  const [activeId, setActiveId] = useState(initialCustomerId);
  const [query, setQuery] = useState('');
  const [segment, setSegment] = useState('All');
  const [minSpend, setMinSpend] = useState('');
  const [showExport, setShowExport] = useState(false);
  const [blockTarget, setBlockTarget] = useState(null);
  const [noteInput, setNoteInput] = useState('');
  const [editDraft, setEditDraft] = useState(null);

  const enriched = useMemo(
    () =>
      customers.map((c) => {
        const custOrders = orders.filter((o) => o.customerId === c.id);
        const valid = custOrders.filter((o) => !['Cancelled', 'Refunded'].includes(o.status));
        const spent = valid.reduce((s, o) => s + o.payment.finalAmount, 0);
        const refunds = custOrders.filter((o) => o.status === 'Refunded').length;
        const cancels = custOrders.filter((o) => o.status === 'Cancelled').length;
        const sortedDates = custOrders.map((o) => o.createdAt).sort();
        const catCounts = {};
        custOrders.forEach((o) =>
          o.items.forEach((i) => {
            const cat = products.find((p) => p.id === i.productId)?.category || 'other';
            catCounts[cat] = (catCounts[cat] || 0) + i.qty;
          })
        );
        const topCats = Object.entries(catCounts).sort((a, b) => b[1] - a[1]).map(([k]) => k);
        return {
          ...c,
          orders: custOrders,
          orderCount: custOrders.length,
          spent,
          aov: valid.length ? Math.round(spent / valid.length) : 0,
          firstOrder: sortedDates[0] || '—',
          lastOrder: sortedDates[sortedDates.length - 1] || '—',
          refunds,
          cancels,
          topCats,
        };
      }),
    [customers, orders, products]
  );

  const activeCustomer = enriched.find((c) => c.id === activeId);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched.filter((c) => {
      if (segment === 'New' && c.orderCount > 1) return false;
      if (segment === 'Returning' && c.orderCount < 2) return false;
      if (segment === 'High-Value' && c.spent < 1200) return false;
      if (minSpend !== '' && c.spent < Number(minSpend)) return false;
      if (q && !`${c.name} ${c.email} ${c.phone} ${c.id}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [enriched, query, segment, minSpend]);

  // ============== INDIVIDUAL CUSTOMER PROFILE ==============
  if (activeCustomer) {
    const c = activeCustomer;
    return (
      <div className="dash-content">
        <div className="adm-od-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="btn-ghost-dark"
              onClick={() => {
                setActiveId(null);
                onClearInitial?.();
              }}
            >
              <ArrowLeft size={14} /> Back to Customers
            </button>
            <h2 className="comic-title" style={{ fontSize: 28 }}>{c.name}</h2>
            <StatusBadge value={c.status} />
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn-ghost-dark" onClick={() => setShowExport(true)}><Download size={14} /> Export History</button>
            <button type="button" className="btn-ghost-dark" onClick={() => onNotify(`Email composer queued for ${c.email}`)}><Mail size={14} /> Send Email</button>
            <button type="button" className="btn-ghost-dark" style={{ color: '#b91c1c' }} onClick={() => setBlockTarget(c)}>
              <Ban size={14} /> {c.status === 'Blocked' ? 'Activate' : 'Block Account'}
            </button>
          </div>
        </div>

        <div className="adm-kpi-12" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))' }}>
          <div className="dash-kpi-card highlight"><span>Lifetime Spend</span><strong className="dash-kpi-val">₹{c.spent.toLocaleString('en-IN')}</strong></div>
          <div className="dash-kpi-card"><span>Total Orders</span><strong className="dash-kpi-val">{c.orderCount}</strong></div>
          <div className="dash-kpi-card"><span>Avg. Order Value</span><strong className="dash-kpi-val">₹{c.aov}</strong></div>
          <div className="dash-kpi-card"><span>Refunds / Cancels</span><strong className="dash-kpi-val">{c.refunds} / {c.cancels}</strong></div>
        </div>

        <div className="dash-split-2">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <section className="dash-panel">
              <div className="dash-panel-head"><h2>Order History ({c.orders.length})</h2></div>
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead><tr><th>Order</th><th>Date</th><th>Products</th><th>Amount</th><th>Payment</th><th>Status</th></tr></thead>
                  <tbody>
                    {c.orders.map((o) => (
                      <tr key={o.id} className="adm-row-click" onClick={() => onOpenOrder(o.id)}>
                        <td><strong>{o.id}</strong></td>
                        <td className="dash-muted">{o.createdAt}</td>
                        <td>{o.items.map((i) => i.title).join(', ')}</td>
                        <td><strong>₹{o.payment.finalAmount}</strong></td>
                        <td><StatusBadge value={o.payment.status} /></td>
                        <td><StatusBadge value={o.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <section className="dash-panel">
              <div className="dash-panel-head">
                <h2>Profile Details</h2>
                <button type="button" className="section-link" onClick={() => setEditDraft(editDraft ? null : { name: c.name, email: c.email, phone: c.phone })}>
                  {editDraft ? 'Cancel' : 'Edit'}
                </button>
              </div>
              {editDraft ? (
                <div className="dash-form">
                  <input value={editDraft.name} onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })} placeholder="Name" />
                  <input value={editDraft.email} onChange={(e) => setEditDraft({ ...editDraft, email: e.target.value })} placeholder="Email" />
                  <input value={editDraft.phone} onChange={(e) => setEditDraft({ ...editDraft, phone: e.target.value })} placeholder="Phone" />
                  <button
                    type="button"
                    className="btn-comic"
                    onClick={() => {
                      onUpdateCustomer(c.id, editDraft);
                      setEditDraft(null);
                      onNotify('Customer profile updated');
                    }}
                  >
                    Save Profile
                  </button>
                </div>
              ) : (
                <div className="adm-kv-col">
                  <div><span>Customer ID</span><strong>{c.id}</strong></div>
                  <div><span>Email</span><strong>{c.email}</strong></div>
                  <div><span>Phone</span><strong>{c.phone}</strong></div>
                  <div><span>Registered</span><strong>{c.registeredAt}</strong></div>
                  <div><span>First Order</span><strong>{c.firstOrder}</strong></div>
                  <div><span>Last Order</span><strong>{c.lastOrder}</strong></div>
                  <div><span>Top Categories</span><strong style={{ textTransform: 'capitalize' }}>{c.topCats.join(', ') || '—'}</strong></div>
                </div>
              )}
            </section>

            <section className="dash-panel">
              <div className="dash-panel-head"><h2>Saved Addresses</h2></div>
              <div style={{ fontSize: 12.5, lineHeight: 1.5 }}>
                <strong>Default Shipping Address</strong>
                <p style={{ margin: '2px 0 10px', color: '#4c473f' }}>{c.shippingAddress.line1}, {c.shippingAddress.city}, {c.shippingAddress.state} — {c.shippingAddress.pincode}</p>
                <strong>Billing Address</strong>
                <p style={{ margin: '2px 0 0', color: '#4c473f' }}>{c.billingAddress.line1}, {c.billingAddress.city}, {c.billingAddress.state} — {c.billingAddress.pincode}</p>
              </div>
            </section>

            <section className="dash-panel">
              <div className="dash-panel-head"><h2>Customer Notes</h2></div>
              <p style={{ fontSize: 12.5, color: '#4c473f', margin: '0 0 10px' }}>{c.notes || 'No notes recorded yet.'}</p>
              <div style={{ display: 'flex', gap: 6 }}>
                <input className="adm-inline-input" placeholder="Update internal note..." value={noteInput} onChange={(e) => setNoteInput(e.target.value)} />
                <button
                  type="button"
                  className="btn-ghost-dark"
                  onClick={() => {
                    if (!noteInput.trim()) return;
                    onUpdateCustomer(c.id, { notes: noteInput.trim() });
                    setNoteInput('');
                    onNotify('Customer note updated');
                  }}
                >
                  Save
                </button>
              </div>
            </section>
          </div>
        </div>

        {showExport && (
          <ExportModal
            title={`${c.name} Orders`}
            filename={`customer_${c.id}_orders`}
            rows={c.orders}
            columns={[
              { key: 'id', label: 'Order ID' },
              { key: 'createdAt', label: 'Date' },
              { key: 'items', label: 'Products', get: (o) => o.items.map((i) => i.title).join('; ') },
              { key: 'amount', label: 'Amount (₹)', get: (o) => o.payment.finalAmount },
              { key: 'payStatus', label: 'Payment', get: (o) => o.payment.status },
              { key: 'status', label: 'Status' },
            ]}
            onClose={() => setShowExport(false)}
            onDone={onNotify}
          />
        )}

        {blockTarget && (
          <ConfirmDialog
            title={blockTarget.status === 'Blocked' ? 'Activate Account' : 'Block Account'}
            message={`${blockTarget.status === 'Blocked' ? 'Reactivate' : 'Block'} ${blockTarget.name}'s account?`}
            confirmLabel={blockTarget.status === 'Blocked' ? 'Activate' : 'Block'}
            danger={blockTarget.status !== 'Blocked'}
            onConfirm={() => {
              onUpdateCustomer(blockTarget.id, { status: blockTarget.status === 'Blocked' ? 'Active' : 'Blocked' });
              setBlockTarget(null);
              onNotify('Customer status updated');
            }}
            onCancel={() => setBlockTarget(null)}
          />
        )}
      </div>
    );
  }

  const columns = [
    {
      key: 'name',
      label: 'Customer',
      sortable: true,
      render: (r) => (
        <div className="dash-cust-cell">
          <strong>{r.name}</strong>
          <span>{r.id}</span>
        </div>
      ),
    },
    { key: 'email', label: 'Contact', render: (r) => <div className="dash-cust-cell"><strong>{r.email}</strong><span>{r.phone}</span></div> },
    { key: 'orderCount', label: 'Orders', sortable: true },
    { key: 'spent', label: 'Total Spend', sortable: true, render: (r) => <strong>₹{r.spent.toLocaleString('en-IN')}</strong> },
    { key: 'aov', label: 'AOV', sortable: true, render: (r) => `₹${r.aov}` },
    { key: 'lastOrder', label: 'Last Order', sortable: true, render: (r) => <span className="dash-muted">{r.lastOrder}</span> },
    { key: 'registeredAt', label: 'Registered', sortable: true, render: (r) => <span className="dash-muted">{r.registeredAt}</span> },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> },
  ];

  return (
    <div className="dash-content">
      <div className="dash-panel">
        <div className="dash-panel-head">
          <div>
            <h2>Customers ({filtered.length})</h2>
            <p>Click any customer to open their full CRM profile &amp; lifetime analytics</p>
          </div>
          <button type="button" className="btn-ghost-dark" onClick={() => setShowExport(true)}><Download size={14} /> Export</button>
        </div>

        <div className="adm-filter-toolbar">
          <div className="adm-filter-top">
            <div className="adm-search-premium">
              <Search size={15} color="#6b6356" />
              <input placeholder="Search customer name, email, or phone..." value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="adm-fgroup" style={{ minWidth: 180 }}>
              <select value={segment} onChange={(e) => setSegment(e.target.value)}>
                <option value="All">All Segments</option>
                <option value="New">New (≤ 1 order)</option>
                <option value="Returning">Returning (2+ orders)</option>
                <option value="High-Value">High-Value (₹1,200+)</option>
              </select>
            </div>
            <div className="adm-fgroup" style={{ width: 130 }}>
              <input type="number" placeholder="Min Spend ₹" value={minSpend} onChange={(e) => setMinSpend(e.target.value)} />
            </div>
          </div>
        </div>

        <DataTable
          rows={filtered}
          columns={columns}
          onRowClick={(r) => {
            setActiveId(r.id);
            onOpenCustomer?.(r.id);
          }}
        />
      </div>

      {showExport && (
        <ExportModal
          title="Customers"
          filename="hangify_customers"
          rows={filtered}
          columns={[
            { key: 'id', label: 'ID' },
            { key: 'name', label: 'Name' },
            { key: 'email', label: 'Email' },
            { key: 'phone', label: 'Phone' },
            { key: 'orderCount', label: 'Orders' },
            { key: 'spent', label: 'Total Spend (₹)' },
            { key: 'aov', label: 'AOV (₹)' },
            { key: 'registeredAt', label: 'Registered' },
            { key: 'status', label: 'Status' },
          ]}
          onClose={() => setShowExport(false)}
          onDone={onNotify}
        />
      )}
    </div>
  );
}
