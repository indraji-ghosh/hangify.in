import { useMemo, useState } from 'react';
import { Check, Download, EyeOff, MessageSquare, Star, Trash2, X } from 'lucide-react';
import { ConfirmDialog, DataTable, ExportModal, StatusBadge } from '../components/AdminUI.jsx';

export default function ReviewsPage({
  reviews,
  products,
  onUpdateReview,
  onDeleteReview,
  onNotify,
}) {
  const [ratingFilter, setRatingFilter] = useState('All');
  const [productFilter, setProductFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [showExport, setShowExport] = useState(false);

  const enriched = useMemo(
    () =>
      reviews.map((r) => ({
        ...r,
        product: products.find((p) => p.id === r.productId),
      })),
    [reviews, products]
  );

  const filtered = useMemo(
    () =>
      enriched.filter((r) => {
        if (ratingFilter !== 'All' && r.rating !== Number(ratingFilter)) return false;
        if (productFilter !== 'All' && r.productId !== productFilter) return false;
        if (statusFilter !== 'All' && r.status !== statusFilter) return false;
        return true;
      }),
    [enriched, ratingFilter, productFilter, statusFilter]
  );

  const columns = [
    {
      key: 'product',
      label: 'Product',
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          {r.product?.image && <img src={r.product.image} alt="" className="dash-prod-thumb" />}
          <div className="dash-cust-cell">
            <strong>{r.product?.title || r.productId}</strong>
            <span>by {r.customerName}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'rating',
      label: 'Rating',
      sortable: true,
      render: (r) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 800 }}>
          {r.rating} <Star size={12} fill="#ffc71f" color="#111" />
        </span>
      ),
    },
    {
      key: 'text',
      label: 'Review',
      render: (r) => (
        <div style={{ maxWidth: 280 }}>
          <div style={{ fontSize: 12, lineHeight: 1.4 }}>{r.text}</div>
          {r.reply && <div style={{ fontSize: 11, color: '#15803d', fontWeight: 700, marginTop: 3 }}>Reply: {r.reply}</div>}
          {r.images?.length > 0 && <span className="adm-mini-chip" style={{ marginTop: 4 }}>{r.images.length} photo(s)</span>}
        </div>
      ),
    },
    { key: 'date', label: 'Date', sortable: true, render: (r) => <span className="dash-muted">{r.date}</span> },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
          <StatusBadge value={r.status} />
          {r.featured && <span className="save-pill">Featured</span>}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          <button type="button" className="icon-btn" style={{ width: 28, height: 28, color: '#15803d' }} title="Approve" onClick={() => { onUpdateReview(r.id, { status: 'Approved' }); onNotify('Review approved'); }}><Check size={14} /></button>
          <button type="button" className="icon-btn" style={{ width: 28, height: 28, color: '#b45309' }} title="Hide" onClick={() => { onUpdateReview(r.id, { status: 'Hidden' }); onNotify('Review hidden'); }}><EyeOff size={14} /></button>
          <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} title="Feature on storefront" onClick={() => { onUpdateReview(r.id, { featured: !r.featured }); onNotify(r.featured ? 'Unfeatured' : 'Featured on storefront'); }}><Star size={14} fill={r.featured ? '#ffc71f' : 'none'} /></button>
          <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} title="Reply" onClick={() => { setReplyingTo(r); setReplyText(r.reply || ''); }}><MessageSquare size={14} /></button>
          <button type="button" className="icon-btn" style={{ width: 28, height: 28, color: '#b91c1c' }} title="Delete" onClick={() => setDeleteTarget(r)}><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="dash-content">
      <div className="dash-panel">
        <div className="dash-panel-head">
          <div>
            <h2>Product Reviews ({filtered.length})</h2>
            <p>Linked directly to existing Hangify catalog products</p>
          </div>
          <button type="button" className="btn-ghost-dark" onClick={() => setShowExport(true)}><Download size={14} /> Export</button>
        </div>

        <div className="adm-filter-toolbar">
          <div className="adm-filter-grid flat">
            <div className="adm-fgroup">
              <label>Star Rating</label>
              <select value={ratingFilter} onChange={(e) => setRatingFilter(e.target.value)}>
                <option value="All">All Ratings</option>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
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
              <label>Approval Status</label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="All">All Statuses</option>
                <option>Approved</option><option>Pending</option><option>Hidden</option><option>Rejected</option>
              </select>
            </div>
          </div>
        </div>

        <DataTable rows={filtered} columns={columns} />
      </div>

      {replyingTo && (
        <div className="backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setReplyingTo(null)}>
          <div className="modal-card" style={{ maxWidth: 460 }}>
            <div className="modal-header">
              <h2>REPLY TO REVIEW</h2>
              <button type="button" className="icon-btn" onClick={() => setReplyingTo(null)}><X size={20} /></button>
            </div>
            <div className="modal-body dash-form">
              <p style={{ margin: 0, fontSize: 12.5, color: '#4c473f' }}>"{replyingTo.text}" — <strong>{replyingTo.customerName}</strong></p>
              <textarea rows={3} placeholder="Write a warm public reply..." value={replyText} onChange={(e) => setReplyText(e.target.value)} />
              <button
                type="button"
                className="btn-comic btn-comic-rect"
                onClick={() => {
                  onUpdateReview(replyingTo.id, { reply: replyText.trim(), status: 'Approved' });
                  setReplyingTo(null);
                  onNotify('Reply published!');
                }}
              >
                Post Reply
              </button>
            </div>
          </div>
        </div>
      )}

      {showExport && (
        <ExportModal
          title="Reviews"
          filename="hangify_reviews"
          rows={filtered}
          columns={[
            { key: 'customerName', label: 'Customer' },
            { key: 'product', label: 'Product', get: (r) => r.product?.title || r.productId },
            { key: 'rating', label: 'Rating' },
            { key: 'text', label: 'Review Text' },
            { key: 'status', label: 'Status' },
            { key: 'date', label: 'Date' },
          ]}
          onClose={() => setShowExport(false)}
          onDone={onNotify}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete Review"
          message="Permanently delete this customer review?"
          confirmLabel="Delete"
          onConfirm={() => { onDeleteReview(deleteTarget.id); setDeleteTarget(null); }}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
