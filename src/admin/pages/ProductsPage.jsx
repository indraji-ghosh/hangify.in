import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Copy,
  Download,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api } from '../../api.js';
import { ConfirmDialog, DataTable, ExportModal, StatusBadge } from '../components/AdminUI.jsx';

const PRESET_IMAGES = [
  '/images/prod_porsche_setup.jpg',
  '/images/prod_jdm_wall.jpg',
  '/images/prod_anime_trio.jpg',
  '/images/prod_quotes_trio.jpg',
  '/images/prod_music_trio.jpg',
  '/images/prod_gaming_trio.jpg',
  '/images/prod_botanical_oak.jpg',
  '/images/prod_sports_setup.jpg',
  '/images/hero_cars_studio.jpg',
  '/images/banner1.webp',
  '/images/banner_2_porsche.jpg',
  '/images/banner_3_aesthetic.jpg',
];

function emptyProduct(categories) {
  return {
    title: '',
    slug: '',
    sku: `FC-${Math.floor(1000 + Math.random() * 8999)}`,
    category: categories[0]?.slug || 'cars',
    subcategory: '',
    collection: 'Apex Series',
    shortDescription: '',
    description: '',
    tags: '',
    status: 'Published',
    image: PRESET_IMAGES[0],
    gallery: [{ url: PRESET_IMAGES[0], alt: 'Main product view' }],
    price: 499,
    mrp: 699,
    costPrice: 210,
    taxRate: 12,
    promoPrice: '',
    format: '3 × A4 Framed Set',
    seoTitle: '',
    seoDescription: '',
    featured: false,
    isBestSeller: false,
    isNewLaunch: true,
    badge: 'New',
    variants: [
      { id: 'v-1', size: 'A4', frame: 'Framed', color: 'Matte Black', material: 'Engineered Wood', sku: 'FC-A4-MB', price: 499 },
      { id: 'v-2', size: 'A3', frame: 'Framed', color: 'Matte Black', material: 'Engineered Wood', sku: 'FC-A3-MB', price: 749 },
      { id: 'v-3', size: 'A4', frame: 'Unframed', color: 'None', material: '300 GSM Matte', sku: 'FC-A4-NF', price: 319 },
    ],
  };
}

