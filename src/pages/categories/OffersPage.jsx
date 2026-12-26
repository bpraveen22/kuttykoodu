import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Tag, Sparkles, SlidersHorizontal, X } from 'lucide-react';
import { products, stages } from '../../data/products';
import { ProductGrid } from '../../components/Products';

export function OffersPage() {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [sort, setSort] = useState('recommended');
  const [drawer, setDrawer] = useState(false);

  // Offers: Products with discount >= 20%
  const discountedProducts = useMemo(() => {
    let list = products.filter(p => (1 - p.price / p.original) >= 0.20);

    if (selectedCategory) {
      list = list.filter(p => p.category === selectedCategory);
    }

    list = [...list].sort((a, b) => {
      if (sort === 'low') return a.price - b.price;
      if (sort === 'high') return b.price - a.price;
      if (sort === 'discount') return (1 - b.price / b.original) - (1 - a.price / a.original);
      return b.rating - a.rating;
    });

    return list;
  }, [selectedCategory, sort]);

  return (
    <div className="page category-page">
      <div className="breadcrumb">
        <Link to="/">Home</Link> / <span>Special Offers</span>
      </div>

      <div className="category-hero-card offers-hero">
        <div className="category-hero-info">
          <p className="eyebrow category-hero-eyebrow">
            <Tag size={15} /> A LITTLE MORE LOVE, FOR LESS
          </p>
          <h1 className="category-hero-title">Exclusive Baby & Mom Deals</h1>
          <p className="category-hero-desc">
            Enjoy handpicked discounts of 20% to 35% off across daily essentials, hospital kits, nursing staples, and cozy sleepsuits.
          </p>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="category-filter-chips">
        <button
          className={selectedCategory === '' ? 'active' : ''}
          onClick={() => setSelectedCategory('')}
        >
          All Offers ({products.filter(p => (1 - p.price / p.original) >= 0.2).length})
        </button>
        {['maternity', 'newborn', 'baby', 'kids', 'feeding', 'toys'].map(cat => (
          <button
            key={cat}
            className={selectedCategory === cat ? 'active' : ''}
            onClick={() => setSelectedCategory(selectedCategory === cat ? '' : cat)}
          >
            {cat.charAt(0).toUpperCase() + cat.slice(1)} Deals
          </button>
        ))}
        <Link to="/shop?bundles=1" className="button secondary small-btn">
          Bundle Deals
        </Link>
      </div>

      <div className="shop-toolbar">
        <span className="product-count-badge">
          <strong>{discountedProducts.length}</strong> special offers available
        </span>

        <div className="toolbar-controls">
          <label>
            Sort by
            <select value={sort} onChange={e => setSort(e.target.value)}>
              <option value="recommended">Recommended</option>
              <option value="discount">Highest Discount</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
            </select>
          </label>
        </div>
      </div>

      <ProductGrid products={discountedProducts} />
    </div>
  );
}
