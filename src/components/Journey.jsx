import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { stages, products, ageText } from '../data/products';
import { currentStage, nextStage, stageLabel, essentialIds, missingProducts, needGroups } from '../data/journey';
import { useStore } from '../store';
import { ProductGrid, SectionTitle } from './Products';

export function JourneyTimeline({ stage }) {
  return <nav className="journey-timeline" aria-label="Your journey timeline">{stages.map(([id,label]) => <Link key={id} to={'/stage/'+id} className={id===stage?'active':''} aria-current={id===stage?'step':undefined}><span>{label}</span>{id===stage && <small>You Are Here</small>}</Link>)}</nav>;
}

export function JourneySections({ timeline = false }) {
  const { state } = useStore();
  const [group,setGroup] = useState('Essentials');
  const stage = currentStage(state);
  if (!stage) return <section className="journey-intro panel"><p className="eyebrow">YOUR STAGE. YOUR LITTLE LIST.</p><h2>A little less guessing. A little more ready.</h2><p>Choose a stage above to discover what you need now. Save a profile to keep your journey growing with you.</p><Link className="button" to="/baby-profile">Create My Journey</Link></section>;
  const next = nextStage(stage), ids = essentialIds(stage), ready = ids.filter(id => state.owned.includes(id));
  const picks = missingProducts(stage,state.owned);
  const relevant = group === 'Essentials' ? picks.filter(p=>ids.includes(p.id)) : picks.filter(p=>needGroups[group].includes(p.category));
  const upcoming = next ? missingProducts(next,state.owned).sort((a,b) => Number(essentialIds(next).includes(b.id))-Number(essentialIds(next).includes(a.id)) || Number(a.stages.includes(stage))-Number(b.stages.includes(stage))).slice(0,4) : [];
  return <div className="journey-sections">
    <section className="journey-intro panel"><div><p className="eyebrow">MY STAGE → NEED NOW → ALREADY HAVE → NEED NEXT</p><h2>{state.profile ? 'Hi, '+state.profile.name+' 👋' : 'Your '+stageLabel(stage)+' journey'}</h2><p>{state.profile ? ageText(state.profile) : 'A thoughtful starting point for the moment you’re in.'}</p><strong>Current Stage · {stageLabel(stage)}</strong></div><Link className="button secondary" to="/baby-profile">{state.profile?'Edit My Journey':'Create My Journey'}</Link></section>
    {timeline && <JourneyTimeline stage={stage}/>}
    <section className="journey-block" id="need-now"><SectionTitle tag={state.profile ? 'FOR '+state.profile.name.toUpperCase()+' · '+stageLabel(stage).toUpperCase() : stageLabel(stage).toUpperCase()} title="What You Need Now" to={'/stage/'+stage} label="Shop My Stage"/><div className="chips" aria-label="Recommendation categories">{Object.keys(needGroups).map(name=><button key={name} aria-pressed={group===name} className={group===name?'active':''} onClick={()=>setGroup(name)}>{name}</button>)}</div>{relevant.length ? <ProductGrid products={relevant.slice(0,4)}/> : <div className="empty">{group==='Essentials'?'Your reusable essentials are ready. Keep consumables handy as you need them.':'No missing items in this group for your stage. Explore another group.'}</div>}</section>
    <section className="journey-block owned-panel"><SectionTitle tag="MAKE ROOM FOR WHAT MATTERS" title="What You Already Have" to={'/essentials?stage='+stage} label="My Essentials"/><p>{ready.length} of {ids.length} essentials ready · {stageLabel(stage)}</p><div className="progress" role="progressbar" aria-label="Essentials ready" aria-valuemin={0} aria-valuemax={ids.length} aria-valuenow={ready.length}><span style={{width:(ids.length?ready.length/ids.length*100:0)+'%'}}/></div><p>Mark “I Have This” on any product. We’ll leave owned reusable items out of your missing essentials; consumables stay available to reorder.</p>{state.owned.length ? <div className="owned-list">{products.filter(p=>state.owned.includes(p.id)).slice(0,6).map(p=><Link key={p.id} to={'/product/'+p.id}>✓ {p.name}</Link>)}</div> : <p className="muted">Your list is ready to begin. Add what you already have, including items bought elsewhere.</p>}</section>
    <section className="journey-block"><SectionTitle tag={next?stageLabel(next).toUpperCase():'EVERY LITTLE STEP COUNTS'} title="Coming Up Next" to={next?'/stage/'+next:undefined} label="See Next Stage"/><p>{next?'A little preparation for the next little step.':'You’re at the final stage of our journey, through age five. Explore play, learning and clothing for this chapter.'}</p>{next?<ProductGrid products={upcoming} stage={next}/>:<Link className="button secondary" to="/stage/3-5-years">Explore 3–5 Years</Link>}</section>
  </div>;
}
