import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Heart, Search, ShoppingCart, X } from 'lucide-react';
import { analytics } from '../utils/analytics.js';

export function SearchModal({ products, onClose, onAddToCart, onOpenProduct }) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const t = setTimeout(() => analytics.search(q), 650);
    return () => clearTimeout(t);
  }, [query]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 4);
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.format.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }, [products, query]);

  return (
    <div
      className="backdrop top"
      role="dialog"
      aria-modal="true"
      aria-label="Search posters and frames"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card" style={{ maxWidth: 620 }}>
        <div className="modal-header">
          <h2>SEARCH A4 FRAMES</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close search">
            <X size={22} />
          </button>
        </div>

        <div className="modal-body">
          <div className="search-input-wrap">
            <Search size={18} />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Porsche, Anime, Gaming, Music, Oak..."
              aria-label="Search posters"
            />
            {query && (
              <button
                type="button"
                className="icon-btn"
                style={{ width: 28, height: 28 }}
                onClick={() => setQuery('')}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {results.length === 0 ? (
              <p style={{ textAlign: 'center', fontSize: 13.5, color: '#5a554c', padding: '20px 0' }}>
                No framed sets match "{query}". Try searching "Porsche", "Gaming", or "Trio".
              </p>
            ) : (
              results.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    background: '#fff',
                    border: '1.5px solid #e7e0d2',
                    borderRadius: 12,
                    padding: 8,
                  }}
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    onClick={() => {
                      onClose();
                      onOpenProduct(item);
                    }}
                    style={{
                      width: 68,
                      height: 56,
                      objectFit: 'cover',
                      borderRadius: 8,
                      cursor: 'pointer',
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenProduct(item);
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        fontWeight: 800,
                        fontSize: 13,
                        textAlign: 'left',
                      }}
                    >
                      {item.title}
                    </button>
                    <div style={{ fontSize: 11.5, color: '#5a554c', fontWeight: 600 }}>
                      ₹{item.price} · {item.format}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-comic"
                    style={{ padding: '7px 12px', fontSize: 11 }}
                    onClick={() => onAddToCart(item, 'Matte Black', 1)}
                  >
                    <ShoppingCart size={13} />
                    Add
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function MenuDrawer({
  categories = [],
  wishlistCount,
  onClose,
  onSelectCategory,
  onJumpToSection,
  onOpenDashboard,
  onOpenCart,
  onShowWishlist,
}) {
  return (
    <div
      className="backdrop left"
      role="dialog"
      aria-modal="true"
      aria-label="Store menu"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer left-drawer">
        <div className="drawer-header">
          <h2>MENU</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close menu">
            <X size={22} />
          </button>
        </div>

        <div className="drawer-body">
          <div className="menu-list" style={{ marginBottom: 18 }}>
            <button
              type="button"
              className="menu-link"
              style={{ background: '#ffc71f', borderColor: '#111111' }}
              onClick={() => {
                onClose();
                onJumpToSection('best-sellers');
              }}
            >
              Best Sellers
              <ArrowRight size={16} />
            </button>

            <button
              type="button"
              className="menu-link"
              onClick={() => {
                onClose();
                onShowWishlist();
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Heart size={16} /> Saved Wishlist ({wishlistCount})
              </span>
              <ArrowRight size={16} />
            </button>

            <button
              type="button"
              className="menu-link"
              onClick={() => {
                onClose();
                onOpenDashboard();
              }}
            >
              Admin Dashboard
              <ArrowRight size={16} />
            </button>

            <button
              type="button"
              className="menu-link"
              onClick={() => {
                onClose();
                onOpenCart();
              }}
            >
              Shopping Bag
              <ArrowRight size={16} />
            </button>
          </div>

          <div
            style={{
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: '#5a554c',
              marginBottom: 8,
            }}
          >
            Shop By Category
          </div>
          <div className="menu-list">
            <button
              type="button"
              className="menu-link"
              onClick={() => {
                onClose();
                onSelectCategory('all');
              }}
            >
              All A4 Frames
              <ArrowRight size={15} />
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className="menu-link"
                onClick={() => {
                  onClose();
                  onSelectCategory(cat.slug || cat.id);
                }}
              >
                {cat.name}
                <ArrowRight size={15} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
