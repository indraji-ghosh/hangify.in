import { LayoutDashboard, Menu, Search, ShoppingBag, Sparkles, Truck } from 'lucide-react';
import HangifyLogo from './HangifyLogo.jsx';

export default function Header({
  cartCount,
  onOpenMenu,
  onOpenSearch,
  onOpenCart,
  onOpenDashboard,
  onJumpToSection,
  onSelectCategory,
  onGoHome,
}) {
  return (
    <>
      <div className="announcement-bar" role="region" aria-label="Store promotion">
        <Truck size={15} color="#ffc71f" aria-hidden="true" />
        <span>
          <span className="price-highlight">FREE Delivery</span> on all orders above{' '}
          <span className="price-highlight">₹799</span>
        </span>
        <span className="announcement-badge">Zero Shipping Fee</span>
        {/* <Sparkles size={14} color="#ffc71f" aria-hidden="true" /> */}
      </div>

      <header className="site-header">
        <div className="container header-inner">
          <div className="header-left">
            <button
              type="button"
              className="icon-btn"
              onClick={onOpenMenu}
              aria-label="Open navigation menu"
            >
              <Menu size={24} strokeWidth={2.2} />
            </button>

            <nav className="desktop-nav" aria-label="Primary">
              <button type="button" onClick={() => onSelectCategory('all')}>
                Shop All
              </button>
              <button type="button" onClick={() => onSelectCategory('cars')}>
                Cars
              </button>
              <button type="button" onClick={() => onJumpToSection('best-sellers')}>
                Best Sellers
              </button>
              <button type="button" onClick={() => onJumpToSection('new-launches')}>
                New Launches
              </button>
            </nav>
          </div>

          <button
            type="button"
            className="brand-logo"
            onClick={onGoHome}
            aria-label="Hangify home"
          >
            <HangifyLogo theme="light" />
          </button>

          <div className="header-right">
            <button
              type="button"
              className="icon-btn dash-header-btn"
              onClick={onOpenDashboard}
              aria-label="Open store dashboard"
              title="Store Dashboard"
            >
              <LayoutDashboard size={20} strokeWidth={2.2} />
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={onOpenSearch}
              aria-label="Search posters and frames"
            >
              <Search size={22} strokeWidth={2.3} />
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={onOpenCart}
              aria-label={`Open shopping bag with ${cartCount} items`}
            >
              <ShoppingBag size={23} strokeWidth={2.2} />
              <span className="cart-badge">{cartCount}</span>
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
