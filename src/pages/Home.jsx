import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { catalogImage } from '../data/categoryContent';
import { stages, products } from '../data/products';
import { ProductGrid } from '../components/Products';

const homeCategories = [
  { id: 'maternity', label: 'Maternity Wear', imageKey: catalogImage(57), path: '/maternity' },
  { id: 'baby', label: 'Baby Dresses', imageKey: catalogImage(25), path: '/baby' },
  { id: 'kids', label: 'Kids Wear', imageKey: catalogImage(29), path: '/kids' },
  { id: 'toys', label: 'Toys & Play', imageKey: catalogImage(48), path: '/toys' },
  { id: 'newborn', label: 'Newborn Outfits', imageKey: catalogImage(58), path: '/newborn' },
];

export function Home() {
  useEffect(() => {
    document.body.classList.add('home-no-scroll');
    return () => {
      document.body.classList.remove('home-no-scroll');
    };
  }, []);

  const featuredProducts = products.filter(p => p.rating >= 4.7).slice(0, 4);

  return (
    <div className="home-shopping-page">
      {/* 1. Shop by Category - Immediately below header */}
      <section className="shop-by-category-strip" aria-label="Shop by Category">
        <div className="category-strip-container">
          <div className="category-strip-track">
            {homeCategories.map(cat => (
              <Link key={cat.id} to={cat.path} className="category-strip-item">
                <div className="category-strip-circle">
                  <img src={cat.imageKey} alt={cat.label} loading="eager" />
                </div>
                <span className="category-strip-name">{cat.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Compact Promotional Banner */}
      <section className="compact-promo-banner-section">
        <div className="compact-promo-banner">
          <div className="banner-content">
            <h1>Maternity Wear, Baby Dresses & Toys</h1>
            <p className="banner-subtitle">
              Pure soft cotton dresses, comfortable nursing wear, and playful learning toys.
              <br />
              Thoughtfully crafted with gentle, breathable fabrics for everyday newborn comfort.
              <br />
              Curated essentials designed with love for happy mothers and blooming babies.
            </p>
            <div className="banner-actions">
              <Link to="/shop" className="button banner-button">
                Shop Collection
              </Link>
            </div>
          </div>
          <div className="banner-image-wrap">
            <img
              src="/images/hero.jpg"
              alt="Mother and baby with tenderness"
              fetchPriority="high"
            />
          </div>
        </div>
      </section>

      {/* 3. Mobile-Only Engaging Sections (Fills dead space only on mobile mode) */}
      <div className="home-mobile-sections">
        {/* Quick Shop by Stage */}
        <section className="compact-stage-section" aria-label="Shop by Family Stage">
          <div className="section-head-compact">
            <div>
              <h2 className="compact-section-title">Shop by Stage</h2>
              <p className="compact-section-sub">Curated essentials for every little milestone</p>
            </div>
            <Link to="/shop" className="view-all-link">View all →</Link>
          </div>
          <div className="stage-pills-row">
            {stages.map(([sId, sLabel]) => (
              <Link key={sId} to={'/stage/' + sId} className="stage-pill">
                {sLabel}
              </Link>
            ))}
          </div>
        </section>

        {/* Most Loved Essentials */}
        <section className="compact-products-section" aria-label="Most Loved Essentials">
          <div className="section-head-compact">
            <div>
              <h2 className="compact-section-title">Most Loved Essentials</h2>
              <p className="compact-section-sub">Top picks for mothers & little ones</p>
            </div>
            <Link to="/shop" className="view-all-link">View all →</Link>
          </div>
          <ProductGrid products={featuredProducts} />
        </section>

        {/* Smart Journey CTA Card */}
        <section className="compact-journey-cta-section">
          <div className="compact-journey-card">
            <div>
              <span className="journey-card-tag">PERSONALIZED ESSENTIALS</span>
              <h3>Expecting or have a little one?</h3>
              <p>Personalize your stage to get medical & pediatric guided checklists.</p>
            </div>
            <Link to="/baby-profile" className="button journey-cta-button">
              Start Journey →
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
