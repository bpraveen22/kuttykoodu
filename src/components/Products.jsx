import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Star, Plus } from 'lucide-react';
import { useStore } from '../store';
import { money, stages } from '../data/products';
import { currentStage } from '../data/journey';

export function Photo({ imageKey, alt, ...props }) {
  const isUrl = imageKey && (imageKey.startsWith('http://') || imageKey.startsWith('https://') || imageKey.startsWith('/'));
  const src = isUrl ? imageKey : `/images/${imageKey}.jpg`;

  return (
    <img
      src={src}
      alt={alt || 'Product image'}
      loading="lazy"
      decoding="async"
      onError={(e) => {
        if (!e.currentTarget.src.endsWith('/images/image-unavailable.svg')) {
          e.currentTarget.src = '/images/image-unavailable.svg';
        }
      }}
      {...props}
    />
  );
}

export function ProductCard({ product: p, stageHint }) {
  const { state, wish, requestAdd } = useStore();
  if (!p) return null;

  const discount = (p.original && p.price && p.original > p.price)
    ? Math.round((1 - p.price / p.original) * 100)
    : 0;

  const isWishlisted = Boolean(state?.wishlist && Array.isArray(state.wishlist) && state.wishlist.includes(p.id));
  const stageName = (p.stages && p.stages.length > 0)
    ? stages.find(s => s[0] === (p.stages.includes(stageHint) ? stageHint : p.stages.includes(currentStage(state)) ? currentStage(state) : p.stages[0]))?.[1] || 'Essential'
    : 'Essential';

  return (
    <article className="product-card">
      <div className="product-photo">
        <Link to={'/product/' + p.id} className="photo-link">
          <Photo imageKey={p.imageKey} alt={p.name} />
        </Link>
        {discount > 0 && <span className="badge">{discount}% off</span>}
        <button
          className={'heart ' + (isWishlisted ? 'selected' : '')}
          aria-label={(isWishlisted ? 'Remove ' : 'Save ') + p.name}
          onClick={() => wish(p.id)}
        >
          <Heart size={17} fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="product-card-body">
        <div className="product-meta-row">
          <span className="product-stage-pill">{stageName}</span>
          <span className="product-star-rating">
            <Star size={11} fill="#f59e0b" color="#f59e0b" /> {p.rating || 4.8}
          </span>
        </div>

        <Link className="product-title" to={'/product/' + p.id} title={p.name}>
          {p.name}
        </Link>

        <div className="price-row">
          <div className="prices-group">
            <strong>{money(p.price || 0)}</strong>
            {p.original ? <del>{money(p.original)}</del> : null}
          </div>
          <button
            disabled={!p.available}
            className="add-small-btn"
            aria-label={'Add ' + p.name + ' to cart'}
            onClick={() => requestAdd(p.id)}
          >
            <Plus size={14} /> Add
          </button>
        </div>

        {!p.available && <small className="out-of-stock-note">Currently unavailable</small>}
      </div>
    </article>
  );
}

export function ProductGrid({ products, stage }) {
  if (!products || !Array.isArray(products) || products.length === 0) {
    return <div className="empty">No products match yet. Try another stage or clear your filters.</div>;
  }

  return (
    <div className="product-grid">
      {products.filter(Boolean).map(p => (
        <ProductCard key={p.id} product={p} stageHint={stage} />
      ))}
    </div>
  );
}

export function SectionTitle({ tag, title, to, label = 'View all' }) {
  return (
    <div className="section-title">
      <div>
        {tag && <p className="eyebrow">{tag}</p>}
        <h2>{title}</h2>
      </div>
      {to && (
        <Link className="text-link" to={to}>
          {label}
        </Link>
      )}
    </div>
  );
}
