import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronRight,
  Heart,
  Minus,
  PackageCheck,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  Undo2,
  Zap,
} from 'lucide-react';
import {
  FREE_SHIPPING_THRESHOLD,
  PRODUCT_META,
} from '../data/storeData.js';
import { api } from '../api.js';
import { SideBurst, TitleSwoop } from './ComicMarks.jsx';

const INFO_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'included', label: "What's Included" },
  { id: 'specs', label: 'Dimensions & Care' },
  { id: 'shipping', label: 'Shipping & Returns' },
];

export default function ProductPage({
  product,
  allProducts,
  isSaved,
  wishlist,
  onBack,
  onSelectCategory,
  onOpenProduct,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
}) {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState('overview');
  const [liveReviews, setLiveReviews] = useState([]);
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revText, setRevText] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);
  const [revMsg, setRevMsg] = useState('');

  useEffect(() => {
    setActiveImageIdx(0);
    setQty(1);
    setActiveTab('overview');
    setRevMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    api
      .listReviews(product.id)
      .then((res) => {
        setLiveReviews((res.data || []).filter((r) => r.status === 'Approved'));
      })
      .catch(() => setLiveReviews([]));
  }, [product.id]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!revText.trim()) return;
    setRevSubmitting(true);
    setRevMsg('');
    try {
      await api.createReview({
        productId: product.id,
        customerName: revName.trim() || 'Verified Buyer',
        rating: revRating,
        text: revText.trim(),
      });
      setRevName('');
      setRevRating(5);
      setRevText('');
      setRevMsg('Review submitted! It will appear here once approved in Admin → Reviews.');
    } catch (err) {
      setRevMsg(err.message || 'Could not submit review.');
    } finally {
      setRevSubmitting(false);
    }
  };

  const meta = PRODUCT_META[product.id] || {
    rating: '4.8',
    reviews: 120,
    sold: '400+ sold',
    rank: product.badge.toUpperCase(),
  };

  const unitPrice = product.price;
  const unitMrp = product.mrp;
  const saveAmount = unitMrp - unitPrice;
  const discountPct = Math.round((saveAmount / unitMrp) * 100);
  const lineTotal = unitPrice * qty;

  const galleryItems = useMemo(() => {
    const customGallery = Array.isArray(product.gallery)
      ? product.gallery
          .map((item, idx) => {
            const src = typeof item === 'string' ? item : item?.url;
            const alt = typeof item === 'string' ? `${product.title} — View ${idx + 1}` : item?.alt || `${product.title} — View ${idx + 1}`;
            return src ? { src, label: alt, zoom: false } : null;
          })
          .filter(Boolean)
      : [];

    if (customGallery.length > 1) {
      return customGallery;
    }

    const others = allProducts
      .filter((p) => p.id !== product.id && p.category === product.category)
      .slice(0, 1);
    return [
      { src: product.image, label: 'Full Wall View', zoom: false },
      { src: product.image, label: 'Close-Up Detail', zoom: true },
      ...(others.length
        ? [{ src: others[0].image, label: 'Pairing Inspiration', zoom: false }]
        : [{ src: '/images/banner1.webp', label: 'Desk Room View', zoom: false }]),
      { src: '/images/banner_3_aesthetic.jpg', label: 'Room Scale', zoom: false },
    ];
  }, [allProducts, product.id, product.category, product.image, product.gallery, product.title]);

  const relatedProducts = useMemo(() => {
    const sameCat = allProducts.filter((p) => p.id !== product.id && p.category === product.category);
    const others = allProducts.filter((p) => p.id !== product.id && p.category !== product.category);
    return [...sameCat, ...others].slice(0, 4);
  }, [allProducts, product.id, product.category]);

  const activeMedia = galleryItems[activeImageIdx] || galleryItems[0];
  const optionLabel = 'A4 Framed';

  const handleAdd = () => {
    onAddToCart(
      { ...product, price: unitPrice, mrp: unitMrp },
      optionLabel,
      qty
    );
  };

  const handleBuy = () => {
    onBuyNow(
      { ...product, price: unitPrice, mrp: unitMrp },
      optionLabel,
      qty
    );
  };

  return (
    <div className="pdp-page">
      <div className="container">
        {/* Breadcrumb Header */}
        <div className="pdp-breadcrumb-bar">
          <nav className="pdp-crumbs" aria-label="Breadcrumb">
            <button type="button" onClick={onBack}>
              Home
            </button>
            <ChevronRight size={13} />
            <button type="button" onClick={() => onSelectCategory(product.category)}>
              {product.category.charAt(0).toUpperCase() + product.category.slice(1)}
            </button>
            <ChevronRight size={13} />
            <span aria-current="page">{product.title}</span>
          </nav>
        </div>

        {/* Main 2-Column Product Hero */}
        <section className="pdp-hero-grid" aria-label={product.title}>
          {/* Left: Interactive Gallery */}
          <div className="pdp-gallery-col">
            <div className="pdp-stage">
              <span className={`bs-rank-badge spotlight ${meta.rank === 'NEW DROP' ? 'dark-pill' : ''}`}>
                {meta.rank}
              </span>

              <button
                type="button"
                className={`wishlist-btn pdp-wish-btn ${isSaved ? 'saved' : ''}`}
                onClick={() => onToggleWishlist(product.id)}
                aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
              >
                <Heart size={18} strokeWidth={2.2} fill={isSaved ? '#e11d48' : 'none'} />
              </button>

              <div className="pdp-img-clip">
                <img
                  src={activeMedia.src}
                  alt={`${product.title} — ${activeMedia.label}`}
                  className={activeMedia.zoom ? 'zoomed' : ''}
                />
              </div>
            </div>

            <div className="pdp-thumbs" role="tablist" aria-label="Product gallery views">
              {galleryItems.map((item, idx) => (
                <button
                  key={`${item.label}-${idx}`}
                  type="button"
                  role="tab"
                  aria-label={item.label}
                  aria-selected={activeImageIdx === idx}
                  className={`pdp-thumb ${activeImageIdx === idx ? 'active' : ''}`}
                  onClick={() => setActiveImageIdx(idx)}
                >
                  <img
                    src={item.src}
                    alt={item.label}
                    className={item.zoom ? 'zoomed' : ''}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Right: Purchase Panel */}
          <div className="pdp-info-col">
            <div className="pdp-top-meta">
              <span className="bs-rating-pill">
                <Star size={12} fill="#ffc71f" color="#111111" strokeWidth={1.8} />
                <strong>{meta.rating}</strong>
                <span>({meta.reviews})</span>
              </span>
              <span className="bs-sold-tag">{meta.sold}</span>
            </div>

            <h1 className="pdp-title">{product.title}</h1>
            <div className="pdp-format-sub">{product.format} · Ready-to-hang gallery kit</div>

            <div className="pdp-price-card">
              <div className="pdp-price-main">
                <span className="pdp-price-now">₹{unitPrice}</span>
                <span className="pdp-price-old">₹{unitMrp}</span>
                <span className="save-pill">SAVE ₹{saveAmount}</span>
                <span className="bs-pct-off">{discountPct}% OFF</span>
              </div>
              <div className="pdp-tax-note">Inclusive of all taxes · Free corner-guard packaging</div>
            </div>

            <p className="pdp-desc">{product.description}</p>

            {/* Free Delivery Callout */}
            <div className="pdp-offer-strip">
              <Truck size={16} color="#ffc71f" />
              <span>
                {lineTotal > FREE_SHIPPING_THRESHOLD ? (
                  <>
                    <strong>FREE Delivery Unlocked!</strong> Straight to your doorstep at ₹0 shipping.
                  </>
                ) : (
                  <>
                    Add <strong>₹{FREE_SHIPPING_THRESHOLD + 1 - lineTotal} more</strong> for{' '}
                    <strong>FREE Delivery</strong> — zero shipping fee above ₹{FREE_SHIPPING_THRESHOLD}
                  </>
                )}
              </span>
            </div>

            {/* Quantity & CTA Buttons */}
            <div className="pdp-cta-row">
              <div className="qty-control pdp-qty">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                >
                  <Minus size={15} />
                </button>
                <span>{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  aria-label="Increase quantity"
                >
                  <PlusIcon />
                </button>
              </div>

              <button type="button" className="btn-comic pdp-add-btn" onClick={handleAdd}>
                <ShoppingCart size={16} strokeWidth={2.5} />
                ADD TO CART · ₹{lineTotal}
              </button>
            </div>

            <button type="button" className="pdp-buy-now" onClick={handleBuy}>
              <Zap size={16} fill="#ffc71f" color="#ffc71f" />
              BUY IT NOW · FAST CHECKOUT
            </button>

            {/* Trust Micro-Badges */}
            <div className="pdp-trust-grid">
              <div>
                <Truck size={18} />
                <span>Free Delivery ₹799+</span>
              </div>
              <div>
                <ShieldCheck size={18} />
                <span>Safe Acrylic Packing</span>
              </div>
              <div>
                <Undo2 size={18} />
                <span>7-Day Easy Returns</span>
              </div>
            </div>
          </div>
        </section>

        {/* Tabs: Overview / What's Included / Specs / Shipping */}
        <section className="pdp-tabs-section" aria-label="Product specifications">
          <div className="pdp-tabs-bar" role="tablist">
            {INFO_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                className={`filter-chip pdp-tab-btn ${activeTab === t.id ? 'active' : ''}`}
                onClick={() => setActiveTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="pdp-tab-panel">
            {activeTab === 'overview' && (
              <div className="pdp-spec-cols">
                <div>
                  <h3>Made to elevate your space instantly</h3>
                  <p>
                    {product.description} Designed to drop straight onto your bedroom, study, or
                    studio wall without trips to a local framing shop.
                  </p>
                </div>
                <ul className="pdp-check-list">
                  <li>
                    <Check size={16} /> Vivid fade-resistant pigment inks on 300 GSM archival matte paper
                  </li>
                  <li>
                    <Check size={16} /> Lightweight engineered wood frame with clean chamfered edges
                  </li>
                  <li>
                    <Check size={16} /> Optical-grade shatterproof acrylic front (zero glass breakage risk)
                  </li>
                  <li>
                    <Check size={16} /> Pre-installed brass sawtooth hangers for vertical or horizontal display
                  </li>
                </ul>
              </div>
            )}

            {activeTab === 'included' && (
              <ul className="pdp-check-list two-col">
                <li>
                  <PackageCheck size={16} /> Complete art set: <strong>{product.format}</strong>
                </li>
                <li>
                  <PackageCheck size={16} /> Protective peel-off film on both sides of acrylic
                </li>
                <li>
                  <PackageCheck size={16} /> Wall-mounting screws &amp; non-marking hooks kit
                </li>
                <li>
                  <PackageCheck size={16} /> Corner-reinforced bubble-wrap gift-ready box
                </li>
              </ul>
            )}

            {activeTab === 'specs' && (
              <div className="pdp-spec-table">
                <div>
                  <span>Standard Size</span>
                  <strong>21 × 29.7 cm (A4 Framed)</strong>
                </div>
                <div>
                  <span>Frame Profile</span>
                  <strong>18 mm wide × 15 mm deep</strong>
                </div>
                <div>
                  <span>Paper Stock</span>
                  <strong>300 GSM Archival Matte</strong>
                </div>
                <div>
                  <span>Front Glazing</span>
                  <strong>Shatterproof Clear Acrylic</strong>
                </div>
                <div>
                  <span>Care Tip</span>
                  <strong>Wipe gently with dry microfiber cloth</strong>
                </div>
              </div>
            )}

            {activeTab === 'shipping' && (
              <ul className="pdp-check-list two-col">
                <li>
                  <Truck size={16} /> Dispatched within 24–48 business hours across India
                </li>
                <li>
                  <Truck size={16} /> Free express delivery on orders above ₹799
                </li>
                <li>
                  <Undo2 size={16} /> 7-day hassle-free returns or instant damage replacement
                </li>
                <li>
                  <ShieldCheck size={16} /> 100% insured transit with photo-proof replacement guarantee
                </li>
              </ul>
            )}
          </div>
        </section>

        {/* Customer Reviews */}
        <section className="pdp-reviews-section" aria-labelledby="reviews-heading">
          <div className="section-header">
            <div className="section-title-wrap">
              <h2 id="reviews-heading" className="comic-title section-title">
                CUSTOMER REVIEWS
              </h2>
              <SideBurst />
              <TitleSwoop />
            </div>
          </div>

          <div className="pdp-reviews-layout">
            <div className="pdp-score-card">
              <div className="pdp-score-big">{meta.rating}</div>
              <div className="pdp-score-stars">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} size={16} fill="#ffc71f" color="#111111" strokeWidth={1.8} />
                ))}
              </div>
              <div className="pdp-score-count">Based on {meta.reviews} verified reviews</div>

              <div className="pdp-bars">
                {[
                  { star: '5★', pct: 86 },
                  { star: '4★', pct: 11 },
                  { star: '3★', pct: 3 },
                ].map((b) => (
                  <div className="pdp-bar-row" key={b.star}>
                    <span>{b.star}</span>
                    <div className="pdp-bar-track">
                      <div className="pdp-bar-fill" style={{ width: `${b.pct}%` }} />
                    </div>
                    <span>{b.pct}%</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pdp-review-cards">
              {liveReviews.length === 0 ? (
                <article className="pdp-review-card" style={{ gridColumn: '1 / -1' }}>
                  <p style={{ margin: 0, color: '#5a554c', fontWeight: 600 }}>
                    No approved reviews for this product yet — be the first to share your wall setup!
                  </p>
                </article>
              ) : (
                liveReviews.map((rev) => (
                  <article className="pdp-review-card" key={rev.id}>
                    <div className="pdp-rev-top">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} size={13} fill="#ffc71f" color="#111111" strokeWidth={1.8} />
                        ))}
                      </div>
                      <span className="pdp-rev-date">{rev.date}</span>
                    </div>
                    <p>{rev.text}</p>
                    {rev.reply && (
                      <p style={{ color: '#15803d', fontWeight: 700, fontSize: 11.5 }}>
                        Hangify reply: {rev.reply}
                      </p>
                    )}
                    <div className="pdp-rev-foot">
                      <strong>{rev.customerName}</strong> · <span className="pdp-verified">Approved Buyer</span>
                    </div>
                  </article>
                ))
              )}

              <form
                className="pdp-review-card dash-form"
                style={{ gridColumn: '1 / -1', background: '#fff9e8', borderColor: '#161616' }}
                onSubmit={handleReviewSubmit}
              >
                <h4 style={{ margin: 0 }}>Write a Review</h4>
                <div className="dash-form-2">
                  <input
                    placeholder="Your name"
                    value={revName}
                    onChange={(e) => setRevName(e.target.value)}
                  />
                  <select value={revRating} onChange={(e) => setRevRating(Number(e.target.value))}>
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} Stars</option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={2}
                  required
                  placeholder="Share how your A4 framed posters look on your wall..."
                  value={revText}
                  onChange={(e) => setRevText(e.target.value)}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <button type="submit" className="btn-comic" disabled={revSubmitting}>
                    {revSubmitting ? 'Submitting...' : 'Submit Review'}
                  </button>
                  {revMsg && <span style={{ fontSize: 12, fontWeight: 700, color: '#15803d' }}>{revMsg}</span>}
                </div>
              </form>
            </div>
          </div>
        </section>

        {/* Related Products */}
        <section className="section-block" aria-labelledby="related-heading" style={{ paddingBottom: 18 }}>
          <div className="section-header">
            <div className="section-title-wrap">
              <h2 id="related-heading" className="comic-title section-title">
                YOU MAY ALSO LIKE
              </h2>
              <TitleSwoop />
            </div>
            <button type="button" className="section-link" onClick={onBack}>
              All Frames <ArrowRight size={14} strokeWidth={2.5} />
            </button>
          </div>

          <div className="product-grid">
            {relatedProducts.map((item) => {
              const saved = wishlist.includes(item.id);
              const savings = item.mrp - item.price;
              return (
                <article className="product-card" key={item.id}>
                  <div className="product-media" onClick={() => onOpenProduct(item)}>
                    <span className={`product-tag ${item.badge === 'New' ? 'dark' : ''}`}>
                      {item.badge}
                    </span>
                    <img src={item.image} alt={item.title} loading="lazy" />
                    <button
                      type="button"
                      className={`wishlist-btn ${saved ? 'saved' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWishlist(item.id);
                      }}
                      aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                    >
                      <Heart size={15} fill={saved ? '#e11d48' : 'none'} />
                    </button>
                  </div>
                  <div className="product-body">
                    <h3 className="product-title" onClick={() => onOpenProduct(item)}>
                      {item.title}
                    </h3>
                    <div className="product-meta">{item.format}</div>
                    <div className="price-row">
                      <span className="price-now">₹{item.price}</span>
                      <span className="price-old">₹{item.mrp}</span>
                      <span className="save-pill">−₹{savings}</span>
                    </div>
                    <button
                      type="button"
                      className="btn-comic btn-comic-rect"
                      onClick={() => onAddToCart(item, 'Matte Black · A4 Framed', 1)}
                    >
                      <ShoppingCart size={13} />
                      ADD TO CART
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {/* Sticky Mobile Bottom Buy Bar */}
      <div className="pdp-sticky-bar">
        <div className="pdp-sticky-price">
          <strong>₹{lineTotal}</strong>
          <span>A4 Framed</span>
        </div>
        <button type="button" className="btn-comic" onClick={handleAdd}>
          <ShoppingCart size={15} strokeWidth={2.5} />
          ADD TO CART
        </button>
      </div>
    </div>
  );
}

function PlusIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
