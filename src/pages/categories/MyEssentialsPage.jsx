import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ShoppingBag, Sparkles, Layers, ListChecks } from 'lucide-react';
import { useStore } from '../../store';
import { products, stages, money } from '../../data/products';
import { currentStage, journeyLists, stageChecklist, checklistGroup } from '../../data/journey';
import { SectionTitle } from '../../components/Products';

export function MyEssentialsPage() {
  const { state, own, requestAdd } = useStore();
  const [params, setParams] = useSearchParams();

  const stage = stages.some(s => s[0] === params.get('stage'))
    ? params.get('stage')
    : currentStage(state) || 'newborn';

  const tab = params.get('list') === 'travel' ? 'Travel Essentials' : stageChecklist[stage];
  const ids = journeyLists[tab] || [];
  const list = ids.map(id => products.find(p => p.id === id)).filter(Boolean);
  const ownedList = state?.owned || [];
  const done = list.filter(p => ownedList.includes(p.id)).length;
  const missing = list.filter(p => !ownedList.includes(p.id));

  return (
    <div className="page my-essentials-page">
      {/* Breadcrumb */}
      <div className="breadcrumb">
        <Link to="/">Home</Link> / <span>My Essentials</span>
      </div>

      {/* Hero Category Card */}
      <div className="category-hero-card">
        <div className="category-hero-info">
          <p className="eyebrow category-hero-eyebrow">
            <ListChecks size={14} className="icon-pulse" /> ONE LITTLE LIST. MORE PEACE OF MIND.
          </p>
          <h1 className="category-hero-title">My Essentials</h1>
          <p className="category-hero-desc">
            Keep what you already have and shop only what’s missing. Complete checklists tailored for pregnancy, hospital bags, newborn care, and travel outings.
          </p>
          <div className="category-quick-tags">
            <span className="category-tag-pill"><CheckCircle2 size={13} /> Stage-based checklists</span>
            <span className="category-tag-pill"><Layers size={13} /> Avoid duplicate buying</span>
            <span className="category-tag-pill"><ShoppingBag size={13} /> 1-Click bulk order</span>
          </div>
        </div>
      </div>

      {/* Essentials Layout */}
      <div className="essentials-layout">
        <aside className="checklist-nav" aria-label="Essentials by stage">
          {stages.map(([id, label]) => (
            <button
              key={id}
              className={tab === stageChecklist[id] ? 'active' : ''}
              onClick={() => setParams({ stage: id })}
            >
              {label}
            </button>
          ))}
          <button
            className={tab === 'Travel Essentials' ? 'active' : ''}
            onClick={() => setParams({ list: 'travel' })}
          >
            Travel Essentials
          </button>
        </aside>

        <div className="panel">
          <SectionTitle title={tab} />
          <p>
            <strong>{done} of {list.length} Ready</strong>
          </p>

          <div
            className="progress"
            role="progressbar"
            aria-label="Essentials ready"
            aria-valuemin={0}
            aria-valuemax={list.length}
            aria-valuenow={done}
          >
            <span style={{ width: (list.length ? (done / list.length) * 100 : 0) + '%' }} />
          </div>

          {[...new Set(list.map(checklistGroup))].map(group => (
            <section key={group} className="essentials-group">
              <h3>{group}</h3>
              {list
                .filter(p => checklistGroup(p) === group)
                .map(p => (
                  <div className="essential-row" key={p.id}>
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={state.owned.includes(p.id)}
                        onChange={() => own(p.id)}
                      />
                      <span>
                        {p.name}
                        <small>{state.owned.includes(p.id) ? '✓ I Have This' : money(p.price)}</small>
                      </span>
                    </label>
                    <div className="button-row">
                      <Link className="text-link" to={'/product/' + p.id}>
                        View Product
                      </Link>
                      <button
                        className="button secondary"
                        disabled={!p.available}
                        onClick={() => requestAdd(p.id)}
                      >
                        {state.owned.includes(p.id) && !p.reusable ? 'Repurchase' : 'Add to Cart'}
                      </button>
                    </div>
                  </div>
                ))}
            </section>
          ))}

          <div style={{ marginTop: '24px' }}>
            <button
              className="button"
              disabled={!missing.length}
              onClick={() => requestAdd(missing.map(p => p.id), true)}
            >
              {missing.length ? `Add ${missing.length} Missing Essentials to Cart` : 'All Essentials Ready!'}
            </button>
          </div>
          <p className="muted" style={{ marginTop: '12px' }}>
            Review the items and choose clothing sizes before confirming. Consumables can be repurchased individually.
          </p>
        </div>
      </div>
    </div>
  );
}

// Alias export for backward compatibility
export { MyEssentialsPage as Essentials };