export default function ProductsPage({
  products,
  orders,
  categories,
  openCreateNonce,
  onSaveProduct,
  onDeleteProduct,
  onBulkUpdateProducts,
  onNotify,
}) {
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [bestOnly, setBestOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkCat, setBulkCat] = useState(categories[0]?.slug || 'cars');
  const [bulkStatus, setBulkStatus] = useState('Published');
  const [bulkDelta, setBulkDelta] = useState('0');
  const [editing, setEditing] = useState(() => (openCreateNonce ? emptyProduct(categories) : null));
  const [lastNonce, setLastNonce] = useState(openCreateNonce || 0);
  const [showExport, setShowExport] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [uploadingImg, setUploadingImg] = useState(false);

  const handleUploadProductImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploadingImg(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await api.uploadImage(dataUrl, 'products', file.name);
      const nextGallery = [...(editing.gallery || []), { url: res.data.url, alt: editing.title || file.name }];
      setEditing({ ...editing, gallery: nextGallery, image: nextGallery[0]?.url || res.data.url });
      onNotify('Uploaded image to Cloudinary!');
    } catch (err) {
      onNotify(`Upload failed: ${err.message}`);
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  };

  if (openCreateNonce && openCreateNonce !== lastNonce) {
    setLastNonce(openCreateNonce);
    setEditing(emptyProduct(categories));
  }

  const analyticsByProd = useMemo(() => {
    const map = {};
    orders.forEach((o) => {
      if (['Cancelled', 'Refunded'].includes(o.status)) return;
      o.items.forEach((i) => {
        if (!map[i.productId]) map[i.productId] = { orders: 0, units: 0, revenue: 0, variants: {} };
        map[i.productId].orders += 1;
        map[i.productId].units += i.qty;
        map[i.productId].revenue += i.unitPrice * i.qty;
        const vk = `${i.size} ${i.frame} ${i.variant}`;
        map[i.productId].variants[vk] = (map[i.productId].variants[vk] || 0) + i.qty;
      });
    });
    return map;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'All' && p.category !== catFilter) return false;
      if (statusFilter !== 'All' && (p.status || 'Published') !== statusFilter) return false;
      if (bestOnly && !p.isBestSeller) return false;
      if (maxPrice !== '' && p.price > Number(maxPrice)) return false;
      if (q && !`${p.title} ${p.sku || ''} ${p.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, query, catFilter, statusFilter, bestOnly, maxPrice]);

  const exportCols = [
    { key: 'id', label: 'Product ID' },
    { key: 'sku', label: 'SKU', get: (r) => r.sku || r.id },
    { key: 'title', label: 'Product Name' },
    { key: 'category', label: 'Category' },
    { key: 'price', label: 'Selling Price (₹)' },
    { key: 'mrp', label: 'MRP (₹)' },
    { key: 'units', label: 'Units Sold', get: (r) => analyticsByProd[r.id]?.units || 0 },
    { key: 'revenue', label: 'Revenue (₹)', get: (r) => analyticsByProd[r.id]?.revenue || 0 },
    { key: 'status', label: 'Status', get: (r) => r.status || 'Published' },
    { key: 'createdAt', label: 'Created Date', get: (r) => r.createdAt || '—' },
  ];

  const columns = [
    {
      key: 'image',
      label: 'Product',
      sortable: true,
      sortValue: (r) => r.title,
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <img src={r.image} alt={r.title} className="dash-prod-thumb" />
          <div className="dash-cust-cell">
            <strong>{r.title}</strong>
            <span>{r.id} · {r.sku || 'FC-SKU'}</span>
          </div>
        </div>
      ),
    },
    { key: 'category', label: 'Category', sortable: true, render: (r) => <span style={{ textTransform: 'capitalize', fontWeight: 700 }}>{r.category}</span> },
    {
      key: 'price',
      label: 'Price',
      sortable: true,
      render: (r) => (
        <div>
          <strong>₹{r.price}</strong> <span className="price-old" style={{ fontSize: 11 }}>₹{r.mrp}</span>
          <div style={{ fontSize: 10, color: '#15803d', fontWeight: 800 }}>
            {Math.round(((r.mrp - r.price) / Math.max(1, r.mrp)) * 100)}% off
          </div>
        </div>
      ),
    },
    {
      key: 'units',
      label: 'Sold',
      sortable: true,
      sortValue: (r) => analyticsByProd[r.id]?.units || 0,
      render: (r) => analyticsByProd[r.id]?.units || 0,
    },
    {
      key: 'revenue',
      label: 'Revenue',
      sortable: true,
      sortValue: (r) => analyticsByProd[r.id]?.revenue || 0,
      render: (r) => <strong>₹{(analyticsByProd[r.id]?.revenue || 0).toLocaleString('en-IN')}</strong>,
    },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status || 'Published'} /> },
    { key: 'createdAt', label: 'Created', sortable: true, render: (r) => <span className="dash-muted">{r.createdAt || '2026-12-01'}</span> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            type="button"
            className="icon-btn"
            style={{ width: 29, height: 29 }}
            title="Edit product"
            onClick={() =>
              setEditing({
                ...emptyProduct(categories),
                ...r,
                tags: Array.isArray(r.tags) ? r.tags.join(', ') : r.tags || '',
              })
            }
          >
            <Edit3 size={14} />
          </button>
          <button
            type="button"
            className="icon-btn"
            style={{ width: 29, height: 29 }}
            title="Duplicate product"
            onClick={() => {
              const dup = {
                ...r,
                id: `${r.id}-copy-${Math.floor(10 + Math.random() * 89)}`,
                title: `${r.title} (Copy)`,
                status: 'Draft',
                createdAt: new Date().toISOString().slice(0, 10),
              };
              onSaveProduct(dup, true);
              onNotify('Product duplicated as Draft');
            }}
          >
            <Copy size={14} />
          </button>
          <button
            type="button"
            className="icon-btn"
            style={{ width: 29, height: 29, color: '#b91c1c' }}
            title="Delete product"
            onClick={() => setDeleteTarget(r)}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  // ============== FULL ADD / EDIT PRODUCT FORM ==============
  if (editing) {
    const isNew = !products.some((p) => p.id === editing.id);
    const prodStats = editing.id ? analyticsByProd[editing.id] : null;
    const discountPct = editing.mrp > 0 ? Math.round(((editing.mrp - editing.price) / editing.mrp) * 100) : 0;

    const handleSubmit = (e) => {
      e.preventDefault();
      if (!editing.title.trim()) return;
      const slug = (editing.slug || editing.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const finalProd = {
        ...editing,
        id: isNew ? `${slug}-${Math.floor(100 + Math.random() * 899)}` : editing.id,
        slug,
        price: Math.max(99, Number(editing.price) || 499),
        mrp: Math.max(Number(editing.price) || 499, Number(editing.mrp) || 699),
        costPrice: Number(editing.costPrice) || 0,
        taxRate: Number(editing.taxRate) || 12,
        tags: String(editing.tags || '').split(',').map((t) => t.trim()).filter(Boolean),
        image: editing.gallery?.[0]?.url || editing.image,
        createdAt: editing.createdAt || new Date().toISOString().slice(0, 10),
      };
      onSaveProduct(finalProd, isNew);
      setEditing(null);
      onNotify(isNew ? 'Product created & synced to storefront!' : 'Product updated!');
    };

    return (
      <div className="dash-content">
        <div className="adm-od-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button type="button" className="btn-ghost-dark" onClick={() => setEditing(null)}>
              <ArrowLeft size={14} /> Back to Products
            </button>
            <h2 className="comic-title" style={{ fontSize: 26 }}>
              {isNew ? 'ADD NEW PRODUCT' : `EDIT: ${editing.title}`}
            </h2>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="dash-split-2">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Basic Info */}
            <section className="dash-panel dash-form">
              <h2 style={{ margin: '0 0 6px', fontSize: 15 }}>Basic Information</h2>
              <label>
                Product Title
                <input required value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} placeholder="e.g. Skyline GT-R Wall Trio" />
              </label>
              <div className="dash-form-2">
                <label>URL Slug<input value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} placeholder="auto-generated" /></label>
                <label>SKU<input value={editing.sku} onChange={(e) => setEditing({ ...editing, sku: e.target.value })} /></label>
                <label>
                  Category
                  <select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })}>
                    {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
                  </select>
                </label>
                <label>Subcategory<input value={editing.subcategory || ''} onChange={(e) => setEditing({ ...editing, subcategory: e.target.value })} /></label>
                <label>Format Label<input value={editing.format} onChange={(e) => setEditing({ ...editing, format: e.target.value })} /></label>
              </div>
              <label>Short Description<input value={editing.shortDescription || ''} onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })} /></label>
              <label>Full Description<textarea rows={3} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></label>
              <label>Tags (comma separated)<input value={editing.tags} onChange={(e) => setEditing({ ...editing, tags: e.target.value })} placeholder="cars, porsche, a4" /></label>
            </section>

            {/* Product Images */}
            <section className="dash-panel">
              <div className="dash-panel-head">
                <div><h2>Product Images &amp; Wall Mockups</h2><p>First image is the primary storefront thumbnail</p></div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <label className="btn-comic" style={{ cursor: 'pointer', padding: '7px 12px', fontSize: 11 }}>
                    <Upload size={13} />
                    {uploadingImg ? 'Uploading...' : 'Upload to Cloudinary'}
                    <input type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={uploadingImg} onChange={handleUploadProductImage} />
                  </label>
                  <button
                    type="button"
                    className="btn-ghost-dark"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        gallery: [...(editing.gallery || []), { url: PRESET_IMAGES[1], alt: '' }],
                      })
                    }
                  >
                    <Plus size={13} /> Add Preset
                  </button>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(editing.gallery || []).map((img, i) => (
                  <div key={i} className="adm-img-row">
                    <img src={img.url} alt="" className="dash-prod-thumb" />
                    <select
                      value={img.url}
                      onChange={(e) => {
                        const next = [...editing.gallery];
                        next[i] = { ...next[i], url: e.target.value };
                        setEditing({ ...editing, gallery: next, image: i === 0 ? e.target.value : editing.image });
                      }}
                    >
                      {!PRESET_IMAGES.includes(img.url) && (
                        <option value={img.url}>
                          {img.url.includes('res.cloudinary.com')
                            ? `${img.url.split('/').pop()} (Cloudinary)`
                            : `${img.url.split('/').pop()} (Generated Mockup)`}
                        </option>
                      )}
                      {PRESET_IMAGES.map((u) => <option key={u} value={u}>{u.split('/').pop()}</option>)}
                    </select>
                    <input
                      placeholder="Alt text"
                      value={img.alt}
                      onChange={(e) => {
                        const next = [...editing.gallery];
                        next[i] = { ...next[i], alt: e.target.value };
                        setEditing({ ...editing, gallery: next });
                      }}
                    />
                    {editing.gallery.length > 1 && (
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ width: 28, height: 28 }}
                        onClick={() => {
                          const next = editing.gallery.filter((_, idx) => idx !== i);
                          setEditing({ ...editing, gallery: next, image: next[0]?.url || editing.image });
                        }}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>

          </div>

          {/* Right Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <section className="dash-panel dash-form">
              <h2 style={{ margin: '0 0 6px', fontSize: 15 }}>Pricing &amp; Tax</h2>
              <div className="dash-form-2">
                <label>Selling Price (₹)<input type="number" required value={editing.price} onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })} /></label>
                <label>Compare-at MRP (₹)<input type="number" required value={editing.mrp} onChange={(e) => setEditing({ ...editing, mrp: Number(e.target.value) })} /></label>
                <label>Cost Price (Internal ₹)<input type="number" value={editing.costPrice} onChange={(e) => setEditing({ ...editing, costPrice: Number(e.target.value) })} /></label>
                <label>GST Rate (%)<input type="number" value={editing.taxRate} onChange={(e) => setEditing({ ...editing, taxRate: Number(e.target.value) })} /></label>
              </div>
              <div className="adm-rate-box" style={{ margin: 0 }}>
                Discount: <strong>{discountPct}% OFF</strong> · Est. Gross Margin: <strong>₹{Math.max(0, (editing.price || 0) - (editing.costPrice || 0))}</strong>
              </div>
            </section>

            <section className="dash-panel dash-form">
              <h2 style={{ margin: '0 0 6px', fontSize: 15 }}>Publication &amp; Badges</h2>
              <div className="dash-form-2">
                <label>
                  Status
                  <select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                    <option>Published</option><option>Draft</option><option>Archived</option>
                  </select>
                </label>
                <label>
                  Badge
                  <select value={editing.badge} onChange={(e) => setEditing({ ...editing, badge: e.target.value })}>
                    <option>Best Seller</option><option>New</option><option>Hot</option><option>Top Rated</option>
                  </select>
                </label>
              </div>
              <label className="adm-toggle-row"><input type="checkbox" checked={!!editing.featured} onChange={(e) => setEditing({ ...editing, featured: e.target.checked })} /><span>Featured Product</span></label>
              <label className="adm-toggle-row"><input type="checkbox" checked={!!editing.isBestSeller} onChange={(e) => setEditing({ ...editing, isBestSeller: e.target.checked })} /><span>Best-Seller Badge</span></label>
              <label className="adm-toggle-row"><input type="checkbox" checked={!!editing.isNewLaunch} onChange={(e) => setEditing({ ...editing, isNewLaunch: e.target.checked })} /><span>New-Arrival Badge</span></label>
              <label>SEO Title<input value={editing.seoTitle || ''} onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })} /></label>
              <label>SEO Description<textarea rows={2} value={editing.seoDescription || ''} onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })} /></label>
            </section>

            {!isNew && prodStats && (
              <section className="dash-panel">
                <h2 style={{ margin: '0 0 10px', fontSize: 15 }}>Product Analytics</h2>
                <div className="adm-kv-col">
                  <div><span>Total Orders</span><strong>{prodStats.orders}</strong></div>
                  <div><span>Units Sold</span><strong>{prodStats.units}</strong></div>
                  <div><span>Total Revenue</span><strong>₹{prodStats.revenue.toLocaleString('en-IN')}</strong></div>
                  <div><span>Avg. Selling Price</span><strong>₹{Math.round(prodStats.revenue / Math.max(1, prodStats.units))}</strong></div>
                </div>
              </section>
            )}

            <button type="submit" className="btn-comic btn-comic-rect" style={{ padding: 14 }}>
              {isNew ? 'Publish Product' : 'Save Product Changes'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="dash-content">
      <div className="dash-panel">
        <div className="dash-panel-head">
          <div>
            <h2>Products ({filtered.length})</h2>
            <p>Manage catalog, pricing, variants, SEO &amp; badges (no warehouse stock tracking)</p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn-ghost-dark" onClick={() => setShowExport(true)}>
              <Download size={14} /> Export
            </button>
            <button type="button" className="btn-comic" style={{ padding: '8px 14px', fontSize: 11.5 }} onClick={() => setEditing(emptyProduct(categories))}>
              <Plus size={14} /> Add Product
            </button>
          </div>
        </div>

        <div className="adm-filter-toolbar">
          <div className="adm-filter-top">
            <div className="adm-search-premium">
              <Search size={15} color="#6b6356" />
              <input placeholder="Search product name, SKU, or category..." value={query} onChange={(e) => setQuery(e.target.value)} />
              {query && (
                <button type="button" className="adm-search-clear" onClick={() => setQuery('')} aria-label="Clear search">
                  <X size={12} />
                </button>
              )}
            </div>
            {(query || catFilter !== 'All' || statusFilter !== 'All' || bestOnly || maxPrice !== '') && (
              <button
                type="button"
                className="adm-reset-btn"
                onClick={() => { setQuery(''); setCatFilter('All'); setStatusFilter('All'); setBestOnly(false); setMaxPrice(''); }}
              >
                <RotateCcw size={13} /> Reset
              </button>
            )}
          </div>
          <div className="adm-filter-grid">
            <div className="adm-fgroup">
              <label>Category</label>
              <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
                <option value="All">All Categories</option>
                {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>
            </div>
            <div className="adm-fgroup">
              <label>Status</label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="All">All Statuses</option>
                <option>Published</option><option>Draft</option><option>Archived</option>
              </select>
            </div>
            <div className="adm-fgroup">
              <label>Max Price (₹)</label>
              <input type="number" placeholder="Any price" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
            </div>
            <div className="adm-fgroup" style={{ justifyContent: 'flex-end' }}>
              <label className="adm-toggle-row" style={{ height: 36, background: '#fff', border: '1.5px solid #2b2722', borderRadius: 10, padding: '0 10px' }}>
                <input type="checkbox" checked={bestOnly} onChange={(e) => setBestOnly(e.target.checked)} />
                <span style={{ fontSize: 12 }}>Best Sellers Only</span>
              </label>
            </div>
          </div>
        </div>

        <DataTable
          rows={filtered}
          columns={columns}
          selectable
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          bulkBar={
            <>
              <select value={bulkCat} onChange={(e) => setBulkCat(e.target.value)}>
                {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>
              <button type="button" className="btn-ghost-dark" onClick={() => { onBulkUpdateProducts(selectedIds, { category: bulkCat }); setSelectedIds([]); }}>
                Set Category
              </button>
              <select value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)}>
                <option>Published</option><option>Draft</option><option>Archived</option>
              </select>
              <button type="button" className="btn-ghost-dark" onClick={() => { onBulkUpdateProducts(selectedIds, { status: bulkStatus }); setSelectedIds([]); }}>
                Set Status
              </button>
              <input type="number" placeholder="+/- ₹" value={bulkDelta} onChange={(e) => setBulkDelta(e.target.value)} style={{ width: 68, padding: '5px 8px', borderRadius: 999, border: '1.5px solid #111' }} />
              <button type="button" className="btn-ghost-dark" onClick={() => { onBulkUpdateProducts(selectedIds, { priceDelta: Number(bulkDelta) || 0 }); setSelectedIds([]); }}>
                Adjust ₹
              </button>
            </>
          }
        />
      </div>

      {showExport && (
        <ExportModal
          title="Products"
          filename="hangify_products"
          rows={selectedIds.length ? filtered.filter((p) => selectedIds.includes(p.id)) : filtered}
          columns={exportCols}
          onClose={() => setShowExport(false)}
          onDone={onNotify}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete Product"
          message={`Permanently remove "${deleteTarget.title}" from the catalog and storefront?`}
          confirmLabel="Delete Product"
          onConfirm={() => {
            onDeleteProduct(deleteTarget.id);
            setDeleteTarget(null);
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
