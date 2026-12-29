import { useState } from 'react';
import { ArrowRight, Check, Eye, Heart, ShoppingCart, Star } from 'lucide-react';
import { FRAME_FINISHES } from '../data/storeData.js';
import { SideBurst, TitleSwoop } from './ComicMarks.jsx';

const BEST_SELLER_META = {
  'porsche-911-setup': { rank: 1, rating: '4.9', reviews: 342, sold: '1.2k+ sold' },
  'jdm-nights-grid': { rank: 2, rating: '4.8', reviews: 218, sold: '860+ sold' },
  'minimal-art-trio': { rank: 3, rating: '4.9', reviews: 184, sold: '740+ sold' },
  'desk-vibes-trio': { rank: 4, rating: '4.8', reviews: 159, sold: '610+ sold' },
};

export default function BestSellersSection({
  products,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onQuickView,
  onViewAll,
}) {
  const [selectedFinishes, setSelectedFinishes] = useState({});

  if (!products.length) return null;

  const getFinish = (productId) => {
    const id = selectedFinishes[productId] || 'matte-black';
    return FRAME_FINISHES.find((f) => f.id === id) || FRAME_FINISHES[0];
  };

  const setFinish = (productId, finishId) => {
    setSelectedFinishes((prev) => ({ ...prev, [productId]: finishId }));
  };

  const [spotlight, ...rest] = products;
  const spotMeta = BEST_SELLER_META[spotlight.id] || { rank: 1, rating: '4.9', reviews: 120, sold: '500+ sold' };
  const spotFinish = getFinish(spotlight.id);
  const spotSaved = wishlist.includes(spotlight.id);
  const spotSaveAmt = spotlight.mrp - spotlight.price;
  const spotDiscountPct = Math.round((spotSaveAmt / spotlight.mrp) * 100);

  return (
    <section
      className="section-block"
      id="best-sellers"
      aria-labelledby="bestsellers-heading"
      style={{ scrollMarginTop: 72 }}
    >
      <div className="container">
        <div className="section-header">
          <div className="section-title-wrap">
            <h2 id="bestsellers-heading" className="comic-title section-title">
              BEST SELLERS
            </h2>
            <SideBurst />
            <TitleSwoop />
          </div>
          <button type="button" className="section-link" onClick={onViewAll}>
            View All <ArrowRight size={14} strokeWidth={2.5} />
          </button>
        </div>

        {/* #1 Featured Spotlight Card */}
        <article className="bs-spotlight">
          <div className="bs-spot-media-wrap">
            <div
              className="bs-spot-frame"
              onClick={() => onQuickView(spotlight)}
            >
              <img src={spotlight.image} alt={spotlight.title} />
            </div>

            <span className="bs-rank-badge spotlight">#{spotMeta.rank} MOST LOVED</span>

            <button
              type="button"
              className={`wishlist-btn ${spotSaved ? 'saved' : ''}`}
              onClick={() => onToggleWishlist(spotlight.id)}
              aria-label={spotSaved ? 'Remove from wishlist' : 'Add to wishlist'}
              style={{ top: 12, right: 12, width: 34, height: 34 }}
            >
              <Heart size={16} strokeWidth={2.2} fill={spotSaved ? '#e11d48' : 'none'} />
            </button>
          </div>

          <div className="bs-spot-content">
            <div className="bs-meta-row">
              <span className="bs-rating-pill">
                <Star size={12} fill="#ffc71f" color="#111111" strokeWidth={1.8} />
                <strong>{spotMeta.rating}</strong>
                <span>({spotMeta.reviews})</span>
              </span>
              <span className="bs-sold-tag">{spotMeta.sold}</span>
              <span className="bs-format-tag">{spotlight.format}</span>
            </div>

            <h3 className="bs-spot-title" onClick={() => onQuickView(spotlight)}>
              {spotlight.title}
            </h3>

            <p className="bs-spot-desc">{spotlight.description}</p>

            <div className="bs-finish-row">
              <span className="bs-finish-label">
                Frame: <strong>{spotFinish.name}</strong>
              </span>
              <div className="bs-finish-dots" role="radiogroup" aria-label={`Choose frame finish for ${spotlight.title}`}>
                {FRAME_FINISHES.map((f) => {
                  const active = spotFinish.id === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={f.name}
                      title={f.name}
                      className={`bs-finish-dot ${active ? 'active' : ''}`}
                      style={{ background: f.swatch }}
                      onClick={() => setFinish(spotlight.id, f.id)}
                    />
                  );
                })}
              </div>
            </div>

            <div className="bs-highlights">
              <span>
                <Check size={13} strokeWidth={3} /> 300 GSM Matte
              </span>
              <span>
                <Check size={13} strokeWidth={3} /> Acrylic Glass
              </span>
              <span>
                <Check size={13} strokeWidth={3} /> Ready to Hang
              </span>
            </div>

            <div className="bs-spot-price-row">
              <span className="bs-spot-price">₹{spotlight.price}</span>
              <span className="price-old" style={{ fontSize: 14 }}>₹{spotlight.mrp}</span>
              <span className="save-pill">SAVE ₹{spotSaveAmt}</span>
              <span className="bs-pct-off">{spotDiscountPct}% OFF</span>
            </div>

            <div className="bs-spot-actions">
              <button
                type="button"
                className="btn-comic bs-spot-add"
                onClick={() => onAddToCart(spotlight, spotFinish.name, 1)}
              >
                <ShoppingCart size={16} strokeWidth={2.5} />
                ADD TO CART
              </button>
              <button
                type="button"
                className="btn-ghost-dark bs-spot-view"
                onClick={() => onQuickView(spotlight)}
              >
                <Eye size={15} strokeWidth={2.2} />
                Details
              </button>
            </div>
          </div>
        </article>

        {/* Remaining Best Sellers Grid (#2 - #4) */}
        <div className="bs-grid">
          {rest.map((item) => {
            const meta = BEST_SELLER_META[item.id] || { rank: 2, rating: '4.8', reviews: 96, sold: '400+ sold' };
            const finish = getFinish(item.id);
            const saved = wishlist.includes(item.id);
            const saveAmt = item.mrp - item.price;

            return (
              <article className="bs-card" key={item.id}>
                <div className="bs-card-media" onClick={() => onQuickView(item)}>
                  <span className="bs-rank-badge">#{meta.rank}</span>
                  <img src={item.image} alt={item.title} loading="lazy" />
                  <button
                    type="button"
                    className={`wishlist-btn ${saved ? 'saved' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleWishlist(item.id);
                    }}
                    aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
                  >
                    <Heart size={15} strokeWidth={2.2} fill={saved ? '#e11d48' : 'none'} />
                  </button>
                  <span className="bs-card-sold">{meta.sold}</span>
                </div>

                <div className="bs-card-body">
                  <div className="bs-card-topmeta">
                    <span className="product-cat-label" style={{ margin: 0 }}>
                      {item.format}
                    </span>
                    <span className="bs-rating-inline">
                      <Star size={11} fill="#ffc71f" color="#111111" strokeWidth={1.8} />
                      {meta.rating}
                    </span>
                  </div>

                  <h3 className="bs-card-title" onClick={() => onQuickView(item)}>
                    {item.title}
                  </h3>

                  <div className="bs-finish-row compact">
                    <div className="bs-finish-dots" role="radiogroup" aria-label={`Choose frame finish for ${item.title}`}>
                      {FRAME_FINISHES.map((f) => {
                        const active = finish.id === f.id;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            aria-label={f.name}
                            title={f.name}
                            className={`bs-finish-dot sm ${active ? 'active' : ''}`}
                            style={{ background: f.swatch }}
                            onClick={() => setFinish(item.id, f.id)}
                          />
                        );
                      })}
                    </div>
                    <span className="bs-finish-name-sm">{finish.name}</span>
                  </div>

                  <div className="price-row" style={{ marginBottom: 10 }}>
                    <span className="price-now">₹{item.price}</span>
                    <span className="price-old">₹{item.mrp}</span>
                    <span className="save-pill">SAVE ₹{saveAmt}</span>
                  </div>

                  <button
                    type="button"
                    className="btn-comic btn-comic-rect"
                    onClick={() => onAddToCart(item, finish.name, 1)}
                  >
                    <ShoppingCart size={14} strokeWidth={2.5} />
                    ADD TO CART
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
