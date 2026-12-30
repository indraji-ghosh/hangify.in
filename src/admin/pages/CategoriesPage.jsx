import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Download, Edit3, Plus, Trash2, UploadCloud, X } from 'lucide-react';
import { api } from '../../api.js';
import { ConfirmDialog, DataTable, ExportModal, StatusBadge } from '../components/AdminUI.jsx';

const MAX_UPLOAD_DIM = 1400;

async function compressImageFile(file) {
  const rawUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_UPLOAD_DIM / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.86));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

const EMPTY_CAT = {
  name: '',
  slug: '',
  description: '',
  image: '',
  banner: '',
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
  const [uploadingField, setUploadingField] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploadProvider, setUploadProvider] = useState('');

  const handleUploadImage = async (field, file) => {
    if (!file) return;
    setUploadError('');
    setUploadingField(field);
    try {
      const dataUrl = await compressImageFile(file);
      const res = await api.uploadImage(dataUrl, 'categories', file.name);
      if (!res?.data?.url) throw new Error('No image URL returned');
      setEditing((prev) => (prev ? { ...prev, [field]: res.data.url } : prev));
      setUploadProvider(res.data.provider || 'uploaded');
      onNotify(
        res.data.provider === 'cloudinary'
          ? `${field === 'image' ? 'Thumbnail' : 'Banner'} uploaded to Cloudinary!`
          : `${field === 'image' ? 'Thumbnail' : 'Banner'} uploaded!`
      );
    } catch (err) {
      setUploadError(err.message || 'Image upload failed');
    } finally {
      setUploadingField('');
    }
  };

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
              </div>

              {uploadError && (
                <div style={{ background: '#fef2f2', border: '1.5px solid #dc2626', color: '#991b1b', borderRadius: 10, padding: '8px 10px', fontSize: 12, fontWeight: 700 }}>
                  {uploadError}
                </div>
              )}

              <div className="dash-form-2">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 800, color: '#2b2722' }}>
                    Category Thumbnail {uploadProvider && <span style={{ fontWeight: 700, color: '#15803d' }}>· {uploadProvider === 'cloudinary' ? 'Cloudinary' : 'Saved'}</span>}
                  </span>
                  {editing.image && (
                    <div style={{ position: 'relative', width: '100%', aspectRatio: '4 / 3', borderRadius: 10, overflow: 'hidden', border: '1.5px solid #d5ccb9', background: '#161616' }}>
                      <img src={editing.image} alt="Category thumbnail preview" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                      <button
                        type="button"
                        aria-label="Remove thumbnail"
                        onClick={() => setEditing({ ...editing, image: '' })}
                        style={{ position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 999, border: '1.5px solid #161616', background: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}
                      >
                        <X size={13} />
                      </button>
                    </div>
                  )}
                  <label className="btn-ghost-dark" style={{ cursor: 'pointer', justifyContent: 'center', width: '100%', fontSize: 11.5 }}>
                    <UploadCloud size={14} />
                    {uploadingField === 'image' ? 'Uploading...' : 'Upload Thumbnail'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      hidden
                      disabled={!!uploadingField}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (f) handleUploadImage('image', f);
                      }}
                    />
                  </label>
                  <input
                    placeholder="Or paste image URL"
                    value={editing.image}
                    onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 800, color: '#2b2722' }}>Banner Image (Optional)</span>
                  {editing.banner && (
                    <div style={{ position: 'relative', width: '100%', aspectRatio: '4 / 3', borderRadius: 10, overflow: 'hidden', border: '1.5px solid #d5ccb9', background: '#161616' }}>
                      <img src={editing.banner} alt="Category banner preview" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                      <button
                        type="button"
                        aria-label="Remove banner"
                        onClick={() => setEditing({ ...editing, banner: '' })}
                        style={{ position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 999, border: '1.5px solid #161616', background: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}
                      >
                        <X size={13} />
                      </button>
                    </div>
                  )}
                  <label className="btn-ghost-dark" style={{ cursor: 'pointer', justifyContent: 'center', width: '100%', fontSize: 11.5 }}>
                    <UploadCloud size={14} />
                    {uploadingField === 'banner' ? 'Uploading...' : 'Upload Banner'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      hidden
                      disabled={!!uploadingField}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (f) handleUploadImage('banner', f);
                      }}
                    />
                  </label>
                  <input
                    placeholder="Or paste banner URL"
                    value={editing.banner || ''}
                    onChange={(e) => setEditing({ ...editing, banner: e.target.value })}
                  />
                </div>
              </div>

              <div className="dash-form-2">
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
