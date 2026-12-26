import { products, stages, categories, checklists, getStage } from './products.js';

export const stageChecklist = Object.fromEntries(stages.map(([id], i) => [id, [
  'Pregnancy Essentials', 'Hospital Bag', 'Newborn Essentials', '0–3 Month Essentials',
  '3–6 Month Essentials', 'Weaning Essentials', '1–2 Year Essentials', '2–3 Year Essentials', '3–5 Year Essentials'
][i]]));
export const journeyLists = { ...checklists,
  '1–2 Year Essentials': ['13','8','39','40','17'],
  '2–3 Year Essentials': ['29','23','48','39','17'],
  '3–5 Year Essentials': ['30','32','8','23','48']
};
export const bundleStages = ['hospital-ready','newborn','3-6-months','6-12-months','1-2-years','3-5-years'];
export const stageLabel = id => stages.find(s => s[0] === id)?.[1] || '';
export const currentStage = state => getStage(state.profile) || (stages.some(s => s[0] === state.selectedStage) ? state.selectedStage : null);
export const nextStage = stage => stages.some(s => s[0] === stage) ? stages[stages.findIndex(s => s[0] === stage)+1]?.[0] || null : null;
export const essentialIds = stage => journeyLists[stageChecklist[stage]] || [];
export const missingProducts = (stage, owned) => products.filter(p => p.stages.includes(stage) && !(p.reusable && owned.includes(p.id)));
export const needGroups = {
  Essentials: null, Clothing: ['maternity','baby','kids'], Feeding: ['feeding','weaning'],
  Care: ['newborn','bath-care','nursery','hospital'], 'Play & Learning': ['toys'], Travel: ['travel']
};
export const checklistGroup = p => ({maternity:'Clothing',baby:'Clothing',kids:'Clothing',feeding:'Feeding',weaning:'Feeding','bath-care':'Bath & Care',nursery:'Sleep',toys:'Play',travel:'Travel',hospital:'Hospital Preparation',newborn:'Newborn Care'}[p.category]);
export function searchStages(query) {
  const q = query.toLowerCase().trim().replace(/[–-]/g,' ');
  const range = q.match(/^(\d+)\s+(\d+)\s*(m|months?|y|years?)$/);
  if (range) return stages.filter(s => s[0] === `${range[1]}-${range[2]}-${range[3].startsWith('y')?'years':'months'}`);
  const age = q.match(/^(\d+)\s*(month[s]?|m|year[s]?|y)(?:\s+old)?$/);
  if (age) {
    const m = Number(age[1]) * (age[2].startsWith('y') ? 12 : 1);
    const id = m<1?'newborn':m<3?'0-3-months':m<6?'3-6-months':m<12?'6-12-months':m<24?'1-2-years':m<36?'2-3-years':'3-5-years';
    return stages.filter(s => s[0] === id);
  }
  return q ? stages.filter(s => (s[0]+' '+s[1]).toLowerCase().replace(/[–-]/g,' ').includes(q)) : [];
}
export function matchesSearch(p, query) {
  const matched = searchStages(query);
  if (matched.length) return matched.some(s => p.stages.includes(s[0]));
  const text = (p.name+' '+p.category+' '+categories.find(c=>c[0]===p.category)?.[1]+' '+p.description+' '+p.stages.map(stageLabel).join(' ')).toLowerCase().replace(/[–-]/g,' ');
  return query.toLowerCase().replace(/[–-]/g,' ').split(/\s+/).every(word => text.includes(word));
}
export function completeNeed(product, owned) {
  const groups = [['feeding','weaning'],['newborn','bath-care','nursery','baby'],['maternity','hospital'],['travel'],['kids','toys']];
  const related = groups.find(g => g.includes(product.category)) || [product.category];
  return products.filter(p => p.id !== product.id && related.includes(p.category) && p.stages.some(s => product.stages.includes(s)) && !(p.reusable && owned.includes(p.id))).sort((a,b) => Number(a.category === product.category)-Number(b.category === product.category)).slice(0,4);
}
