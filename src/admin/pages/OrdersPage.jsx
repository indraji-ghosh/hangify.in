import { useMemo, useState } from 'react';
import { Download, Eye, Printer, RotateCcw, Search, SlidersHorizontal, X, XCircle } from 'lucide-react';
import {
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  SHIPPING_STATUSES,
} from '../seedData.js';
import { ConfirmDialog, DataTable, ExportModal, StatusBadge } from '../components/AdminUI.jsx';
import { printOrderDocument } from '../exportUtils.js';

export default function OrdersPage({
  orders,
  customers,
  products,
  settings,
  initialStatusFilter = 'All',
  onOpenOrder,
  onBulkUpdateStatus,
  onBulkCancel,
  onNotify,
}) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [payStatusFilter, setPayStatusFilter] = useState('All');
  const [shipStatusFilter, setShipStatusFilter] = useState('All');
  const [methodFilter, setMethodFilter] = useState('All');
  const [productFilter, setProductFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('Confirmed');
  const [showFilters, setShowFilters] = useState(true);
  const [showExport, setShowExport] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const activeFilters = [
    statusFilter !== 'All' && { key: 'status', label: `Status: ${statusFilter}`, clear: () => setStatusFilter('All') },
    payStatusFilter !== 'All' && { key: 'pay', label: `Payment: ${payStatusFilter}`, clear: () => setPayStatusFilter('All') },
    shipStatusFilter !== 'All' && { key: 'ship', label: `Shipping: ${shipStatusFilter}`, clear: () => setShipStatusFilter('All') },
    methodFilter !== 'All' && { key: 'method', label: `Mode: ${methodFilter}`, clear: () => setMethodFilter('All') },
    productFilter !== 'All' && {
      key: 'prod',
      label: `Product: ${products.find((p) => p.id === productFilter)?.title?.slice(0, 18) || productFilter}`,
      clear: () => setProductFilter('All'),
    },
    dateFilter && { key: 'date', label: `Date: ${dateFilter}`, clear: () => setDateFilter('') },
  ].filter(Boolean);

  const clearAllFilters = () => {
    setQuery('');
    setStatusFilter('All');
    setPayStatusFilter('All');
    setShipStatusFilter('All');
    setMethodFilter('All');
    setProductFilter('All');
    setDateFilter('');
  };

  const enriched = useMemo(
    () =>
      orders.map((o) => ({
        ...o,
        customer: customers.find((c) => c.id === o.customerId),
      })),
    [orders, customers]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched.filter((o) => {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (payStatusFilter !== 'All' && o.payment.status !== payStatusFilter) return false;
      if (shipStatusFilter !== 'All' && o.shipping.status !== shipStatusFilter) return false;
      if (methodFilter === 'COD' && o.payment.method !== 'COD') return false;
      if (methodFilter === 'Prepaid' && o.payment.method === 'COD') return false;
      if (productFilter !== 'All' && !o.items.some((i) => i.productId === productFilter)) return false;
      if (dateFilter && !o.createdAt.startsWith(dateFilter)) return false;
      if (q) {
        const hay = [
          o.id,
          o.customer?.name,
          o.customer?.phone,
          o.customer?.email,
          o.shipping.awb,
          ...o.items.map((i) => i.title),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enriched, query, statusFilter, payStatusFilter, shipStatusFilter, methodFilter, productFilter, dateFilter]);

  const exportCols = [
    { key: 'id', label: 'Order ID' },
    { key: 'createdAt', label: 'Date & Time' },
    { key: 'custName', label: 'Customer', get: (r) => r.customer?.name || 'Guest' },
    { key: 'custPhone', label: 'Phone', get: (r) => r.customer?.phone || '' },
    { key: 'product', label: 'Product(s)', get: (r) => r.items.map((i) => `${i.title} x${i.qty}`).join('; ') },
    { key: 'qty', label: 'Items', get: (r) => r.items.reduce((s, i) => s + i.qty, 0) },
    { key: 'total', label: 'Amount (₹)', get: (r) => r.payment.finalAmount },
    { key: 'method', label: 'Payment Method', get: (r) => r.payment.method },
    { key: 'payStatus', label: 'Payment Status', get: (r) => r.payment.status },
    { key: 'status', label: 'Order Status' },
    { key: 'shipStatus', label: 'Shipping Status', get: (r) => r.shipping.status },
    { key: 'awb', label: 'Tracking AWB', get: (r) => r.shipping.awb || '—' },
  ];

  const columns = [
    { key: 'id', label: 'Order ID', sortable: true, render: (r) => <strong>{r.id}</strong> },
    { key: 'createdAt', label: 'Date & Time', sortable: true, render: (r) => <span className="dash-muted">{r.createdAt}</span> },
    {
      key: 'customer',
      label: 'Customer',
      sortable: true,
      width: 190,
      minWidth: 190,
      sortValue: (r) => r.customer?.name || '',
      render: (r) => (
        <div className="dash-cust-cell" style={{ minWidth: 165 }}>
          <strong style={{ whiteSpace: 'nowrap' }}>{r.customer?.name || 'Guest'}</strong>
          <span style={{ whiteSpace: 'nowrap' }}>{r.customer?.phone || '—'}</span>
        </div>
      ),
    },
    {
      key: 'product',
      label: 'Product',
      width: 280,
      minWidth: 280,
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 255 }}>
          <img src={r.items[0]?.image} alt="" className="dash-prod-thumb" style={{ width: 54, height: 42 }} />
          <div className="dash-cust-cell" style={{ minWidth: 0 }}>
            <strong style={{ lineHeight: 1.3 }}>{r.items[0]?.title}</strong>
            <span>{r.items.length > 1 ? `+${r.items.length - 1} more` : r.items[0]?.variant}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'qty',
      label: 'Items',
      sortable: true,
      sortValue: (r) => r.items.reduce((s, i) => s + i.qty, 0),
      render: (r) => r.items.reduce((s, i) => s + i.qty, 0),
    },
    {
      key: 'amount',
      label: 'Total',
      sortable: true,
      sortValue: (r) => r.payment.finalAmount,
      render: (r) => <strong>₹{r.payment.finalAmount}</strong>,
    },
    { key: 'method', label: 'Method', render: (r) => <span className="dash-pay-pill">{r.payment.method}</span> },
    { key: 'payStatus', label: 'Payment', render: (r) => <StatusBadge value={r.payment.status} /> },
    { key: 'status', label: 'Order Status', sortable: true, render: (r) => <StatusBadge value={r.status} /> },
    { key: 'shipStatus', label: 'Shipping', render: (r) => <StatusBadge value={r.shipping.status} /> },
    { key: 'awb', label: 'Tracking #', render: (r) => <span style={{ fontFamily: 'monospace', fontSize: 11 }}>{r.shipping.awb || '—'}</span> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div style={{ display: 'flex', gap: 4 }}>
          <button type="button" className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => onOpenOrder(r.id)} title="Open order detail">
            <Eye size={14} />
          </button>
          <button type="button" className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => printOrderDocument('invoice', r, r.customer, settings)} title="Print invoice">
            <Printer size={14} />
          </button>
        </div>
      ),
    },
  ];

  const rowsToExport = selectedIds.length
    ? filtered.filter((r) => selectedIds.includes(r.id))
    : filtered;

  return (
    <div className="dash-content">
      <div className="dash-panel">
        <div className="dash-panel-head">
          <div>
            <h2>Orders ({filtered.length})</h2>
            <p>Click any row to open the full order &amp; shipping management page</p>
          </div>
          <button type="button" className="btn-comic" style={{ padding: '8px 14px', fontSize: 11.5 }} onClick={() => setShowExport(true)}>
            <Download size={14} /> Export {selectedIds.length ? `Selected (${selectedIds.length})` : 'Orders'}
          </button>
        </div>

        {/* Premium Filter Toolbar */}
        <div className="adm-filter-toolbar">
          <div className="adm-filter-top">
            <div className="adm-search-premium">
              <Search size={15} color="#6b6356" />
              <input
                type="text"
                placeholder="Search order ID, customer name, phone, email, or AWB..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button type="button" className="adm-search-clear" onClick={() => setQuery('')} aria-label="Clear search">
                  <X size={12} />
                </button>
              )}
            </div>

            <button
              type="button"
              className={`adm-filter-toggle ${showFilters ? 'active' : ''}`}
              onClick={() => setShowFilters((v) => !v)}
            >
              <SlidersHorizontal size={14} />
              Filters
              {activeFilters.length > 0 && <span className="adm-filter-count">{activeFilters.length}</span>}
            </button>

            {(activeFilters.length > 0 || query) && (
              <button type="button" className="adm-reset-btn" onClick={clearAllFilters}>
                <RotateCcw size={13} /> Reset
              </button>
            )}
          </div>

          <div className="adm-quick-segs" role="tablist" aria-label="Quick status filters">
            {['All', 'New', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled', 'Refunded'].map((st) => (
              <button
                key={st}
                type="button"
                role="tab"
                aria-selected={statusFilter === st}
                className={`adm-seg-btn ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>

          {showFilters && (
            <div className="adm-filter-grid">
              <div className="adm-fgroup">
                <label>Order Status</label>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="All">All Statuses</option>
                  {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="adm-fgroup">
                <label>Payment Status</label>
                <select value={payStatusFilter} onChange={(e) => setPayStatusFilter(e.target.value)}>
                  <option value="All">All Payments</option>
                  {PAYMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="adm-fgroup">
                <label>Shipping Status</label>
                <select value={shipStatusFilter} onChange={(e) => setShipStatusFilter(e.target.value)}>
                  <option value="All">All Shipments</option>
                  {SHIPPING_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="adm-fgroup">
                <label>Payment Mode</label>
                <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)}>
                  <option value="All">COD &amp; Prepaid</option>
                  <option value="COD">COD Only</option>
                  <option value="Prepaid">Prepaid Only</option>
                </select>
              </div>
              <div className="adm-fgroup">
                <label>Product</label>
                <select value={productFilter} onChange={(e) => setProductFilter(e.target.value)}>
                  <option value="All">All Products</option>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </div>
              <div className="adm-fgroup">
                <label>Order Date</label>
                <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} aria-label="Filter by date" />
              </div>
            </div>
          )}

          {activeFilters.length > 0 && (
            <div className="adm-active-pills">
              {activeFilters.map((f) => (
                <span className="adm-active-pill" key={f.key}>
                  {f.label}
                  <button type="button" onClick={f.clear} aria-label={`Remove ${f.label}`}>
                    <X size={11} strokeWidth={2.8} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <DataTable
          rows={filtered}
          columns={columns}
          selectable
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          onRowClick={(r) => onOpenOrder(r.id)}
          pageSize={8}
          bulkBar={
            <>
              <select value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)}>
                {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
              <button
                type="button"
                className="btn-ghost-dark"
                onClick={() => {
                  onBulkUpdateStatus(selectedIds, bulkStatus);
                  setSelectedIds([]);
                }}
              >
                Update Status
              </button>
              <button
                type="button"
                className="btn-ghost-dark"
                onClick={() => {
                  const first = filtered.find((o) => o.id === selectedIds[0]);
                  if (first) printOrderDocument('invoice', first, first.customer, settings);
                }}
              >
                <Printer size={13} /> Invoice
              </button>
              <button
                type="button"
                className="btn-ghost-dark"
                onClick={() => {
                  const first = filtered.find((o) => o.id === selectedIds[0]);
                  if (first) printOrderDocument('label', first, first.customer, settings);
                }}
              >
                <Printer size={13} /> Label
              </button>
              <button type="button" className="btn-ghost-dark" style={{ color: '#b91c1c' }} onClick={() => setConfirmCancel(true)}>
                <XCircle size={13} /> Cancel
              </button>
            </>
          }
        />
      </div>

      {showExport && (
        <ExportModal
          title="Orders"
          filename="hangify_orders"
          rows={rowsToExport}
          columns={exportCols}
          onClose={() => setShowExport(false)}
          onDone={onNotify}
        />
      )}

      {confirmCancel && (
        <ConfirmDialog
          title="Cancel Selected Orders"
          message={`Cancel ${selectedIds.length} selected order(s)? Orders already Delivered or Refunded will remain unchanged.`}
          confirmLabel="Cancel Orders"
          onConfirm={() => {
            onBulkCancel(selectedIds);
            setSelectedIds([]);
            setConfirmCancel(false);
          }}
          onCancel={() => setConfirmCancel(false)}
        />
      )}
    </div>
  );
}
