import React, { useMemo, useState } from 'react';
import { useCatalog } from '../hooks/useCatalog';
import { useStore } from '../context/StoreContext';
import { getProductPriceRange } from '../lib/format';
import { ProductCard } from './ProductCard';

export const CatalogSection: React.FC = () => {
  const { products } = useCatalog();
  const { activeCategory, setActiveCategory } = useStore();
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [queryText, setQueryText] = useState('');

  const jacketCount = useMemo(
    () => products.filter((p) => p.category === 'jackets').length,
    [products]
  );
  const watchCount = useMemo(
    () => products.filter((p) => p.category === 'watches').length,
    [products]
  );

  const visibleProducts = useMemo(() => {
    const term = queryText.trim().toLowerCase();
    const filtered = products.filter((p) => {
      if (activeCategory !== 'all' && p.category !== activeCategory) return false;
      if (!term) return true;
      return (
        p.name.toLowerCase().includes(term) ||
        p.subtitle.toLowerCase().includes(term) ||
        p.categoryLabel.toLowerCase().includes(term)
      );
    });

    if (sortBy === 'price-asc') {
      return [...filtered].sort(
        (a, b) => getProductPriceRange(a).min - getProductPriceRange(b).min
      );
    }
    if (sortBy === 'price-desc') {
      return [...filtered].sort(
        (a, b) => getProductPriceRange(b).min - getProductPriceRange(a).min
      );
    }
    return filtered;
  }, [products, activeCategory, sortBy, queryText]);

  return (
    <section id="shop" className="section-pad" style={{ paddingTop: 0 }} aria-labelledby="catalog-title">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="kicker">The Collection</span>
            <h2 id="catalog-title" className="section-heading">
              Jackets &amp; Timepieces
            </h2>
            <p className="section-lead">
              Select any piece for full material specifications, sizing, and multi-angle imagery.
            </p>
          </div>
        </div>

        <div className="catalog-toolbar">
          <div className="filter-pills" role="group" aria-label="Filter products by category">
            <button
              type="button"
              className={`filter-pill ${activeCategory === 'all' ? 'is-active' : ''}`}
              aria-pressed={activeCategory === 'all'}
              onClick={() => setActiveCategory('all')}
            >
              All ({products.length})
            </button>
            <button
              type="button"
              className={`filter-pill ${activeCategory === 'jackets' ? 'is-active' : ''}`}
              aria-pressed={activeCategory === 'jackets'}
              onClick={() => setActiveCategory('jackets')}
            >
              Jackets ({jacketCount})
            </button>
            <button
              type="button"
              className={`filter-pill ${activeCategory === 'watches' ? 'is-active' : ''}`}
              aria-pressed={activeCategory === 'watches'}
              onClick={() => setActiveCategory('watches')}
            >
              Watches ({watchCount})
            </button>
          </div>

          <div className="toolbar-right">
            <label htmlFor="catalog-filter-input" className="visually-hidden">
              Filter collection by keyword
            </label>
            <input
              id="catalog-filter-input"
              type="search"
              className="control-input"
              placeholder="Filter items..."
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
            />

            <label htmlFor="catalog-sort" className="visually-hidden">
              Sort products
            </label>
            <select
              id="catalog-sort"
              name="catalog-sort"
              className="control-select"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc')
              }
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {(queryText.trim() !== '' || activeCategory !== 'all') && visibleProducts.length > 0 ? (
          <div className="catalog-results-meta" aria-live="polite">
            <span>
              Showing {visibleProducts.length} of {products.length} pieces
            </span>
            {queryText.trim() !== '' ? (
              <button
                type="button"
                className="link-muted"
                onClick={() => setQueryText('')}
              >
                Clear search
              </button>
            ) : null}
          </div>
        ) : null}

        {visibleProducts.length === 0 ? (
          <div className="empty-state">
            <p>No pieces matched your current filter.</p>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setQueryText('');
                setActiveCategory('all');
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="product-grid">
            {visibleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
