import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Download, Edit3, Plus, Trash2, X } from 'lucide-react';
import { ConfirmDialog, DataTable, ExportModal, StatusBadge } from '../components/AdminUI.jsx';

const EMPTY_CAT = {
  name: '',
  slug: '',
  description: '',
  image: '/images/cat_cars.jpg',
  banner: '/images/banner_2_porsche.jpg',
  parentId: '',
  seoTitle: '',
  seoDescription: '',
  displayOrder: 1,
  featured: false,
  status: 'Published',
};

export default function CategoriesPage({
  categories,
  products,
  onSaveCategory,
  onDeleteCategory,
  onBulkStatus,
  onReorder,
  onNotify,
}) {
  const [editing, setEditing] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [showExport, setShowExport] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [viewingCat, setViewingCat] = useState(null);

  const enriched = useMemo(
    () =>
      [...categories]
        .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))
        .map((c) => ({
          ...c,
          parentName: c.parentId ? categories.find((p) => p.id === c.parentId)?.name || '—' : 'Top Level',
          productCount: products.filter((p) => p.category === c.slug).length,
        })),
    [categories, products]
  );

  const columns = [
    {
      key: 'name',
      label: 'Category',
      sortable: true,
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <img src={r.image} alt={r.name} className="dash-prod-thumb" />
          <div className="dash-cust-cell">
            <strong>{r.parentId ? `↳ ${r.name}` : r.name}</strong>
            <span>/{r.slug}</span>
          </div>
        </div>
      ),
    },
    { key: 'parentName', label: 'Parent' },
    {
      key: 'productCount',
      label: 'Products',
      sortable: true,
      render: (r) => (
        <button type="button" className="section-link" onClick={() => setViewingCat(r)}>
          {r.productCount} item{r.productCount === 1 ? '' : 's'}
        </button>
      ),
    },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    {
      key: 'displayOrder',
      label: 'Order',
      sortable: true,
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <strong>{r.displayOrder}</strong>
          <button type="button" className="icon-btn" style={{ width: 24, height: 24 }} onClick={() => onReorder(r.id, -1)} aria-label="Move up"><ArrowUp size={12} /></button>
          <button type="button" className="icon-btn" style={{ width: 24, height: 24 }} onClick={() => onReorder(r.id, 1)} aria-label="Move down"><ArrowDown size={12} /></button>
        </div>
      ),
    },
    { key: 'createdAt', label: 'Created', render: (r) => <span className="dash-muted">{r.createdAt}</span> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div style={{ display: 'flex', gap: 4 }}>
          <button type="button" className="icon-btn" style={{ width: 29, height: 29 }} onClick={() => setEditing({ ...r, parentId: r.parentId || '' })}><Edit3 size={14} /></button>
          <button type="button" className="icon-btn" style={{ width: 29, height: 29, color: '#b91c1c' }} onClick={() => setDeleteTarget(r)}><Trash2 size={14} /></button>
        </div>
      ),
    },
  ];

  const handleSave = (e) => {
    e.preventDefault();
    if (!editing.name.trim()) return;
    const isNew = !categories.some((c) => c.id === editing.id);
    const slug = (editing.slug || editing.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    onSaveCategory(
      {
        ...editing,
        id: isNew ? `cat-${slug}-${Math.floor(10 + Math.random() * 89)}` : editing.id,
        slug,
        parentId: editing.parentId || null,
        displayOrder: Number(editing.displayOrder) || categories.length + 1,
        createdAt: editing.createdAt || new Date().toISOString().slice(0, 10),
      },
      isNew
    );
    setEditing(null);
    onNotify(isNew ? 'Category created!' : 'Category updated!');
  };

  return (
    <div className="dash-content">
      <div className="dash-panel">
        <div className="dash-panel-head">
          <div>
            <h2>Categories &amp; Subcategories ({categories.length})</h2>
            <p>Organize A4 poster collections with nested parent/child categories &amp; SEO</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn-ghost-dark" onClick={() => setShowExport(true)}><Download size={14} /> Export</button>
            <button type="button" className="btn-comic" style={{ padding: '8px 14px', fontSize: 11.5 }} onClick={() => setEditing({ ...EMPTY_CAT, displayOrder: categories.length + 1 })}>
              <Plus size={14} /> Add Category
            </button>
          </div>
        </div>

        <DataTable
          rows={enriched}
          columns={columns}
          selectable
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          bulkBar={
            <>
              <button type="button" className="btn-ghost-dark" onClick={() => { onBulkStatus(selectedIds, 'Published'); setSelectedIds([]); }}>Publish Selected</button>
              <button type="button" className="btn-ghost-dark" onClick={() => { onBulkStatus(selectedIds, 'Draft'); setSelectedIds([]); }}>Unpublish Selected</button>
            </>
          }
        />
      </div>

      {editing && (
        <div className="backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setEditing(null)}>
          <div className="modal-card" style={{ maxWidth: 560 }}>
            <div className="modal-header">
              <h2>{editing.id ? 'EDIT CATEGORY' : 'NEW CATEGORY'}</h2>
              <button type="button" className="icon-btn" onClick={() => setEditing(null)}><X size={20} /></button>
            </div>
            <form className="modal-body dash-form" onSubmit={handleSave}>
              <div className="dash-form-2">
                <label>Category Name<input required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></label>
                <label>Slug<input value={editing.slug} placeholder="auto" onChange={(e) => setEditing({ ...editing, slug: e.target.value })} /></label>
              </div>
              <label>Description<textarea rows={2} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></label>
              <div className="dash-form-2">
                <label>
                  Parent Category
                  <select value={editing.parentId} onChange={(e) => setEditing({ ...editing, parentId: e.target.value })}>
                    <option value="">None (Top Level)</option>
                    {categories.filter((c) => c.id !== editing.id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
                <label>Display Order<input type="number" value={editing.displayOrder} onChange={(e) => setEditing({ ...editing, displayOrder: e.target.value })} /></label>
                <label>Thumbnail URL<input value={editing.image} onChange={(e) => setEditing({ ...editing, image: e.target.value })} /></label>
                <label>Banner URL<input value={editing.banner || ''} onChange={(e) => setEditing({ ...editing, banner: e.target.value })} /></label>
                <label>Status<select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}><option>Published</option><option>Draft</option></select></label>
              </div>
              <div className="dash-form-2">
                <label>SEO Title<input value={editing.seoTitle || ''} onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })} /></label>
                <label>SEO Description<input value={editing.seoDescription || ''} onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })} /></label>
              </div>
              <label className="adm-toggle-row"><input type="checkbox" checked={!!editing.featured} onChange={(e) => setEditing({ ...editing, featured: e.target.checked })} /><span>Featured Category on Homepage</span></label>
              <button type="submit" className="btn-comic btn-comic-rect">Save Category</button>
            </form>
          </div>
        </div>
      )}

      {viewingCat && (
        <div className="backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setViewingCat(null)}>
          <div className="modal-card" style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <h2>{viewingCat.name.toUpperCase()} PRODUCTS</h2>
              <button type="button" className="icon-btn" onClick={() => setViewingCat(null)}><X size={20} /></button>
            </div>
            <div className="modal-body adm-feed">
              {products.filter((p) => p.category === viewingCat.slug).length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: '#5a554c' }}>No products assigned to this category yet.</p>
              ) : (
                products.filter((p) => p.category === viewingCat.slug).map((p) => (
                  <div className="adm-feed-item" key={p.id}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <img src={p.image} alt="" className="dash-prod-thumb" />
                      <div><strong>{p.title}</strong><span>₹{p.price} · {p.format}</span></div>
                    </div>
                    <StatusBadge value={p.status || 'Published'} />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {showExport && (
        <ExportModal
          title="Categories"
          filename="hangify_categories"
          rows={enriched}
          columns={[
            { key: 'name', label: 'Name' },
            { key: 'slug', label: 'Slug' },
            { key: 'parentName', label: 'Parent' },
            { key: 'productCount', label: 'Products' },
            { key: 'status', label: 'Status' },
            { key: 'displayOrder', label: 'Order' },
            { key: 'createdAt', label: 'Created' },
          ]}
          onClose={() => setShowExport(false)}
          onDone={onNotify}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete Category"
          message={`Delete category "${deleteTarget.name}"? Products inside won't be deleted.`}
          confirmLabel="Delete"
          onConfirm={() => { onDeleteCategory(deleteTarget.id); setDeleteTarget(null); }}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
