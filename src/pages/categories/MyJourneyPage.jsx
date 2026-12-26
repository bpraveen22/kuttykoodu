
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Compass, CheckCircle2, Calendar, Sparkles, User, Baby as BabyIcon } from 'lucide-react';
import { useStore } from '../../store';
import { products, localDate } from '../../data/products';
import { currentStage } from '../../data/journey';
import { JourneySections } from '../../components/Journey';
import { ProductGrid, SectionTitle } from '../../components/Products';

export function MyJourneyPage() {
  const { state, update } = useStore();
  const p = state.profile;
  const [type, setType] = useState(p?.type || 'baby');
  const [saved, setSaved] = useState(false);

  function save(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    update('profile', {
      type,
      name: f.get('name').trim(),
      date: f.get('date'),
      gender: f.get('gender') || ''
    });
    setSaved(true);
  }

  const activeStage = currentStage(state);
  const ownedItems = products.filter(prod => (state?.owned || []).includes(prod.id));
  const wishlistItems = products.filter(prod => (state?.wishlist || []).includes(prod.id));
  const recentItems = (state?.recent || []).map(id => products.find(prod => prod.id === id)).filter(Boolean);

  return (
    <div className="page my-journey-page">
      {/* Breadcrumb */}
      <div className="breadcrumb">
        <Link to="/">Home</Link> / <span>My Journey</span>
      </div>

      {/* Hero Category Card */}
      <div className="category-hero-card">
        <div className="category-hero-info">
          <p className="eyebrow category-hero-eyebrow">
            <Compass size={14} className="icon-pulse" /> FROM BUMP TO LITTLE STEPS
          </p>
          <h1 className="category-hero-title">My Journey</h1>
          <p className="category-hero-desc">
            Personalize your stage to get thoughtful, medically-guided recommendations, track checklist essentials, and celebrate every precious milestone.
          </p>
          <div className="category-quick-tags">
            <span className="category-tag-pill"><Sparkles size={13} /> Stage-based curation</span>
            <span className="category-tag-pill"><Heart size={13} /> Personalised essentials</span>
            <span className="category-tag-pill"><CheckCircle2 size={13} /> Milestone readiness</span>
          </div>
        </div>
      </div>

      {/* Profile Form Card */}
      <div className="panel journey-form">
        <h2>{p ? 'Your family’s details' : 'Set Up Your Journey'}</h2>
        <div className="tabs">
          <button
            className={type === 'mother' ? 'active' : ''}
            onClick={() => { setType('mother'); setSaved(false); }}
          >
            Expecting a baby (Bump)
          </button>
          <button
            className={type === 'baby' ? 'active' : ''}
            onClick={() => { setType('baby'); setSaved(false); }}
          >
            Baby is here (Little Steps)
          </button>
        </div>

        <form className="form" key={type + (p ? 'saved' : 'new')} onSubmit={save}>
          <label>
            {type === 'mother' ? 'Mother’s name' : 'Baby’s name'}
            <input
              required
              name="name"
              maxLength={60}
              placeholder={type === 'mother' ? 'e.g. Priya' : 'e.g. Aarav'}
              defaultValue={p?.type === type ? p.name : ''}
            />
          </label>
          <label>
            {type === 'mother' ? 'Expected Delivery Due Date (EDD)' : 'Date of Birth (DOB)'}
            <input
              required
              name="date"
              type="date"
              defaultValue={p?.type === type ? p.date : ''}
              max={type === 'baby' ? localDate() : undefined}
            />
          </label>

          {type === 'baby' && (
            <label>
              Gender (optional)
              <select name="gender" defaultValue={p?.gender || ''}>
                <option value="">Prefer not to say</option>
                <option value="Girl">Girl</option>
                <option value="Boy">Boy</option>
                <option value="Other">Other</option>
              </select>
            </label>
          )}

          <div className="button-row">
            <button className="button" type="submit">Save My Journey</button>
            {p && (
              <button
                type="button"
                className="text-link"
                onClick={() => { update('profile', null); setSaved(false); }}
              >
                Clear profile
              </button>
            )}
          </div>
          {saved && <p role="status" style={{ color: 'var(--deep-pink)', fontWeight: 600 }}>Your journey details have been updated!</p>}
          <small>Stored securely in your browser so you can update or clear your timeline anytime.</small>
        </form>
      </div>

      {/* Stage Timeline */}
      {activeStage && <JourneySections timeline />}

      {/* Owned Items */}
      {ownedItems.length > 0 && (
        <section className="journey-block">
          <SectionTitle title="Your Ready & Owned Essentials" />
          <p>Everything you’ve marked as ready for your stage. Tap to review anytime.</p>
          <ProductGrid products={ownedItems} />
        </section>
      )}

      {/* Wishlist */}
      <section className="journey-block">
        <SectionTitle title="Saved Favourites (Wishlist)" to="/wishlist" label="View Wishlist" />
        {wishlistItems.length ? (
          <ProductGrid products={wishlistItems.slice(0, 4)} />
        ) : (
          <p className="muted">Save items with the little heart icon to easily find them later.</p>
        )}
      </section>

      {/* Recently Viewed */}
      <section className="journey-block">
        <SectionTitle title="Recently Viewed Essentials" />
        {recentItems.length ? (
          <ProductGrid products={recentItems.slice(0, 4)} />
        ) : (
          <Link className="text-link" to="/shop">
            Browse our full shop for your journey
          </Link>
        )}
      </section>
    </div>
  );
}

// Alias export for backward compatibility
export { MyJourneyPage as BabyProfile };

