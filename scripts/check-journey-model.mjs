import assert from 'node:assert/strict';
import { products, stages, getStage, ageMonths } from '../src/data/products.js';
import { nextStage, essentialIds, matchesSearch, missingProducts, journeyLists } from '../src/data/journey.js';
const now = new Date('2026-10-06T12:00:00');
for (const [date,stage] of [['2026-10-01','newborn'],['2026-09-06','0-3-months'],['2026-07-06','3-6-months'],['2026-04-06','6-12-months'],['2025-10-06','1-2-years'],['2024-10-06','2-3-years'],['2023-10-06','3-5-years']]) assert.equal(getStage({type:'baby',date},now),stage);
assert.equal(getStage({type:'mother',date:'2027-02-01'},now),'pregnancy');
assert.equal(getStage({type:'mother',date:'2026-10-30'},now),'hospital-ready');
assert.equal(getStage({type:'mother',date:'2026-10-01'},now),'hospital-ready');
assert.equal(getStage({type:'baby',date:'2026-12-01'},now),null);
assert.equal(getStage({type:'baby',date:'2026-02-30'},now),null);
assert.equal(ageMonths({date:'2026-01-31'},new Date('2026-02-28T12:00:00')),1);
assert.equal(nextStage('3-5-years'),null);
for (const [stage] of stages) {
  assert.ok(essentialIds(stage).length,stage);
  for (const id of essentialIds(stage)) assert.ok(products.find(p=>p.id===id)?.stages.includes(stage),`${stage}: ${id} is not suitable`);
}
for (const ids of Object.values(journeyLists)) for (const id of ids) assert.ok(products.some(p=>p.id===id));
assert.ok(matchesSearch(products.find(p=>p.id==='14'),'6 month'));
assert.ok(matchesSearch(products.find(p=>p.id==='13'),'2 years'));
assert.ok(matchesSearch(products.find(p=>p.id==='26'),'6–12M'));
assert.ok(matchesSearch(products.find(p=>p.id==='8'),'Toys & Learning'));
assert.ok(!matchesSearch(products.find(p=>p.id==='2'),'6 month'));
assert.ok(!missingProducts('6-12-months',['17','9']).some(p=>p.id==='17'));
assert.ok(missingProducts('6-12-months',['17','9']).some(p=>p.id==='9'));
assert.equal(products.find(p=>p.id==='20').sizes.length,0);
assert.ok(products.find(p=>p.id==='26').sizes.includes('6-9M'));
console.log('PASS: all nine stages, date boundaries, essentials suitability, age search, reusable/consumable rules and clothing sizes');
