import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useStore } from '../store';
import { products, stages, localDate, money } from '../data/products';
import { currentStage, journeyLists, stageChecklist, checklistGroup } from '../data/journey';
import { JourneySections } from '../components/Journey';
import { ProductGrid, SectionTitle } from '../components/Products';

export function BabyProfile() {
  const { state, update } = useStore();
  const p = state.profile;
  const [type,setType] = useState(p?.type || 'baby');
  const [saved,setSaved] = useState(false);
  function save(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    update('profile',{type,name:f.get('name').trim(),date:f.get('date'),gender:f.get('gender') || ''});
    setSaved(true);
  }
  return <div className="page"><div className="page-heading"><p className="eyebrow">FROM BUMP TO LITTLE STEPS</p><h1>My Journey</h1><p>Your stage, what’s ready, and the next little step.</p></div>
    <div className="panel journey-form"><h2>{p?'Your family’s details':'Create My Journey'}</h2><div className="tabs"><button className={type==='mother'?'active':''} onClick={()=>{setType('mother');setSaved(false);}}>Expecting a baby</button><button className={type==='baby'?'active':''} onClick={()=>{setType('baby');setSaved(false);}}>Baby is here</button></div>
      <form className="form" key={type+(p?'saved':'new')} onSubmit={save}><label>{type==='mother'?'Mother’s name':'Baby’s name'}<input required name="name" maxLength={60} pattern=".*\S.*" defaultValue={p?.type===type?p.name:''}/></label><label>{type==='mother'?'Expected Delivery Date':'Date of Birth'}<input required name="date" type="date" defaultValue={p?.type===type?p.date:''} max={type==='baby'?localDate():undefined}/></label>{type==='baby'&&<label>Gender (optional)<select name="gender" defaultValue={p?.gender||''}><option value="">Prefer not to say</option><option>Girl</option><option>Boy</option><option>Other</option></select></label>}<div className="button-row"><button className="button">Save My Journey</button>{p&&<button type="button" className="text-link" onClick={()=>{update('profile',null);setSaved(false);}}>Clear profile</button>}</div>{saved&&<p role="status">Your journey is saved.</p>}<small>Saved in this browser. You can update or clear your profile anytime.</small></form>
    </div>
    {currentStage(state) && <JourneySections timeline/>}
    {state.owned.length>0 && <section className="journey-block"><SectionTitle title="Your Owned Products"/><p>Everything you’ve marked as ready, across your journey. Use Undo to remove an item.</p><ProductGrid products={products.filter(p=>state.owned.includes(p.id))}/></section>}
    <section className="journey-block"><SectionTitle title="Wishlist" to="/wishlist" label="View Wishlist"/>{state.wishlist.length?<ProductGrid products={products.filter(p=>state.wishlist.includes(p.id)).slice(0,4)}/>:<p>Save a favourite with the heart on any product.</p>}</section>
    <section className="journey-block"><SectionTitle title="Recently Viewed"/>{state.recent.length?<ProductGrid products={state.recent.map(id=>products.find(p=>p.id===id)).filter(Boolean).slice(0,4)}/>:<Link className="text-link" to="/shop">Explore products for your journey</Link>}</section>
  </div>;
}

export function Essentials() {
  const { state, own, requestAdd } = useStore();
  const [params,setParams] = useSearchParams();
  const stage = stages.some(s=>s[0]===params.get('stage')) ? params.get('stage') : currentStage(state) || 'newborn';
  const tab = params.get('list')==='travel' ? 'Travel Essentials' : stageChecklist[stage];
  const ids = journeyLists[tab];
  const list = ids.map(id=>products.find(p=>p.id===id)).filter(Boolean);
  const done = list.filter(p=>state.owned.includes(p.id)).length;
  const missing = list.filter(p=>!state.owned.includes(p.id));
  return <div className="page"><div className="page-heading"><p className="eyebrow">ONE LITTLE LIST. MORE PEACE OF MIND.</p><h1>My Essentials</h1><p>Keep what you have. Shop only what’s missing.</p></div><div className="essentials-layout"><aside className="checklist-nav" aria-label="Essentials by stage">{stages.map(([id,label])=><button key={id} className={tab===stageChecklist[id]?'active':''} onClick={()=>setParams({stage:id})}>{label}</button>)}<button className={tab==='Travel Essentials'?'active':''} onClick={()=>setParams({list:'travel'})}>Travel Essentials</button></aside>
    <div className="panel"><SectionTitle title={tab}/><p><strong>{done} of {list.length} Ready</strong></p><div className="progress" role="progressbar" aria-label="Essentials ready" aria-valuemin={0} aria-valuemax={list.length} aria-valuenow={done}><span style={{width:done/list.length*100+'%'}}/></div>
    {[...new Set(list.map(checklistGroup))].map(group=><section key={group} className="essentials-group"><h3>{group}</h3>{list.filter(p=>checklistGroup(p)===group).map(p=><div className="essential-row" key={p.id}><label className="checkbox-row"><input type="checkbox" checked={state.owned.includes(p.id)} onChange={()=>own(p.id)}/><span>{p.name}<small>{state.owned.includes(p.id)?'I Have This':money(p.price)}</small></span></label><div className="button-row"><Link className="text-link" to={'/product/'+p.id}>View Product</Link><button className="button secondary" disabled={!p.available} onClick={()=>requestAdd(p.id)}>{state.owned.includes(p.id)&&!p.reusable?'Repurchase':'Add to Cart'}</button></div></div>)}</section>)}
    <button className="button" disabled={!missing.length} onClick={()=>requestAdd(missing.map(p=>p.id),true)}>{missing.length?'Add Missing Essentials to Cart':'All Essentials Ready'}</button><p className="muted">Review the items and choose clothing sizes before confirming. Consumables can be repurchased individually.</p></div></div></div>;
}
