import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { NativeDialog } from './NativeDialog';

export const Header: React.FC = () => {
  const {
    route,
    navigate,
    user,
    displayName,
    photoURL,
    isAdmin,
    announcement,
    announcementReady,
    products,
    cart,
    wishlist,
    activeCategory,
    jumpToCategory,
    setCartOpen,
    setWishlistOpen,
    setSearchOpen,
    themePref,
    toggleTheme,
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const showAvatarImg = Boolean(user && photoURL && failedAvatarUrl !== photoURL);

  const validProductIds = new Set(products.map((p) => p.id));
  const cartCount = cart.reduce(
    (sum, item) => (validProductIds.has(item.id) ? sum + item.qty : sum),
    0
  );
  const wishlistCount = wishlist.filter((id) => validProductIds.has(id)).length;
  const firstName = user ? (displayName || user.displayName || user.email || 'Profile').split(' ')[0] : '';

  const barStyle: React.CSSProperties | undefined =
    announcementReady && (announcement.backgroundColor || announcement.textColor)
      ? {
          ...(announcement.backgroundColor
            ? { backgroundColor: announcement.backgroundColor }
            : {}),
          ...(announcement.textColor ? { color: announcement.textColor } : {}),
        }
      : undefined;

  const showBar = !announcementReady || announcement.visible !== false;

  return (
    <>
      {showBar ? (
        <div
          className={`announcement-bar ${announcementReady ? '' : 'is-pending'}`}
          style={barStyle}
          aria-hidden={!announcementReady}
        >
          {announcementReady ? announcement.text : '\u00A0'}
        </div>
      ) : null}

      <header className="site-header">
        <div className="container header-inner">
          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            aria-label="Open navigation menu"
            onClick={() => setMobileMenuOpen(true)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <nav className="desktop-nav" aria-label="Primary navigation">
            <ul className="nav-list">
              <li>
                <button
                  type="button"
                  className={route === 'store' && activeCategory === 'all' ? 'is-active' : undefined}
                  onClick={() => jumpToCategory('all')}
                >
                  Shop
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={route === 'store' && activeCategory === 'jackets' ? 'is-active' : undefined}
                  onClick={() => jumpToCategory('jackets')}
                >
                  Jackets
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={route === 'store' && activeCategory === 'watches' ? 'is-active' : undefined}
                  onClick={() => jumpToCategory('watches')}
                >
                  Watches
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('store', 'pairings')}>
                  Pairings
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('store', 'about')}>
                  Craft
                </button>
              </li>
            </ul>
          </nav>

          <button
            type="button"
            className="brand-mark"
            aria-label="J and W home"
            onClick={() => navigate('store')}
          >
            <span className="brand-wordmark">
              J<span className="amp">&amp;</span>W
            </span>
            <span className="brand-sub">Outerwear · Horology</span>
          </button>

          <div className="header-actions">
            {isAdmin ? (
              <button
                type="button"
                className="icon-btn"
                onClick={() => navigate('admin')}
                aria-label="Open Admin Console"
              >
                <span className="btn-label">Admin</span>
              </button>
            ) : null}

            <button
              type="button"
              className="icon-btn header-theme-btn"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
            >
              <svg
                className="theme-icon-moon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
              <svg
                className="theme-icon-sun"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            </button>

            <button
              type="button"
              className={`icon-btn ${route === 'account' || route === 'profile' ? 'is-active' : ''}`}
              aria-label={user ? `Profile (${firstName})` : 'Sign in to your account'}
              onClick={() => navigate(user ? 'profile' : 'account')}
            >
              {showAvatarImg ? (
                <img
                  src={photoURL}
                  alt=""
                  className="header-avatar-img"
                  width={22}
                  height={22}
                  onError={() => setFailedAvatarUrl(photoURL)}
                />
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M5 21a7 7 0 0 1 14 0" />
                </svg>
              )}
              <span className="btn-label">{user ? firstName : 'Account'}</span>
            </button>

            <button
              type="button"
              className="icon-btn"
              aria-label="Search jackets and watches"
              onClick={() => setSearchOpen(true)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>

            <button
              type="button"
              className="icon-btn"
              aria-label="Open wishlist"
              onClick={() => setWishlistOpen(true)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              <span className="badge-pill" data-count={wishlistCount}>
                {wishlistCount}
              </span>
            </button>

            <button
              type="button"
              className="icon-btn"
              aria-label="Open shopping bag"
              onClick={() => setCartOpen(true)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              <span className="btn-label">Bag</span>
              <span className="badge-pill" data-count={cartCount}>
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      <NativeDialog
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="J&W Menu"
        titleId="mobile-menu-title"
        variant="drawer-left"
      >
        <nav aria-label="Mobile navigation">
          <ul
            className="nav-list"
            style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '18px', fontSize: '18px' }}
          >
            <li>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  jumpToCategory('all');
                }}
              >
                Shop All
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  jumpToCategory('jackets');
                }}
              >
                Jackets
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  jumpToCategory('watches');
                }}
              >
                Watches
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('store', 'pairings');
                }}
              >
                Signature Pairings
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate(user ? 'profile' : 'account');
                }}
              >
                {user ? `Profile (${firstName})` : 'Sign In'}
              </button>
            </li>
            {isAdmin ? (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('admin');
                  }}
                >
                  Admin Console
                </button>
              </li>
            ) : null}
            <li>
              <button
                type="button"
                onClick={toggleTheme}
              >
                Theme: {themePref === 'dark' ? 'Dark' : themePref === 'light' ? 'Light' : 'Auto'}
              </button>
            </li>
          </ul>
        </nav>
      </NativeDialog>
    </>
  );
};
