import React, { Suspense, lazy } from 'react';
import { CartDrawer } from './components/CartDrawer';
import { CatalogSection } from './components/CatalogSection';
import { CheckoutDialog } from './components/CheckoutDialog';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { QuickViewDialog } from './components/QuickViewDialog';
import { StorePoliciesDialog } from './components/StorePoliciesDialog';
import {
  CategoryShowcase,
  CraftSection,
  Footer,
  NewsletterSection,
  PairingsSection,
  TrustStrip,
} from './components/StoreSections';
import { SearchDialog, WishlistDialog } from './components/WishlistSearchDialogs';
import { StoreProvider, useStore } from './context/StoreContext';
import { AccountPage } from './pages/AccountPage';

const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((mod) => ({ default: mod.AdminPage }))
);

const AppShell: React.FC = () => {
  const { route, toastMessage } = useStore();

  return (
    <>
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to content
      </a>

      <Header />

      <main id="main-content" tabIndex={-1}>
        {route === 'account' || route === 'profile' ? (
          <AccountPage />
        ) : route === 'admin' ? (
          <Suspense
            fallback={
              <div className="container admin-wrap">
                <p className="product-sub">Loading Admin Console...</p>
              </div>
            }
          >
            <AdminPage />
          </Suspense>
        ) : (
          <>
            <Hero />
            <TrustStrip />
            <CategoryShowcase />
            <CatalogSection />
            <CraftSection />
            <PairingsSection />
            <NewsletterSection />
          </>
        )}
      </main>

      <Footer />

      <QuickViewDialog />
      <CartDrawer />
      <CheckoutDialog />
      <WishlistDialog />
      <SearchDialog />
      <StorePoliciesDialog />

      <div
        className={`toast ${toastMessage ? 'is-visible' : ''}`}
        role="status"
        aria-live="polite"
      >
        {toastMessage}
      </div>
    </>
  );
};

export const App: React.FC = () => (
  <StoreProvider>
    <AppShell />
  </StoreProvider>
);

export default App;
