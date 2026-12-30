import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Heart,
  ShieldCheck,
  ShoppingCart,
  Truck,
  Undo2,
} from 'lucide-react';
import Header from './components/Header.jsx';
import HeroCarousel from './components/HeroCarousel.jsx';
import BestSellersSection from './components/BestSellersSection.jsx';
import ProductPage from './components/ProductPage.jsx';
import CheckoutPage from './components/CheckoutPage.jsx';
import AdminApp from './admin/AdminApp.jsx';
import CartDrawer from './components/CartDrawer.jsx';
import LegalPage, { LEGAL_ROUTES } from './components/LegalPage.jsx';
import { MenuDrawer, SearchModal } from './components/Overlays.jsx';
import HangifyLogo from './components/HangifyLogo.jsx';
import { SideBurst, TitleSwoop } from './components/ComicMarks.jsx';
import { api } from './api.js';
import { analytics } from './utils/analytics.js';

const STORAGE_CART = 'hangify_cart_v1';
const STORAGE_WISHLIST = 'hangify_wishlist_v1';

export default function App() {
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_CART)) || [];
    } catch {
      return [];
    }
  });
  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_WISHLIST)) || [];
    } catch {
      return [];
    }
  });
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [apiLoading, setApiLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [isAdminOpen, setIsAdminOpen] = useState(
    () => /^#\/admin(\/.*)?$/i.test(window.location.hash)
  );
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(
    () => /^#\/checkout$/i.test(window.location.hash)
  );

  const [activeCategory, setActiveCategory] = useState('all');
  const [sortBy, setSortBy] = useState('featured');
  const [showWishlistOnly, setShowWishlistOnly] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [activeProductId, setActiveProductId] = useState(() => {
    const m = window.location.hash.match(/^#\/product\/([a-z0-9-]+)$/i);
    return m ? m[1] : null;
  });
  const [legalPageKey, setLegalPageKey] = useState(() => {
    const m = window.location.hash.match(/^#\/(privacy-policy|terms|shipping-policy|refund-policy|contact)$/i);
    return m ? m[1].toLowerCase() : null;
  });
  const [toast, setToast] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const catalogRef = useRef(null);
  const toastTimer = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CART, JSON.stringify(cart));
    } catch {
      /* ignore storage errors */
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_WISHLIST, JSON.stringify(wishlist));
    } catch {
      /* ignore storage errors */
    }
  }, [wishlist]);

  const fetchLiveStore = async () => {
    setApiLoading(true);
    setApiError('');
    try {
      const [prodRes, catRes] = await Promise.all([
        api.listProducts(),
        api.listCategories(),
      ]);
      setProducts(prodRes.data || []);
      setCategories(catRes.data || []);
    } catch (err) {
      setApiError(err.message || 'Could not reach Hangify API server on port 3001.');
    } finally {
      setApiLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveStore();
  }, []);

  // Track storefront page views (automatically skips #/admin inside SDK)
  useEffect(() => {
    if (isAdminOpen) return;
    if (isCheckoutOpen) {
      analytics.pageView('/#/checkout');
    } else if (legalPageKey) {
      analytics.pageView(`/#/${legalPageKey}`);
    } else if (activeProductId) {
      analytics.pageView(`/#/product/${activeProductId}`);
    } else {
      analytics.pageView('/');
    }
  }, [isAdminOpen, isCheckoutOpen, activeProductId, legalPageKey]);

  useEffect(() => {
    const onHashChange = () => {
      if (/^#\/admin(\/.*)?$/i.test(window.location.hash)) {
        setIsAdminOpen(true);
        setIsCheckoutOpen(false);
        setActiveProductId(null);
        setLegalPageKey(null);
      } else if (/^#\/checkout$/i.test(window.location.hash)) {
        setIsCheckoutOpen(true);
        setIsAdminOpen(false);
        setActiveProductId(null);
        setLegalPageKey(null);
      } else {
        setIsAdminOpen(false);
        setIsCheckoutOpen(false);
        const lm = window.location.hash.match(/^#\/(privacy-policy|terms|shipping-policy|refund-policy|contact)$/i);
        if (lm) {
          setLegalPageKey(lm[1].toLowerCase());
          setActiveProductId(null);
        } else {
          setLegalPageKey(null);
          const m = window.location.hash.match(/^#\/product\/([a-z0-9-]+)$/i);
          setActiveProductId(m ? m[1] : null);
        }
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openLegalPage = (key) => {
    setIsAdminOpen(false);
    setIsCheckoutOpen(false);
    setActiveProductId(null);
    setLegalPageKey(key);
    window.history.pushState(null, '', `#/${key}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeLegalPage = () => {
    setLegalPageKey(null);
    if (/^#\/(privacy-policy|terms|shipping-policy|refund-policy|contact)$/i.test(window.location.hash)) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCheckout = () => {
    setCartOpen(false);
    setActiveProductId(null);
    setLegalPageKey(null);
    setIsAdminOpen(false);
    setIsCheckoutOpen(true);
    window.history.pushState(null, '', '#/checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeCheckout = () => {
    setIsCheckoutOpen(false);
    if (/^#\/checkout$/i.test(window.location.hash)) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDashboard = () => {
    setIsAdminOpen(true);
    setIsCheckoutOpen(false);
    setActiveProductId(null);
    setLegalPageKey(null);
    window.history.pushState(null, '', '#/admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeDashboard = () => {
    setIsAdminOpen(false);
    if (/^#\/admin(\/.*)?$/i.test(window.location.hash)) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeProduct = useMemo(
    () => (activeProductId ? products.find((p) => p.id === activeProductId) || null : null),
    [activeProductId, products]
  );

  const openProduct = (product) => {
    setLegalPageKey(null);
    setActiveProductId(product.id);
    window.history.pushState(null, '', `#/product/${product.id}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeProduct = () => {
    setActiveProductId(null);
    if (window.location.hash.startsWith('#/product/')) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showToast = (msg) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2400);
  };

  const publishedCategories = useMemo(
    () =>
      categories
        .filter((c) => (c.status || 'Published') === 'Published')
        .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0)),
    [categories]
  );

  const storefrontGridCategories = useMemo(
    () => publishedCategories.filter((c) => !c.parentId).slice(0, 6),
    [publishedCategories]
  );

  const bestSellers = useMemo(() => products.filter((p) => p.isBestSeller), [products]);
  const newLaunches = useMemo(() => products.filter((p) => p.isNewLaunch), [products]);

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (showWishlistOnly) {
      list = list.filter((p) => wishlist.includes(p.id));
    } else if (activeCategory !== 'all') {
      list = list.filter((p) => p.category === activeCategory);
    }
    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'discount') {
      list.sort((a, b) => b.mrp - b.price - (a.mrp - a.price));
    }
    return list;
  }, [products, activeCategory, sortBy, showWishlistOnly, wishlist]);

  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);

  const scrollToCatalog = () => {
    setTimeout(() => {
      catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleSelectCategory = (catId) => {
    if (activeProductId || legalPageKey) {
      setActiveProductId(null);
      setLegalPageKey(null);
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    setShowWishlistOnly(false);
    setActiveCategory(catId);
    scrollToCatalog();
  };

  const jumpToSection = (sectionId) => {
    if (activeProductId) {
      setActiveProductId(null);
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleHeroAction = (action) => {
    if (action === 'scroll-bestsellers') {
      jumpToSection('best-sellers');
    } else if (action === 'scroll-launches') {
      jumpToSection('new-launches');
    } else if (action === 'filter-cars') {
      handleSelectCategory('cars');
    } else {
      handleSelectCategory('all');
    }
  };

  const handleAddToCart = (product, frameFinish = 'Matte Black', qty = 1) => {
    const cartKey = `${product.id}__${frameFinish}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.cartKey === cartKey);
      if (existing) {
        return prev.map((i) => (i.cartKey === cartKey ? { ...i, qty: i.qty + qty } : i));
      }
      return [
        ...prev,
        {
          cartKey,
          id: product.id,
          title: product.title,
          price: product.price,
          image: product.image,
          format: product.format,
          frameFinish,
          qty,
        },
      ];
    });
    showToast(`Added "${product.title}" to bag`);
    analytics.addToCart(product, qty);
  };

  const handleBuyNow = (product, frameFinish = 'Matte Black', qty = 1) => {
    handleAddToCart(product, frameFinish, qty);
    openCheckout();
  };

  const handleUpdateQty = (cartKey, nextQty) => {
    const existing = cart.find((i) => i.cartKey === cartKey);
    if (nextQty <= 0) {
      if (existing) analytics.removeFromCart(existing, existing.qty);
      setCart((prev) => prev.filter((i) => i.cartKey !== cartKey));
    } else {
      if (existing && nextQty < existing.qty) analytics.removeFromCart(existing, existing.qty - nextQty);
      if (existing && nextQty > existing.qty) analytics.addToCart(existing, nextQty - existing.qty);
      setCart((prev) => prev.map((i) => (i.cartKey === cartKey ? { ...i, qty: nextQty } : i)));
    }
  };

  const handleRemoveItem = (cartKey) => {
    const existing = cart.find((i) => i.cartKey === cartKey);
    if (existing) analytics.removeFromCart(existing, existing.qty);
    setCart((prev) => prev.filter((i) => i.cartKey !== cartKey));
  };

  const handleToggleWishlist = (productId) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const handleOrderCreated = (createdOrder) => {
    setOrders((prev) => [createdOrder, ...prev]);
    showToast(`Order ${createdOrder.id} saved to MongoDB!`);
  };

  const handleNewsletter = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribed(true);
    setNewsletterEmail('');
    showToast('Subscribed! Use code HANG10 for 10% off.');
  };

  if (apiLoading && products.length === 0) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
        <HangifyLogo theme="light" />
        <p style={{ fontWeight: 700, fontSize: 13.5, color: '#5a554c', margin: 0 }}>
          Connecting to Hangify live database...
        </p>
      </div>
    );
  }

  if (apiError && products.length === 0) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, textAlign: 'center' }}>
        <HangifyLogo theme="light" />
        <p style={{ fontWeight: 800, fontSize: 15, margin: 0, color: '#b91c1c' }}>
          Backend API Offline
        </p>
        <p style={{ fontSize: 13, color: '#5a554c', maxWidth: 380, margin: 0 }}>
          {apiError} Make sure the Hono server is running (`npm run dev --prefix server`).
        </p>
        <button type="button" className="btn-comic" onClick={fetchLiveStore}>
          Retry Connection
        </button>
      </div>
    );
  }

  if (isAdminOpen) {
    return (
      <>
        <AdminApp
          products={products}
          orders={orders}
          onSaveProducts={setProducts}
          onSaveOrders={setOrders}
          onCategoriesChanged={setCategories}
          onBackToStore={closeDashboard}
          onNotify={showToast}
        />
        {toast && (
          <div className="toast" role="status" aria-live="polite">
            <Check size={15} color="#ffc71f" />
            <span>{toast}</span>
          </div>
        )}
      </>
    );
  }

  if (isCheckoutOpen) {
    return (
      <>
        <CheckoutPage
          items={cart}
          onBack={closeCheckout}
          onUpdateQty={handleUpdateQty}
          onRemove={handleRemoveItem}
          onClearCart={() => setCart([])}
          onOrderCreated={handleOrderCreated}
        />
        {toast && (
          <div className="toast" role="status" aria-live="polite">
            <Check size={15} color="#ffc71f" />
            <span>{toast}</span>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="app-shell">
      <Header
        cartCount={cartCount}
        onOpenMenu={() => setMenuOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenCart={() => {
          setCartOpen(true);
          analytics.cartView();
        }}
        onOpenDashboard={openDashboard}
        onJumpToSection={jumpToSection}
        onSelectCategory={handleSelectCategory}
        onGoHome={() => {
          closeProduct();
          closeLegalPage();
          setShowWishlistOnly(false);
          setActiveCategory('all');
        }}
      />

      <main>
        {legalPageKey ? (
          <LegalPage
            pageKey={legalPageKey}
            onBack={closeLegalPage}
            onNavigate={openLegalPage}
          />
        ) : activeProduct ? (
          <ProductPage
            product={activeProduct}
            allProducts={products}
            isSaved={wishlist.includes(activeProduct.id)}
            wishlist={wishlist}
            onBack={closeProduct}
            onSelectCategory={handleSelectCategory}
            onOpenProduct={openProduct}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
          />
        ) : (
          <>
        {/* HERO BANNER CAROUSEL */}
        <HeroCarousel onAction={handleHeroAction} />

        {/* SHOP BY CATEGORY */}
        <section className="section-block" aria-labelledby="cat-heading">
          <div className="container">
            <div className="section-header">
              <div className="section-title-wrap">
                <h2 id="cat-heading" className="comic-title section-title">
                  SHOP BY CATEGORY
                </h2>
                <TitleSwoop />
              </div>
              <button
                type="button"
                className="section-link"
                onClick={() => handleSelectCategory('all')}
              >
                Explore All <ArrowRight size={14} strokeWidth={2.5} />
              </button>
            </div>

            <div className="category-grid">
              {storefrontGridCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`category-card ${activeCategory === cat.slug && !showWishlistOnly ? 'active' : ''}`}
                  onClick={() => handleSelectCategory(cat.slug)}
                  aria-label={`Browse ${cat.name} A4 poster frames`}
                >
                  <img src={cat.image} alt={cat.description || cat.name} loading="lazy" />
                  <div className="category-overlay">
                    <span className="category-label">{cat.name}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* BEST SELLERS */}
        <BestSellersSection
          products={bestSellers}
          wishlist={wishlist}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
          onQuickView={openProduct}
          onViewAll={() => handleSelectCategory('all')}
        />

        {/* TRUST STRIP */}
        <div className="container">
          <div className="trust-strip" role="region" aria-label="Store guarantees">
            <div className="trust-item">
              <Truck size={22} strokeWidth={1.9} className="trust-icon" />
              <div className="trust-text">
                <strong>Free Delivery</strong>
                <span>On orders above ₹799</span>
              </div>
            </div>
            <div className="trust-item">
              <ShieldCheck size={22} strokeWidth={1.9} className="trust-icon" />
              <div className="trust-text">
                <strong>Secure Payments</strong>
                <span>100% Safe &amp; Secure</span>
              </div>
            </div>
            <div className="trust-item">
              <Undo2 size={21} strokeWidth={1.9} className="trust-icon" />
              <div className="trust-text">
                <strong>Easy Returns</strong>
                <span>7-Day Return Policy</span>
              </div>
            </div>
          </div>
        </div>

        {/* NEW LAUNCHES */}
        <section
          className="section-block"
          id="new-launches"
          aria-labelledby="launches-heading"
          style={{ scrollMarginTop: 72 }}
        >
          <div className="container">
            <div className="section-header">
              <div className="section-title-wrap">
                <h2 id="launches-heading" className="comic-title section-title">
                  NEW LAUNCHES
                </h2>
                <SideBurst />
                <TitleSwoop />
              </div>
              <button
                type="button"
                className="section-link"
                onClick={() => handleSelectCategory('all')}
              >
                View All <ArrowRight size={14} strokeWidth={2.5} />
              </button>
            </div>

            <div className="launches-row">
              {newLaunches.slice(0, 3).map((item) => {
                const saved = wishlist.includes(item.id);
                return (
                  <article className="product-card" key={item.id}>
                    <div
                      className="product-media"
                      onClick={() => openProduct(item)}
                    >
                      <span className="product-tag dark">NEW</span>
                      <img src={item.image} alt={item.title} loading="lazy" />
                      <button
                        type="button"
                        className={`wishlist-btn ${saved ? 'saved' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleWishlist(item.id);
                        }}
                        aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                      >
                        <Heart size={14} fill={saved ? '#e11d48' : 'none'} />
                      </button>
                    </div>
                    <div className="product-body">
                      <h3
                        className="product-title"
                        onClick={() => openProduct(item)}
                      >
                        {item.title}
                      </h3>
                      <div className="price-row">
                        <span className="price-now">₹{item.price}</span>
                        <span className="price-old">₹{item.mrp}</span>
                      </div>
                      <button
                        type="button"
                        className="btn-comic btn-comic-rect"
                        onClick={() => handleAddToCart(item, 'Matte Black', 1)}
                      >
                        <ShoppingCart size={13} />
                        ADD
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* FULL FILTERABLE A4 COLLECTION */}
        <section
          className="section-block"
          ref={catalogRef}
          id="collection"
          aria-labelledby="catalog-heading"
          style={{ scrollMarginTop: 72 }}
        >
          <div className="container">
            <div className="section-header">
              <div className="section-title-wrap">
                <h2 id="catalog-heading" className="comic-title section-title">
                  {showWishlistOnly
                    ? 'SAVED WISHLIST'
                    : activeCategory === 'all'
                    ? 'ALL A4 FRAME SETS'
                    : `${activeCategory.toUpperCase()} FRAMES`}
                </h2>
                <TitleSwoop />
              </div>
              {showWishlistOnly && (
                <button
                  type="button"
                  className="section-link"
                  onClick={() => setShowWishlistOnly(false)}
                >
                  Show All
                </button>
              )}
            </div>

            <div className="filter-bar">
              <div className="filter-chips" role="tablist" aria-label="Filter collection">
                <button
                  type="button"
                  role="tab"
                  aria-selected={!showWishlistOnly && activeCategory === 'all'}
                  className={`filter-chip ${!showWishlistOnly && activeCategory === 'all' ? 'active' : ''}`}
                  onClick={() => {
                    setShowWishlistOnly(false);
                    setActiveCategory('all');
                  }}
                >
                  All ({products.length})
                </button>
                {publishedCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={!showWishlistOnly && activeCategory === cat.slug}
                    className={`filter-chip ${!showWishlistOnly && activeCategory === cat.slug ? 'active' : ''}`}
                    onClick={() => {
                      setShowWishlistOnly(false);
                      setActiveCategory(cat.slug);
                    }}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              <select
                className="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort products"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="discount">Biggest Savings</option>
              </select>
            </div>

            {filteredProducts.length === 0 ? (
              <div
                style={{
                  background: '#fff',
                  border: '1.5px solid #e7e0d2',
                  borderRadius: 16,
                  padding: '38px 18px',
                  textAlign: 'center',
                }}
              >
                <p style={{ fontWeight: 800, marginBottom: 6 }}>No framed sets found here yet</p>
                <p style={{ fontSize: 13, color: '#5a554c', marginBottom: 14 }}>
                  Tap the heart icon on any A4 frame kit to save your favourites.
                </p>
                <button
                  type="button"
                  className="btn-comic"
                  onClick={() => {
                    setShowWishlistOnly(false);
                    setActiveCategory('all');
                  }}
                >
                  Browse All Frames
                </button>
              </div>
            ) : (
              <div className="product-grid">
                {filteredProducts.map((item) => {
                  const saved = wishlist.includes(item.id);
                  const savings = item.mrp - item.price;
                  return (
                    <article className="product-card" key={item.id}>
                      <div
                        className="product-media"
                        onClick={() => openProduct(item)}
                      >
                        <span className={`product-tag ${item.badge === 'New' ? 'dark' : ''}`}>
                          {item.badge}
                        </span>
                        <img src={item.image} alt={item.title} loading="lazy" />
                        <button
                          type="button"
                          className={`wishlist-btn ${saved ? 'saved' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleWishlist(item.id);
                          }}
                          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                        >
                          <Heart size={15} fill={saved ? '#e11d48' : 'none'} />
                        </button>
                      </div>

                      <div className="product-body">
                        <h3
                          className="product-title"
                          onClick={() => openProduct(item)}
                        >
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
                          onClick={() => handleAddToCart(item, 'Matte Black', 1)}
                        >
                          <ShoppingCart size={13} />
                          ADD TO CART
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* WHY A4 POSTER FRAMES */}
            <div className="why-strip">
              <div>
                <h3>CRAFTED FOR A4 GALLERY WALLS</h3>
                <p>
                  Every Hangify kit arrives pre-framed with crisp archival prints, shatterproof acrylic glazing, and ready-to-hang hardware — zero framing shop trips needed.
                </p>
              </div>
              <div className="why-specs">
                <div className="why-spec">
                  <strong>21×29.7</strong>
                  <span>True A4 cm</span>
                </div>
                <div className="why-spec">
                  <strong>300 GSM</strong>
                  <span>Matte Print</span>
                </div>
                <div className="why-spec">
                  <strong>4 Finishes</strong>
                  <span>Frame Colors</span>
                </div>
              </div>
            </div>
          </div>
        </section>
          </>
        )}
      </main>

      {/* FOOTER */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand">
              <div className="brand-logo" style={{ paddingLeft: 0 }}>
                <HangifyLogo theme="dark" />
              </div>
              <p>
                Aesthetic A4 poster frames, curated gallery setups, and custom wall art made easy for desk rooms, studios, and bedrooms.
              </p>
            </div>

            <div className="footer-col">
              <h4>Shop</h4>
              <ul>
                <li>
                  <button type="button" onClick={() => handleSelectCategory('all')}>
                    All A4 Frames
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleSelectCategory('cars')}>
                    Cars
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleSelectCategory('anime')}>
                    Anime
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleSelectCategory('gaming')}>
                    Gaming
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => jumpToSection('best-sellers')}>
                    Best Sellers
                  </button>
                </li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Policies &amp; Support</h4>
              <ul>
                {LEGAL_ROUTES.map((r) => (
                  <li key={r.key}>
                    <button type="button" onClick={() => openLegalPage(r.key)}>
                      {r.label}
                    </button>
                  </li>
                ))}
                <li>
                  <a href="mailto:contact@hangify.in">contact@hangify.in</a>
                </li>
                <li>
                  <a href="tel:+919382013904">+91 93820 13904</a>
                </li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Customer Care</h4>
              <ul>
                <li>
                  <button type="button" onClick={() => setCartOpen(true)}>
                    Your Bag ({cartCount})
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setShowWishlistOnly(true);
                      scrollToCatalog();
                    }}
                  >
                    Saved Wishlist ({wishlist.length})
                  </button>
                </li>
                <li>
                  <button type="button" onClick={openDashboard}>
                    Admin Dashboard
                  </button>
                </li>
                <li>
                  <a href="#collection">Free Delivery Above ₹799</a>
                </li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Get 10% Off First Order</h4>
              <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.72)', margin: 0 }}>
                Join for fresh A4 poster drops &amp; bundle deals. Code: <strong>HANG10</strong>
              </p>
              <form className="footer-newsletter" onSubmit={handleNewsletter}>
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="you@example.com"
                  aria-label="Email address"
                />
                <button type="submit" className="btn-comic" style={{ padding: '9px 15px' }}>
                  {subscribed ? <Check size={15} /> : 'Join'}
                </button>
              </form>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© 2027 Hangify. All rights reserved.</span>
            <span>Hand-curated A4 Poster Frames · Easy Setup Guaranteed</span>
          </div>
        </div>
      </footer>

      {/* MODALS & DRAWERS */}
      {menuOpen && (
        <MenuDrawer
          categories={publishedCategories}
          wishlistCount={wishlist.length}
          onClose={() => setMenuOpen(false)}
          onSelectCategory={handleSelectCategory}
          onJumpToSection={jumpToSection}
          onOpenDashboard={openDashboard}
          onOpenCart={() => {
          setCartOpen(true);
          analytics.cartView();
        }}
          onShowWishlist={() => {
            setShowWishlistOnly(true);
            scrollToCatalog();
          }}
        />
      )}

      {searchOpen && (
        <SearchModal
          products={products}
          onClose={() => setSearchOpen(false)}
          onAddToCart={handleAddToCart}
          onOpenProduct={openProduct}
        />
      )}

      {cartOpen && (
        <CartDrawer
          items={cart}
          onClose={() => setCartOpen(false)}
          onUpdateQty={handleUpdateQty}
          onRemove={handleRemoveItem}
          onClearCart={() => setCart([])}
          onOrderCreated={handleOrderCreated}
          onProceedToCheckout={openCheckout}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <Check size={15} color="#ffc71f" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
