import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { SlidersHorizontal, X, PackageCheck } from 'lucide-react';
import { products, stages, bundles } from '../../data/products';
import { ProductGrid } from '../../components/Products';
import { categoryContent, catalogImage } from '../../data/categoryContent';

export function CategoryPageTemplate({
  categoryId,
  title,
  subtitle,
  relatedBundleIndex = 0
}) {
  const content = categoryContent[categoryId] || { label: title, description: subtitle, tags: [] };
  const displayTitle = title || content.label;
  const displaySubtitle = subtitle || content.description;
  const thumbImage = content.image ? catalogImage(content.image) : null;

  const [stageFilter, setStageFilter] = useState('');
  const [priceFilter, setPriceFilter] = useState('');
  const [sort, setSort] = useState('recommended');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [drawer, setDrawer] = useState(false);

  // Filter products strictly for this category
  const filteredProducts = useMemo(() => {
    let list = products.filter(p => p.category === categoryId);

    if (stageFilter) {
      list = list.filter(p => p.stages.includes(stageFilter));
    }
    if (priceFilter) {
      list = list.filter(p => p.price <= Number(priceFilter));
    }
    if (inStockOnly) {
      list = list.filter(p => p.available);
    }

    // Sorting
    return [...list].sort((a, b) => {
      if (sort === 'low') return a.price - b.price;
      if (sort === 'high') return b.price - a.price;
      if (sort === 'new') return b.created - a.created;
      if (sort === 'popular') return b.reviews - a.reviews;
      return b.rating - a.rating;
    });
  }, [categoryId, stageFilter, priceFilter, inStockOnly, sort]);

  const candidateBundle = bundles[relatedBundleIndex];
  const bundle = candidateBundle?.[3]?.some(id => products.some(p => p.id === id && p.category === categoryId)) ? candidateBundle : null;
  const categoryStages = stages.filter(([id]) => products.some(p => p.category === categoryId && p.stages.includes(id)));

  return (
    <div className="page category-page-simplified">
      {/* 1. Breadcrumb */}
      <div className="breadcrumb">
        <Link to="/">Home</Link> / <Link to="/shop">Shop</Link> / <span>{displayTitle}</span>
      </div>

      {/* 2. Shop Toolbar with Filters & Sort */}
      <div className="shop-toolbar compact-toolbar">
        <div className="toolbar-quick-filters">
          <button className="filter-mobile-btn button secondary" onClick={() => setDrawer(true)}>
            <SlidersHorizontal size={15} /> Filters
          </button>

          {/* Quick Stage Filter */}
          <div className="quick-filter-select">
            <label htmlFor={`stage-select-${categoryId}`} className="sr-only">Age / Stage</label>
            <select
              id={`stage-select-${categoryId}`}
              value={stageFilter}
              onChange={e => setStageFilter(e.target.value)}
              aria-label="Filter by age or stage"
            >
              <option value="">Age: All stages</option>
              {categoryStages.map(([sId, sLabel]) => (
                <option key={sId} value={sId}>{sLabel}</option>
              ))}
            </select>
          </div>

          {/* Quick Price Filter */}
          <div className="quick-filter-select">
            <label htmlFor={`price-select-${categoryId}`} className="sr-only">Price</label>
            <select
              id={`price-select-${categoryId}`}
              value={priceFilter}
              onChange={e => setPriceFilter(e.target.value)}
              aria-label="Filter by price"
            >
              <option value="">Price: All prices</option>
              <option value="500">Under ₹500</option>
              <option value="1000">Under ₹1,000</option>
              <option value="2000">Under ₹2,000</option>
              <option value="5000">Under ₹5,000</option>
            </select>
          </div>
        </div>

        <div className="toolbar-controls">
          <label className="sort-label">
            Sort:
            <select aria-label="Sort products" value={sort} onChange={e => setSort(e.target.value)}>
              <option value="recommended">Recommended</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="popular">Most Loved</option>
              <option value="new">Newest</option>
            </select>
          </label>
        </div>
      </div>

      {/* 4. Main Products Layout: Filters Sidebar + Product Grid */}
      <div className="shop-layout">
        <aside className={'filters ' + (drawer ? 'visible' : '')}>
          <div className="filter-top">
            <h3>Refine {displayTitle}</h3>
            <button className="icon-button filter-mobile" aria-label="Close filters" onClick={() => setDrawer(false)}>
              <X size={18} />
            </button>
          </div>

          {/* Filter by Stage */}
          <label className="filter-label">
            Growth Stage
            <select value={stageFilter} onChange={e => setStageFilter(e.target.value)}>
              <option value="">All Stages</option>
              {categoryStages.map(([sId, sLabel]) => (
                <option key={sId} value={sId}>{sLabel}</option>
              ))}
            </select>
          </label>

          {/* Filter by Price */}
          <label className="filter-label">
            Price Range
            <select value={priceFilter} onChange={e => setPriceFilter(e.target.value)}>
              <option value="">Any Price</option>
              <option value="500">Under ₹500</option>
              <option value="1000">Under ₹1,000</option>
              <option value="2000">Under ₹2,000</option>
              <option value="5000">Under ₹5,000</option>
            </select>
          </label>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={e => setInStockOnly(e.target.checked)}
            />
            In stock only
          </label>

          {(stageFilter || priceFilter || inStockOnly) && (
            <button
              className="text-link clear-filters-btn"
              onClick={() => {
                setStageFilter('');
                setPriceFilter('');
                setInStockOnly(false);
              }}
            >
              Reset filters
            </button>
          )}

          <button className="button filter-mobile" onClick={() => setDrawer(false)}>
            Show {filteredProducts.length} items
          </button>
        </aside>

        <div className="products-container">
          <ProductGrid products={filteredProducts} stage={stageFilter} />
        </div>
      </div>
    </div>
  );
}
