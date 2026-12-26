import React, { useState, useEffect } from 'react';
import { Link, useParams, useLocation, useSearchParams, useNavigate } from 'react-router-dom';
import {
  SlidersHorizontal,
  X,
  Star,
  Heart,
  Minus,
  Plus,
  Check,
  PackageCheck,
  ShoppingBag,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { products, stages, categories, money, bundles } from '../data/products';
import { ProductGrid, Photo, SectionTitle } from '../components/Products';
import { useStore } from '../store';
import {
  matchesSearch,
  searchStages,
  completeNeed,
  bundleStages,
  stageLabel,
  currentStage
} from '../data/journey';

export function Shop() {
  const { update } = useStore();
  const loc = useLocation();
  const { stage } = useParams();
  const [params] = useSearchParams();

  useEffect(() => {
    if (stages.some(s => s[0] === stage)) {
      update('selectedStage', stage);
    }
  }, [stage, update]);

  const initialCat = params.get('category') || '';
  const [filters, setFilters] = useState({
    category: initialCat,
    stage: stage || '',
    price: '',
    size: '',
    brand: '',
    rating: '',
    stock: false
  });
  const [sort, setSort] = useState('recommended');
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    setFilters(f => ({
      ...f,
      category: initialCat,
      stage: stage || f.stage
    }));
  }, [initialCat, stage]);

  const q = params.get('q') || '';

  let list = products.filter(p => {
    if (filters.category && p.category !== filters.category) return false;
    if (filters.stage && !p.stages.includes(filters.stage)) return false;
    if (filters.price && p.price > Number(filters.price)) return false;
    if (filters.size && !p.sizes.includes(filters.size)) return false;
    if (filters.brand && p.brand !== filters.brand) return false;
    if (filters.rating && p.rating < Number(filters.rating)) return false;
    if (filters.stock && !p.available) return false;
    return true;
  });

  if (q) {
    list = list.filter(p => matchesSearch(p, q));
  }

  if (loc.pathname === '/offers') {
    list = list.filter(p => (1 - p.price / p.original) >= 0.2);
  }

  list.sort((a, b) => {
    if (sort === 'low') return a.price - b.price;
    if (sort === 'high') return b.price - a.price;
    if (sort === 'new') return b.created - a.created;
    if (sort === 'popular') return b.reviews - a.reviews;
    return b.rating - a.rating;
  });

  const pageTitle = q
    ? `Results for “${q}”`
    : stage
    ? `${stages.find(s => s[0] === stage)?.[1] || 'Stage'} Essentials`
    : filters.category
    ? categories.find(c => c[0] === filters.category)?.[1] || 'Shop'
    : loc.pathname === '/offers'
    ? 'Special Offers'
    : 'Shop All';

  function renderSelect(key, options, label) {
    return (
      <label className="filter-label">
        {label}
        <select
          value={filters[key]}
          onChange={e => setFilters({ ...filters, [key]: e.target.value })}
        >
          <option value="">All {label.toLowerCase()}</option>
          {options.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>
    );
  }

  return (
    <div className="page shop-page-compact">
      <div className="breadcrumb">
        <Link to="/">Home</Link> / <span>Shop</span>
        {stage && <> / <span>{stages.find(s => s[0] === stage)?.[1]}</span></>}
      </div>

      <div className="page-heading-compact">
        <h1>{pageTitle}</h1>
        <p>Thoughtfully selected for every step of growing up.</p>
      </div>

      {/* Quick Category Filter Bar */}
      <div className="shop-category-pills" role="navigation" aria-label="Quick category selector">
        {[
          ['', 'All Collection'],
          ['maternity', 'Maternity Wear'],
          ['baby', 'Baby Dresses'],
          ['kids', 'Kids Wear'],
          ['toys', 'Toys & Play'],
          ['newborn', 'Newborn Outfits']
        ].map(([id, label]) => (
          <button
            key={id || 'all'}
            className={`shop-pill ${filters.category === id ? 'active' : ''}`}
            onClick={() => setFilters({ ...filters, category: id })}
          >
            {label}
          </button>
        ))}
      </div>

      {q && searchStages(q).length > 0 && (
        <div className="search-stage-results">
          <h2>Matching Stages</h2>
          <div className="chips">
            {searchStages(q).map(([id, label]) => (
              <Link className="button secondary" key={id} to={'/stage/' + id}>
                {label}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="shop-toolbar compact-toolbar">
        <span className="product-count-badge">
          Showing <strong>{list.length}</strong> items
        </span>

        <button className="filter-mobile-btn button secondary" onClick={() => setDrawer(true)}>
          <SlidersHorizontal size={15} /> Filters
        </button>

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

      {/* Main Layout */}
      <div className="shop-layout">
        <aside className={'filters ' + (drawer ? 'visible' : '')}>
          <div className="filter-top">
            <h3>Filter Products</h3>
            <button
              className="icon-button filter-mobile"
              aria-label="Close filters"
              onClick={() => setDrawer(false)}
            >
              <X size={18} />
            </button>
          </div>

          {renderSelect('category', categories, 'Category')}
          {renderSelect('stage', stages.map(s => s.slice(0, 2)), 'Growth Stage')}
          {renderSelect(
            'price',
            [
              ['500', 'Under ₹500'],
              ['1000', 'Under ₹1,000'],
              ['2000', 'Under ₹2,000'],
              ['5000', 'Under ₹5,000']
            ],
            'Price'
          )}
          {renderSelect(
            'size',
            [...new Set(products.flatMap(p => p.sizes))].map(size => [size, size]),
            'Size'
          )}
          {renderSelect(
            'rating',
            [
              ['4.5', '4.5 & above'],
              ['4.8', '4.8 & above']
            ],
            'Rating'
          )}

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={filters.stock}
              onChange={e => setFilters({ ...filters, stock: e.target.checked })}
            />
            In stock only
          </label>

          {(filters.category || filters.stage || filters.price || filters.size || filters.rating || filters.stock) && (
            <button
              className="text-link clear-filters-btn"
              onClick={() =>
                setFilters({
                  category: '',
                  stage: '',
                  price: '',
                  size: '',
                  brand: '',
                  rating: '',
                  stock: false
                })
              }
            >
              Reset all filters
            </button>
          )}

          <button className="button filter-mobile" onClick={() => setDrawer(false)}>
            Show {list.length} products
          </button>
        </aside>

        <div className="products-container">
          <ProductGrid products={list} stage={filters.stage} />
        </div>
      </div>
    </div>
  );
}

export function getModelInfo(product, selectedSize = '', photoView = 0) {
  if (!product) {
    return {
      src: '/images/models/model-default.jpg',
      badge: '👶 Worn on Baby · Real Fit',
      caption: 'Real fit & soft look on baby · True to size',
      zoomClass: ''
    };
  }

  const id = String(product.id);

  // 1. Playtime Active Jogger Set (Kids - 32) [Sizes: 2-3Y, 3-4Y, 4-5Y]
  if (id === '32') {
    if (selectedSize === '3-4Y') {
      return {
        src: '/images/models/model-32-3-4y.jpg',
        badge: '🧒 Worn on 3–4 Year Child · Real Fit',
        caption: 'Real fit on 3.5-year-old child · Full standing view with stretch drawstring joggers & cozy crewneck',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    if (selectedSize === '4-5Y') {
      return {
        src: '/images/models/model-32-4-5y.jpg',
        badge: '🧒 Worn on 4–5 Year Preschooler · Real Fit',
        caption: 'Real fit on 4.5-year-old preschooler · Roomy active wear with ribbed cuffs for active play and running',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    // Default or 2-3Y
    return {
      src: '/images/models/model-32-2-3y.jpg',
      badge: selectedSize === '2-3Y' ? '🧒 Worn on 2–3 Year Toddler · Real Fit' : '🧒 Worn on Toddler · Real Fit',
      caption: 'Real fit on 2.5-year-old toddler · Cozy beige fleece sweatshirt and sage green jogger pants with white drawstring',
      zoomClass: photoView > 0 ? 'zoom-fabric' : ''
    };
  }

  // 2. Soft Fleece Cotton Hoodie (Kids - 30) [Sizes: 2-3Y, 3-4Y, 4-5Y]
  if (id === '30') {
    if (selectedSize === '3-4Y') {
      return {
        src: '/images/models/model-30-3-4y.jpg',
        badge: '🧒 Worn on 3–4 Year Child · Cozy Fit',
        caption: 'Real fit on 3.5-year-old child · Sage green fluffy sherpa fleece jacket with cute bear ears and front zipper',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    if (selectedSize === '4-5Y') {
      return {
        src: '/images/models/model-30-4-5y.jpg',
        badge: '🧒 Worn on 4–5 Year Child · Cozy Fit',
        caption: 'Real fit on 4.5-year-old preschooler · Roomy hoodie over layers with plush warmth and bear ears',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    return {
      src: '/images/models/model-30-2-3y.jpg',
      badge: selectedSize === '2-3Y' ? '🧒 Worn on 2–3 Year Toddler · Cozy Fit' : '🧒 Worn on Toddler · Real Fit',
      caption: 'Real fit on 2.5-year-old toddler · Sage green fluffy sherpa fleece jacket with cute bear ears',
      zoomClass: photoView > 0 ? 'zoom-fabric' : ''
    };
  }

  // 3. Sunny Days Dungaree Set (Kids - 29) [Sizes: 1-2Y, 2-3Y, 3-4Y, 4-5Y]
  if (id === '29') {
    if (selectedSize === '1-2Y') {
      return {
        src: '/images/models/model-29-1-2y.jpg',
        badge: '🧒 Worn on 1–2 Year Toddler · Real Fit',
        caption: 'Real fit on 18-month toddler · Sage corduroy dungarees with adjustable shoulder straps',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    if (selectedSize === '3-4Y') {
      return {
        src: '/images/models/model-29-3-4y.jpg',
        badge: '🧒 Worn on 3–4 Year Child · Real Fit',
        caption: 'Real fit on 3.5-year-old child · Breathable striped cotton tee under durable corduroy bibs',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    if (selectedSize === '4-5Y') {
      return {
        src: '/images/models/model-29-4-5y.jpg',
        badge: '🧒 Worn on 4–5 Year Child · Real Fit',
        caption: 'Real fit on 4.5-year-old preschooler · Classic roll-up cuff dungarees for everyday adventures',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    return {
      src: '/images/models/model-29-2-3y.jpg',
      badge: selectedSize ? `🧒 Worn on ${selectedSize} Toddler · Real Fit` : '🧒 Worn on Toddler · Real Fit',
      caption: 'Real fit on 2-year-old toddler · Sage corduroy dungarees over striped soft cotton tee',
      zoomClass: photoView > 0 ? 'zoom-fabric' : ''
    };
  }

  // 4. Floral Twirl Summer Dress (Kids - 31) [Sizes: 1-2Y, 2-3Y, 3-4Y, 4-5Y]
  if (id === '31') {
    if (selectedSize === '1-2Y') {
      return {
        src: '/images/models/model-31-1-2y.jpg',
        badge: '🧒 Worn on 1–2 Year Toddler · Real Fit',
        caption: '15-month-old toddler girl standing in summer floral dress with soft cotton lining',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    if (selectedSize === '3-4Y') {
      return {
        src: '/images/models/model-31-3-4y.jpg',
        badge: '🧒 Worn on 3–4 Year Child · Real Fit',
        caption: '3.5-year-old active child twirling in breezy floral summer twirl dress outdoors',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    if (selectedSize === '4-5Y') {
      return {
        src: '/images/models/model-31-4-5y.jpg',
        badge: '🧒 Worn on 4–5 Year Girl · Real Fit',
        caption: '4.5 to 5-year-old girl playing outdoors in sleeveless floral summer dress with shoes',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    return {
      src: '/images/models/model-31-2-3y.jpg',
      badge: selectedSize === '2-3Y' ? '🧒 Worn on 2–3 Year Toddler · Real Fit' : '🧒 Worn on Toddler · Real Fit',
      caption: '2.5-year-old toddler girl wearing floral twirl summer dress on nursery rug',
      zoomClass: photoView > 0 ? 'zoom-fabric' : ''
    };
  }

  // 5. Little Steps Cotton Co-ord (Kids - 13) [Sizes: 1-2Y, 2-3Y, 3-4Y, 4-5Y]
  if (id === '13') {
    if (selectedSize === '1-2Y') {
      return {
        src: '/images/models/model-13-1-2y.jpg',
        badge: '🧒 Worn on 1–2 Year Toddler · Real Fit',
        caption: 'Real fit on toddler girl · Off-white floral ribbed tee with ruffled sleeves & dusty rose shorts with tie bow',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    if (selectedSize === '3-4Y') {
      return {
        src: '/images/models/model-13-3-4y.jpg',
        badge: '🧒 Worn on 3–4 Year Child · Real Fit',
        caption: 'Real fit on 3-year-old child · Breathable floral rib tee with elastic paperbag waist shorts',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    if (selectedSize === '4-5Y') {
      return {
        src: '/images/models/model-13-4-5y.jpg',
        badge: '🧒 Worn on 4–5 Year Child · Real Fit',
        caption: 'Real fit on preschooler · Relaxed summer co-ord with comfortable ruffled shorts & bow',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    return {
      src: '/images/models/model-13-2-3y.jpg',
      badge: selectedSize ? `🧒 Worn on ${selectedSize} Toddler · Real Fit` : '🧒 Worn on Toddler · Real Fit',
      caption: 'Real fit on toddler girl · Off-white floral ribbed tee with ruffled sleeves & dusty rose shorts with tie bow',
      zoomClass: photoView > 0 ? 'zoom-fabric' : ''
    };
  }

  // 6. Pastel Bloom Baby Cardigan (Baby - 27) [Sizes: 3-6M, 6-9M, 9-12M, 1-2Y]
  if (id === '27') {
    if (photoView === 1) {
      return {
        src: '/images/models/model-27-fabric-zoom.jpg',
        badge: '🔍 Cloth Quality Zoom · 100% Organic Combed Knit',
        caption: 'Macro zoom on baby: Delicate eyelet stitch, pure combed yarn weave & natural wooden button',
        zoomClass: 'zoom-fabric'
      };
    }
    if (photoView === 2) {
      return {
        src: '/images/models/model-27-fabric-zoom.jpg',
        badge: '🔍 Stitch & Button Craft Detail',
        caption: 'Hand-finished scalloped edge, reinforced collar ribbing, and baby-safe wooden buttons on baby',
        zoomClass: 'zoom-stitch'
      };
    }
    if (selectedSize === '3-6M') {
      return {
        src: '/images/models/model-27-3-6m.jpg',
        badge: '👶 Worn on 3–6 Month Baby · Real Fit',
        caption: '4-month-old infant wearing 3–6M size · Relaxed shoulder stretch & gentle on tender skin',
        zoomClass: ''
      };
    }
    if (selectedSize === '9-12M') {
      return {
        src: '/images/models/model-27-9-12m.jpg',
        badge: '👶 Worn on 9–12 Month Baby · Real Fit',
        caption: '10-month-old crawling baby wearing 9–12M size · Flexible sleeves and breathable body',
        zoomClass: ''
      };
    }
    if (selectedSize === '1-2Y') {
      return {
        src: '/images/models/model-27-1-2y.jpg',
        badge: '👶 Worn on 1–2 Year Toddler · Real Fit',
        caption: '15-month-old toddler girl wearing 1–2Y size · Cute buttoned fit over everyday dresses',
        zoomClass: ''
      };
    }
    return {
      src: '/images/models/model-27.jpg',
      badge: selectedSize ? `👶 Worn on ${selectedSize} Baby · Real Fit` : '👶 Worn on Baby · Real Fit',
      caption: '7-month-old sitting baby wearing cardigan · Comfortable fit with room to grow',
      zoomClass: ''
    };
  }

  // 7. Organic Cotton Sleepsuit (Baby - 5) [Sizes: 0-3M, 3-6M]
  if (id === '5') {
    if (photoView === 1 || photoView === 2) {
      return {
        src: '/images/models/model-5-fabric-zoom.jpg',
        badge: '🔍 Cloth Quality Zoom · Organic Cloud Cotton',
        caption: 'Ultra-soft organic combed cotton with nickel-free snaps and itch-free flatlock seams',
        zoomClass: 'zoom-fabric'
      };
    }
    if (selectedSize === '0-3M') {
      return {
        src: '/images/models/model-5-0-3m.jpg',
        badge: '👶 Worn on 0–3 Month Newborn · Real Fit',
        caption: '2-month-old infant in organic cotton sleepsuit with delicate floral sprigs & fold-over cuffs',
        zoomClass: ''
      };
    }
    if (selectedSize === '3-6M') {
      return {
        src: '/images/models/model-5-3-6m.jpg',
        badge: '👶 Worn on 3–6 Month Baby · Real Fit',
        caption: '5-month-old baby wearing organic floral sleepsuit · Roomy toe-box & comfortable night sleep',
        zoomClass: ''
      };
    }
    return {
      src: '/images/models/model-5.jpg',
      badge: selectedSize ? `👶 Worn on ${selectedSize} Baby · Real Fit` : '👶 Worn on Baby · Real Fit',
      caption: 'Soft pure organic cotton sleepsuit with delicate botanical floral sprigs for peaceful sleep',
      zoomClass: ''
    };
  }

  // 7. Organic Cotton Sleepsuit (Baby - 5) [Sizes: 0-3M, 3-6M]
  if (id === '5') {
    if (photoView === 1 || photoView === 2) {
      return {
        src: '/images/models/model-5-fabric-zoom.jpg',
        badge: '🔍 Cloth Quality Zoom · Organic Cloud Cotton',
        caption: 'Ultra-soft organic combed cotton with nickel-free snaps and itch-free flatlock seams',
        zoomClass: 'zoom-fabric'
      };
    }
    if (selectedSize === '0-3M') {
      return {
        src: '/images/models/model-5-0-3m.jpg',
        badge: '👶 Worn on 0–3 Month Newborn · Real Fit',
        caption: '2-month-old infant in organic cotton footed sleepsuit with delicate pink & sage floral sprigs',
        zoomClass: ''
      };
    }
    if (selectedSize === '3-6M') {
      return {
        src: '/images/models/model-5-3-6m.jpg',
        badge: '👶 Worn on 3–6 Month Baby · Real Fit',
        caption: '3-month-old baby resting on waffle blanket in pure organic floral footed sleepsuit with front snaps',
        zoomClass: ''
      };
    }
    return {
      src: '/images/models/model-5.jpg',
      badge: selectedSize ? `👶 Worn on ${selectedSize} Baby · Real Fit` : '👶 Worn on Baby · Real Fit',
      caption: 'Pure organic cotton footed sleepsuit with delicate botanical floral sprigs for peaceful sleep',
      zoomClass: ''
    };
  }

  // 8. Cozy Knit Footed Romper (Baby - 26) [Sizes: 0-3M, 3-6M, 6-9M, 9-12M]
  if (id === '26') {
    if (selectedSize === '0-3M') {
      return {
        src: '/images/models/model-26-0-3m.jpg',
        badge: '👶 Worn on 0–3 Month Newborn · Real Fit',
        caption: '2-month-old newborn lying cozy in cream cable-knit footed romper with wooden buttons',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    if (selectedSize === '3-6M') {
      return {
        src: '/images/models/model-26-3-6m.jpg',
        badge: '👶 Worn on 3–6 Month Baby · Real Fit',
        caption: '4-month-old baby smiling in cream chunky cable-knit romper with front wooden buttons',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    if (selectedSize === '6-9M' || selectedSize === '9-12M') {
      return {
        src: '/images/models/model-26-9-12m.jpg',
        badge: `👶 Worn on ${selectedSize} Baby · Real Fit`,
        caption: 'Baby in cozy warm cream cable-knit footed romper with front wooden buttons',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    return {
      src: '/images/models/model-26.jpg',
      badge: selectedSize ? `👶 Worn on ${selectedSize} Baby · Real Fit` : '👶 Worn on Baby · Real Fit',
      caption: 'Real fit on baby · Ultra-soft warm cream knit footed romper with wooden buttons',
      zoomClass: photoView > 0 ? 'zoom-fabric' : ''
    };
  }

  // 9. Pure Cotton Bodysuits · 3 Pack (Baby - 25) [Sizes: 0-3M, 3-6M]
  if (id === '25') {
    if (selectedSize === '0-3M') {
      return {
        src: '/images/models/model-25-0-3m.jpg',
        badge: '👶 Worn on 0–3 Month Newborn · Real Fit',
        caption: '2-month-old infant wearing pure combed cotton floral bodysuit with envelope neck',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    if (selectedSize === '3-6M') {
      return {
        src: '/images/models/model-25-3-6m.jpg',
        badge: '👶 Worn on 3–6 Month Baby · Real Fit',
        caption: '4-month-old baby smiling on tummy in pure combed cotton floral short-sleeve bodysuit with envelope neckline',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    return {
      src: '/images/models/model-25.jpg',
      badge: selectedSize ? `👶 Worn on ${selectedSize} Baby · Real Fit` : '👶 Worn on Baby · Real Fit',
      caption: 'Real fit on baby · 100% combed cotton short-sleeve bodysuit with expandable envelope neck and floral print',
      zoomClass: photoView > 0 ? 'zoom-fabric' : ''
    };
  }

  // 10. Tiny Toes Ribbed Leggings Set (Baby - 28) [Sizes: 0-3M, 3-6M]
  if (id === '28') {
    if (selectedSize === '0-3M') {
      return {
        src: '/images/models/model-28-0-3m.jpg',
        badge: '👶 Worn on 0–3 Month Newborn · Real Fit',
        caption: '2-month-old infant in dusty rose ribbed knit long-sleeve top and matching ribbed leggings with tie bow',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    if (selectedSize === '3-6M') {
      return {
        src: '/images/models/model-28-3-6m.jpg',
        badge: '👶 Worn on 3–6 Month Baby · Real Fit',
        caption: '4-month-old baby smiling on sheepskin rug in dusty rose ribbed knit top and matching leggings with tie bow',
        zoomClass: photoView > 0 ? 'zoom-fabric' : ''
      };
    }
    return {
      src: '/images/models/model-28.jpg',
      badge: selectedSize ? `👶 Worn on ${selectedSize} Baby · Real Fit` : '👶 Worn on Baby · Real Fit',
      caption: 'Real fit on baby · Stretchy dusty rose ribbed cotton long-sleeve top and matching leggings with tie bow',
      zoomClass: photoView > 0 ? 'zoom-fabric' : ''
    };
  }

  const baseMap = {
    '5': '/images/models/model-5.jpg',
    '13': '/images/models/model-13.jpg',
    '25': '/images/models/model-25.jpg',
    '26': '/images/models/model-26.jpg',
    '27': '/images/models/model-27.jpg',
    '28': '/images/models/model-28.jpg',
    '29': '/images/models/model-29.jpg',
    '30': '/images/models/model-30.jpg',
    '31': '/images/models/model-31.jpg',
    '32': '/images/models/model-32.jpg'
  };

  const baseSrc = baseMap[id] || '/images/models/model-default.jpg';
  const isKid = product.category === 'kids';
  const badgeLabel = isKid ? '🧒 Worn on Toddler' : '👶 Worn on Baby';
  const sizeText = selectedSize ? ` · Size ${selectedSize}` : '';

  return {
    src: baseSrc,
    badge: `${badgeLabel}${sizeText} · Real Fit`,
    caption: `Real fit & comfortable look on child · 100% soft & true to size`,
    zoomClass: photoView > 0 ? 'zoom-fabric' : ''
  };
}

export function Product() {
  const { id } = useParams();
  const go = useNavigate();
  const { state, add, wish, own, update, notify } = useStore();
  const p = products.find(x => x.id === id);

  const [qty, setQty] = useState(1);
  const [size, setSize] = useState('');
  const [tab, setTab] = useState('Product Details');
  const [photo, setPhoto] = useState(0);

  useEffect(() => {
    setQty(1);
    setSize('');
    setPhoto(0);
    if (id) {
      update('recent', (r = []) => [id, ...(Array.isArray(r) ? r : []).filter(x => x !== id)].slice(0, 8));
    }
  }, [id, update]);

  if (!p) {
    return (
      <div className="page empty">
        <h1>Product not found</h1>
        <p>This little favourite was not found.</p>
        <Link to="/shop" className="button">
          Browse all products
        </Link>
      </div>
    );
  }

  const isWishlisted = Boolean(state?.wishlist && state.wishlist.includes(id));
  const isOwned = Boolean(state?.owned && state.owned.includes(id));
  const discountPercent = Math.round((1 - p.price / p.original) * 100);

  const showModelCol = p.category === 'baby' || p.category === 'kids';
  const modelInfo = showModelCol ? getModelInfo(p, size, photo) : null;

  const primaryStageName = p.stages && p.stages.length > 0
    ? stages.find(s => s[0] === p.stages[0])?.[1] || 'Essential'
    : 'All Stages';

  function handleAddToCart() {
    if (p.sizes.length && !size) {
      notify('Please select a size first');
      return false;
    }
    add(p.id, qty, size);
    notify(`Added ${p.name} to cart`);
    return true;
  }

  function handleBuyNow() {
    if (p.sizes.length && !size) {
      notify('Please select a size first');
      return;
    }
    add(p.id, qty, size);
    go('/cart');
  }

  return (
    <div className="page product-detail-page">
      {/* Breadcrumb */}
      <div className="breadcrumb">
        <Link to="/">Home</Link> / <Link to="/shop">Shop</Link> /{' '}
        <Link to={`/${p.category}`}>{categories.find(c => c[0] === p.category)?.[1] || p.category}</Link> /{' '}
        <span>{p.name}</span>
      </div>

      {/* Main Product Showcase: 3-column layout for baby/kids clothing; clean 2-column layout for all other categories */}
      <div className={`product-detail-layout ${showModelCol ? 'has-model-col' : 'standard-layout'}`}>
        {/* COLUMN 1: Product View on Left Side + Additional Sample Views Below */}
        <div className="product-media-column product-flatlay-col">
          <div className="media-col-header">
            <span className="media-col-tag">PRODUCT VIEW</span>
          </div>

          <div className={`detail-main-photo photo-view-${photo}`}>
            <Photo imageKey={p.imageKey} alt={p.name} />
            {discountPercent > 0 && <span className="detail-discount-badge">{discountPercent}% OFF</span>}
          </div>

          {/* Sample Thumbnails for Additional Views */}
          <div className="detail-sample-section">
            <span className="sample-section-label">Additional Sample Views:</span>
            <div className="detail-thumbnails" aria-label="Product sample views">
              <button
                type="button"
                className={`thumb-btn ${photo === 0 ? 'active' : ''}`}
                onClick={() => setPhoto(0)}
                aria-label="Full front view"
              >
                <div className="thumb-crop-wrap crop-full">
                  <Photo imageKey={p.imageKey} alt={`${p.name} full view`} />
                </div>
                <span className="thumb-label">Main View</span>
              </button>

              <button
                type="button"
                className={`thumb-btn ${photo === 1 ? 'active' : ''}`}
                onClick={() => setPhoto(1)}
                aria-label="Fabric or quality zoom view"
              >
                <div className="thumb-crop-wrap crop-fabric">
                  <Photo imageKey={p.imageKey} alt={`${p.name} detail sample 1`} />
                </div>
                <span className="thumb-label">{showModelCol ? 'Fabric Zoom' : 'Close-up'}</span>
              </button>

              <button
                type="button"
                className={`thumb-btn ${photo === 2 ? 'active' : ''}`}
                onClick={() => setPhoto(2)}
                aria-label="Stitch or craft detail view"
              >
                <div className="thumb-crop-wrap crop-detail">
                  <Photo imageKey={p.imageKey} alt={`${p.name} detail sample 2`} />
                </div>
                <span className="thumb-label">{showModelCol ? 'Stitch Detail' : 'Detail'}</span>
              </button>
            </div>
          </div>
          <p className="detail-photo-caption">
            {photo === 1 
              ? (showModelCol ? '🔍 Showing close-up cloth quality & weave' : '🔍 Showing close-up material quality & fine craft') 
              : photo === 2 
              ? (showModelCol ? '🔍 Showing delicate stitch craft & button finish' : '🔍 Showing detailed finish & safety-tested build') 
              : (showModelCol ? 'Click Fabric Zoom or Stitch Detail to zoom in on cloth quality & baby fit' : 'Click thumbnails above to inspect close-up product views')}
          </p>
        </div>

        {/* COLUMN 2: Baby / Toddler Wearing The Outfit (ONLY for Baby Dresses & Kids Wear) */}
        {showModelCol && modelInfo && (
          <div className="product-media-column product-model-col">
            <div className="media-col-header">
              <span className="media-col-tag highlight">{modelInfo.badge}</span>
            </div>

            <div className={`detail-model-photo ${modelInfo.zoomClass}`}>
              <img
                src={modelInfo.src}
                alt={`${modelInfo.badge} - ${p.name}`}
                className="model-img"
              />
              <span className="model-fit-badge">
                <Sparkles size={13} /> {size ? `${size} Fit` : (photo > 0 ? 'Cloth Quality Zoom' : 'Real Fit')}
              </span>
            </div>
            <p className="model-photo-caption">
              {modelInfo.caption}
            </p>
          </div>
        )}

        {/* COLUMN 3 (or Column 2 in standard layout): Product Info, Price, Size Selection, Purchase Actions */}
        <div className="product-info-column">
          <div className="detail-brand-row">
            <span className="detail-brand-badge">{p.brand}</span>
            <span className="detail-reusable-tag">{p.reusable ? 'Reusable favourite' : 'Everyday consumable'}</span>
          </div>

          <h1 className="detail-product-title">{p.name}</h1>

          {/* Rating & Reviews */}
          <div className="detail-rating-row">
            <span className="rating-pill">
              <Star size={14} fill="#f59e0b" color="#f59e0b" />
              <strong>{p.rating}</strong>
            </span>
            <span className="reviews-count">{p.reviews} verified parent ratings</span>
          </div>

          {/* Price Block */}
          <div className="detail-pricing-box">
            <div className="price-line">
              <span className="detail-current-price">{money(p.price)}</span>
              {p.original && <del className="detail-original-price">{money(p.original)}</del>}
              {discountPercent > 0 && <span className="detail-save-badge">Save {discountPercent}%</span>}
            </div>
            <span className="tax-inclusive">Inclusive of all demo taxes</span>
          </div>

          {/* KuttyKoodu Specific: Stage Suitability / Best For */}
          <div className="detail-best-for-card">
            <strong>Best for:</strong> {p.stages.map(s => stages.find(x => x[0] === s)?.[1]).join(' · ')}
          </div>

          {/* Short Description */}
          <p className="detail-short-desc">{p.description}</p>

          {/* Size Selection (if applicable) */}
          {p.sizes.length > 0 && (
            <div className="detail-size-section">
              <div className="size-label-row">
                <span className="size-title">Select Size:</span>
                <Link to="/help/size-guide" className="size-guide-link">
                  Size Guide
                </Link>
              </div>
              <div className="size-chips-row">
                {p.sizes.map(s => (
                  <button
                    key={s}
                    type="button"
                    className={`size-chip-btn ${size === s ? 'active' : ''}`}
                    onClick={() => {
                      setSize(s);
                      setPhoto(0);
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
              {size && showModelCol && (
                <div className="age-live-chip">
                  <Sparkles size={13} />
                  <span>Showing <strong>{size}</strong> child model wearing this outfit</span>
                </div>
              )}
              {size && !showModelCol && (
                <div className="age-live-chip">
                  <Sparkles size={13} />
                  <span>Selected size: <strong>{size}</strong></span>
                </div>
              )}
            </div>
          )}

          {/* Quantity Selector */}
          <div className="detail-qty-row">
            <span className="qty-title">Quantity:</span>
            <div className="qty-stepper">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={qty <= 1}
                onClick={() => setQty(q => Math.max(1, q - 1))}
              >
                <Minus size={14} />
              </button>
              <span className="qty-val">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={qty >= 99}
                onClick={() => setQty(q => q + 1)}
              >
                <Plus size={14} />
              </button>
            </div>
          </div>

          {/* Add to Cart & Buy Now Action Buttons */}
          <div className="detail-actions-row">
            <button
              type="button"
              className="button add-cart-btn"
              disabled={!p.available}
              onClick={handleAddToCart}
            >
              <ShoppingBag size={17} />
              {p.available ? 'Add to Cart' : 'Out of Stock'}
            </button>

            <button
              type="button"
              className="button secondary buy-now-btn"
              disabled={!p.available}
              onClick={handleBuyNow}
            >
              Buy Now
            </button>

            <button
              type="button"
              className={`wishlist-toggle-btn ${isWishlisted ? 'active' : ''}`}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              onClick={() => wish(id)}
            >
              <Heart size={20} fill={isWishlisted ? 'currentColor' : 'none'} />
            </button>
          </div>

          {/* Secondary Helpers */}
          <div className="detail-helpers-row">
            <button
              type="button"
              className="helper-link-btn"
              onClick={() => own(id)}
            >
              <Check size={15} />
              {isOwned ? '✓ Already Have · Undo' : 'I Already Have This'}
            </button>

            <button
              type="button"
              className="helper-link-btn"
              onClick={() => {
                update('registry', r => ({
                  ...r,
                  items: r.items.some(x => x.id === id)
                    ? r.items
                    : [...r.items, { id, status: 'Needed' }]
                }));
                notify('Added to your baby registry');
              }}
            >
              <Sparkles size={15} /> Add to Baby Registry
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Tabs Section */}
      <div className="detail-tabs-section">
        <div className="tabs-bar" role="tablist">
          {[
            'Product Details',
            'Material',
            'Care Instructions',
            'Age Suitability',
            'Delivery & Returns',
            'Reviews'
          ].map(t => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              className={`tab-btn ${tab === t ? 'active' : ''}`}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="tab-pane-content" role="tabpanel">
          {tab === 'Product Details' && (
            <ul className="details-checklist">
              {p.details.map(t => (
                <li key={t}>{t}</li>
              ))}
              <li>
                {p.reusable
                  ? 'Reusable essential — mark as owned to keep track.'
                  : 'Daily consumable — easily reorder as needed.'}
              </li>
            </ul>
          )}

          {tab === 'Material' && <p>{p.material || '100% gentle organic combed cotton'}</p>}

          {tab === 'Care Instructions' && (
            <p>{p.care || 'Machine wash warm with mild baby-safe detergent. Tumble dry low.'}</p>
          )}

          {tab === 'Age Suitability' && (
            <p>
              Specially selected for {p.stages.map(s => stages.find(x => x[0] === s)?.[1]).join(', ')}.
              Designed to ensure ergonomic comfort and soft fit during this stage of growth.
            </p>
          )}

          {tab === 'Delivery & Returns' && (
            <p>
              Free delivery on orders over ₹999 across India. Delivered carefully in eco-friendly protective packaging. Hassle-free 7-day returns on unworn items.
            </p>
          )}

          {tab === 'Reviews' && (
            <div className="reviews-tab-box">
              <div className="review-stat">
                <Star size={18} fill="#f59e0b" color="#f59e0b" />
                <strong>{p.rating} out of 5</strong>
                <span>Based on {p.reviews} verified parent purchases</span>
              </div>
              <blockquote className="review-quote">
                “Incredibly soft and thoughtfully crafted. Made daily parenting routines so much calmer.”
                <footer>— Priya S., Mother of 4-month-old</footer>
              </blockquote>
            </div>
          )}
        </div>
      </div>

      {/* Why It Fits This Stage */}
      <section className="stage-fit-card">
        <h3>Why It Fits This Stage</h3>
        <p>
          Selected for {p.stages.includes(currentStage(state)) ? stageLabel(currentStage(state)) : p.stages.map(stageLabel).join(', ')}. {p.description}{' '}
          {p.reusable
            ? 'Keep it in your Already Have list as your child progresses.'
            : 'An everyday essential that can be reordered at any milestone.'}
        </p>
      </section>

      {/* Complete the Need Recommendations */}
      <section className="section related-section">
        <SectionTitle title="Complete the Need" />
        <ProductGrid products={completeNeed(p, state?.owned || []).slice(0, 4)} />
      </section>

      {/* Mobile Sticky Purchase Bar */}
      <div className="mobile-sticky-purchase-bar">
        <div className="mobile-bar-price">
          <strong>{money(p.price)}</strong>
          {discountPercent > 0 && <small>{discountPercent}% off</small>}
        </div>
        <div className="mobile-bar-buttons">
          <button
            type="button"
            className="button add-cart-btn"
            disabled={!p.available}
            onClick={handleAddToCart}
          >
            Add to Cart
          </button>
          <button
            type="button"
            className="button secondary buy-now-btn"
            disabled={!p.available}
            onClick={handleBuyNow}
          >
            Buy Now
          </button>
        </div>
      </div>

      {/* Recently Viewed */}
      {state?.recent && state.recent.length > 1 && (
        <section className="section recently-viewed-section">
          <SectionTitle title="Recently Viewed" />
          <ProductGrid
            products={(state.recent || [])
              .filter(x => x !== id)
              .slice(0, 4)
              .map(x => products.find(prod => prod.id === x))
              .filter(Boolean)}
          />
        </section>
      )}
    </div>
  );
}

export function Box() {
  const { id } = useParams();
  const { requestAdd } = useStore();
  const [removed, setRemoved] = useState([]);

  useEffect(() => setRemoved([]), [id]);

  const b = bundles[+id];
  if (!b) {
    return (
      <div className="page empty">
        <h1>Box not found</h1>
        <Link to="/shop?bundles=1" className="button">
          View all stage boxes
        </Link>
      </div>
    );
  }

  const list = b[3].map(itemId => products.find(p => p.id === itemId)).filter(Boolean);
  const selected = list.filter(p => !removed.includes(p.id));

  return (
    <div className="page box-detail-page">
      <div className="breadcrumb">
        <Link to="/">Home</Link> / <Link to="/shop">Shop</Link> / <span>{b[0]}</span>
      </div>

      <div className="page-heading-compact">
        <p className="eyebrow">{stageLabel(bundleStages[+id])}</p>
        <h1>{b[0]}</h1>
        <p>{b[1]} Keep only what you need, customized for your family.</p>
      </div>

      <ProductGrid products={list} />

      <div className="panel box-summary-card">
        <h2>Customize This Box</h2>
        {list.map(p => (
          <label className="checkbox-row" key={p.id}>
            <input
              type="checkbox"
              checked={!removed.includes(p.id)}
              onChange={() =>
                setRemoved(r =>
                  r.includes(p.id) ? r.filter(x => x !== p.id) : [...r, p.id]
                )
              }
            />
            <span>{p.name}</span> — <strong>{money(p.price)}</strong>
          </label>
        ))}

        <div className="box-total-row">
          <span>{selected.length} items included</span>
          <strong>Total: {money(selected.reduce((s, p) => s + p.price, 0))}</strong>
        </div>

        <button
          className="button"
          disabled={!selected.length}
          onClick={() => requestAdd(selected.map(p => p.id), true)}
        >
          Add Box to Cart
        </button>
      </div>
    </div>
  );
}
