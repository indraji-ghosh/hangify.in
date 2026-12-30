import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  ImagePlus,
  Link2,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api } from '../../api.js';
import { ConfirmDialog, DataTable, ExportModal, StatusBadge } from '../components/AdminUI.jsx';

// Smart client-side resize/compress before upload (crisp 1400px max, fast & safe for Vercel body limits)
async function compressImageFile(file, maxDim = 1400, quality = 0.86) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  // Load into an offscreen image and re-encode as WebP/JPEG
  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = dataUrl;
  });

  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    const scale = maxDim / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, width, height);

  const outMime = file.type === 'image/png' ? 'image/webp' : file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
  return canvas.toDataURL(outMime, quality);
}

function emptyProduct(categories) {
  return {
    title: '',
    slug: '',
    sku: `HG-${Math.floor(1000 + Math.random() * 8999)}`,
    category: categories[0]?.slug || 'cars',
    subcategory: '',
    collection: 'Hangify Drop',
    shortDescription: '',
    description: '',
    tags: '',
    status: 'Published',
    image: '',
    gallery: [],
    price: 499,
    mrp: 799,
    costPrice: 210,
    taxRate: 12,
    promoPrice: '',
    format: 'A4 Framed Poster',
    seoTitle: '',
    seoDescription: '',
    featured: false,
    isBestSeller: false,
    isNewLaunch: true,
    badge: 'New',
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
  const [uploadState, setUploadState] = useState({ busy: false, done: 0, total: 0, error: '' });
  const [dragActive, setDragActive] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');

  const uploadFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) =>
      /^image\/(jpeg|jpg|png|webp)$/i.test(f.type)
    );
    if (!files.length || !editing) {
      if (fileList?.length) {
        setUploadState({ busy: false, done: 0, total: 0, error: 'Only JPG, PNG, and WEBP images are allowed.' });
      }
      return;
    }

    setUploadState({ busy: true, done: 0, total: files.length, error: '' });
    const uploaded = [];
    const errors = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        if (file.size > 12 * 1024 * 1024) {
          throw new Error(`${file.name} exceeds 12 MB limit`);
        }
        const compressed = await compressImageFile(file);
        const res = await api.uploadImage(compressed, 'products', file.name);
        uploaded.push({
          url: res.data.url,
          alt: editing.title?.trim() || file.name.replace(/\.[^.]+$/, ''),
        });
      } catch (err) {
        errors.push(`${file.name}: ${err.message}`);
      }
      setUploadState({ busy: true, done: i + 1, total: files.length, error: errors.join(' · ') });
    }

    if (uploaded.length) {
      setEditing((prev) => {
        if (!prev) return prev;
        const nextGallery = [...(prev.gallery || []), ...uploaded];
        return { ...prev, gallery: nextGallery, image: nextGallery[0]?.url || prev.image };
      });
      onNotify(`Uploaded ${uploaded.length} photo(s) successfully!`);
    }

    setUploadState({ busy: false, done: 0, total: 0, error: errors.join(' · ') });
  };

  const handleUploadProductImage = async (e) => {
    await uploadFiles(e.target.files);
    e.target.value = '';
  };

  const handleAddImageUrl = () => {
    const clean = imageUrlInput.trim();
    if (!clean) return;
    if (!/^https?:\/\//i.test(clean) && !clean.startsWith('/')) {
      setUploadState((prev) => ({ ...prev, error: 'Enter a valid https:// image URL.' }));
      return;
    }
    setEditing((prev) => {
      const nextGallery = [...(prev.gallery || []), { url: clean, alt: prev.title || 'Product photo' }];
      return { ...prev, gallery: nextGallery, image: nextGallery[0]?.url || clean };
    });
    setImageUrlInput('');
    setUploadState((prev) => ({ ...prev, error: '' }));
  };

  const moveGalleryItem = (fromIdx, toIdx) => {
    setEditing((prev) => {
      const next = [...(prev.gallery || [])];
      if (toIdx < 0 || toIdx >= next.length) return prev;
      const [item] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, item);
      return { ...prev, gallery: next, image: next[0]?.url || '' };
    });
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
      const validGallery = (editing.gallery || []).filter((g) => g?.url?.trim());
      if (validGallery.length === 0) {
        setUploadState((prev) => ({ ...prev, error: 'Upload at least 1 product photo before saving.' }));
        onNotify('Please upload at least 1 product photo');
        return;
      }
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
        gallery: validGallery,
        image: validGallery[0].url,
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

            {/* Production Product Images Uploader */}
            <section className="dash-panel">
              <div className="dash-panel-head">
                <div>
                  <h2>Product Photos ({(editing.gallery || []).length})</h2>
                  <p>First photo is your storefront cover · Auto-compressed · JPG, PNG, WEBP</p>
                </div>
                <label
                  className="btn-comic"
                  style={{ cursor: uploadState.busy ? 'wait' : 'pointer', padding: '7px 14px', fontSize: 11.5 }}
                >
                  <Upload size={13} />
                  {uploadState.busy
                    ? `Uploading ${uploadState.done}/${uploadState.total}...`
                    : 'Upload Photos'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    hidden
                    disabled={uploadState.busy}
                    onChange={handleUploadProductImage}
                  />
                </label>
              </div>

              {/* Drag & Drop Upload Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  uploadFiles(e.dataTransfer.files);
                }}
                style={{
                  border: dragActive ? '2.5px dashed #111111' : '2px dashed #c8beab',
                  background: dragActive ? '#fff9e6' : '#fcfaf6',
                  borderRadius: 14,
                  padding: '22px 16px',
                  textAlign: 'center',
                  marginBottom: 12,
                  transition: 'all 0.15s ease',
                }}
              >
                <ImagePlus size={26} color="#5a554c" style={{ margin: '0 auto 6px' }} />
                <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 2 }}>
                  {uploadState.busy
                    ? `Uploading ${uploadState.done} of ${uploadState.total} image(s)...`
                    : 'Drag & drop product photos here'}
                </div>
                <div style={{ fontSize: 11.5, color: '#6b6356', fontWeight: 600 }}>
                  Select one or multiple JPG, PNG, or WEBP files (auto-resized to crisp 4:5 web quality)
                </div>
              </div>

              {/* Direct Image URL input */}
              <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '0 10px',
                    border: '1.5px solid #d5ccb9',
                    borderRadius: 10,
                    background: '#fff',
                  }}
                >
                  <Link2 size={13} color="#6b6356" />
                  <input
                    type="url"
                    placeholder="Or paste direct image URL (https://...)"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddImageUrl();
                      }
                    }}
                    style={{
                      flex: 1,
                      border: 'none',
                      outline: 'none',
                      background: 'none',
                      height: 36,
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  />
                </div>
                <button type="button" className="btn-ghost-dark" onClick={handleAddImageUrl}>
                  <Plus size={13} /> Add URL
                </button>
              </div>

              {uploadState.error && (
                <div
                  role="alert"
                  style={{
                    padding: '8px 12px',
                    marginBottom: 12,
                    borderRadius: 10,
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#b91c1c',
                  }}
                >
                  {uploadState.error}
                </div>
              )}

              {/* 4:5 Production Gallery Cards */}
              {(editing.gallery || []).length === 0 ? (
                <p style={{ margin: 0, fontSize: 12.5, color: '#6b6356', fontWeight: 600, textAlign: 'center', padding: '8px 0' }}>
                  No photos added yet — upload at least 1 photo to publish this product.
                </p>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                    gap: 12,
                  }}
                >
                  {(editing.gallery || []).map((img, i) => {
                    const isCover = i === 0;
                    const badgeLabel = img.url?.includes('res.cloudinary.com')
                      ? 'Cloudinary'
                      : img.url?.includes('/api/media/')
                      ? 'Uploaded'
                      : img.url?.includes('/generated-assets/')
                      ? 'Pipeline'
                      : 'External';
                    return (
                      <div
                        key={`${img.url}-${i}`}
                        style={{
                          border: isCover ? '2px solid #161616' : '1.5px solid #dfd7c7',
                          borderRadius: 12,
                          overflow: 'hidden',
                          background: '#fcfaf6',
                          display: 'flex',
                          flexDirection: 'column',
                        }}
                      >
                        <div style={{ position: 'relative', aspectRatio: '4 / 5', background: '#ece8e0' }}>
                          <img
                            src={img.url}
                            alt={img.alt || `Photo ${i + 1}`}
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                          />
                          {isCover && (
                            <span
                              style={{
                                position: 'absolute',
                                top: 6,
                                left: 6,
                                background: '#ffc71f',
                                border: '1.5px solid #161616',
                                borderRadius: 999,
                                padding: '2px 7px',
                                fontSize: 9.5,
                                fontWeight: 800,
                                letterSpacing: '0.03em',
                              }}
                            >
                              COVER
                            </span>
                          )}
                          <span
                            style={{
                              position: 'absolute',
                              bottom: 6,
                              left: 6,
                              background: 'rgba(17,17,17,0.75)',
                              color: '#fff',
                              borderRadius: 6,
                              padding: '2px 6px',
                              fontSize: 9.5,
                              fontWeight: 700,
                            }}
                          >
                            {badgeLabel}
                          </span>
                          <a
                            href={img.url}
                            target="_blank"
                            rel="noreferrer"
                            title="Preview full image"
                            style={{
                              position: 'absolute',
                              top: 6,
                              right: 6,
                              width: 24,
                              height: 24,
                              borderRadius: 7,
                              background: 'rgba(255,255,255,0.92)',
                              border: '1px solid #161616',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#111',
                            }}
                          >
                            <ExternalLink size={12} />
                          </a>
                        </div>

                        <div style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <input
                            placeholder="Alt text (SEO)"
                            value={img.alt || ''}
                            onChange={(e) => {
                              const next = [...editing.gallery];
                              next[i] = { ...next[i], alt: e.target.value };
                              setEditing({ ...editing, gallery: next });
                            }}
                            style={{
                              width: '100%',
                              height: 28,
                              padding: '0 7px',
                              border: '1px solid #d5ccb9',
                              borderRadius: 7,
                              fontSize: 11,
                              background: '#fff',
                            }}
                          />
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                            <div style={{ display: 'flex', gap: 3 }}>
                              <button
                                type="button"
                                className="icon-btn"
                                style={{ width: 24, height: 24 }}
                                disabled={i === 0}
                                title="Move left"
                                onClick={() => moveGalleryItem(i, i - 1)}
                              >
                                <ChevronLeft size={13} />
                              </button>
                              <button
                                type="button"
                                className="icon-btn"
                                style={{ width: 24, height: 24 }}
                                disabled={i === editing.gallery.length - 1}
                                title="Move right"
                                onClick={() => moveGalleryItem(i, i + 1)}
                              >
                                <ChevronRight size={13} />
                              </button>
                            </div>
                            {!isCover && (
                              <button
                                type="button"
                                title="Set as cover image"
                                onClick={() => moveGalleryItem(i, 0)}
                                style={{
                                  fontSize: 10,
                                  fontWeight: 800,
                                  padding: '3px 6px',
                                  borderRadius: 6,
                                  border: '1px solid #161616',
                                  background: '#fff',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 3,
                                }}
                              >
                                <Star size={10} /> Cover
                              </button>
                            )}
                            <button
                              type="button"
                              className="icon-btn"
                              style={{ width: 24, height: 24, color: '#b91c1c' }}
                              title="Remove photo"
                              onClick={() => {
                                const next = editing.gallery.filter((_, idx) => idx !== i);
                                setEditing({ ...editing, gallery: next, image: next[0]?.url || '' });
                              }}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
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
