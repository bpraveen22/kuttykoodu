import fs from 'node:fs';
import assert from 'node:assert/strict';
import { stages, products } from '../src/data/products.js';
import { categoryContent, catalogImage } from '../src/data/categoryContent.js';

// Run against a local Chrome instance with --remote-debugging-port=9223.
const pages = await fetch('http://127.0.0.1:9223/json').then(r => r.json());
const page = pages.find(p => p.type === 'page' && p.url.startsWith('http://127.0.0.1:5173'));
assert.ok(page, 'Open the local app in the debug browser first');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(resolve => ws.addEventListener('open', resolve, { once: true }));
let nextId = 0;
const pending = new Map();
const errors = [];
ws.addEventListener('message', event => {
  const message = JSON.parse(event.data);
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text);
  if (message.id) {
    const handler = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) handler.reject(message.error);
    else handler.resolve(message.result);
  }
});
function call(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  assert.ok(!result.exceptionDetails, JSON.stringify(result.exceptionDetails));
  return result.result.value;
}
async function ready(selector) {
  for (let i = 0; i < 100; i++) {
    if (await evaluate(`!!document.querySelector(${JSON.stringify(selector)})`)) return;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`Page did not render: ${selector}`);
}
async function loadImages() {
  return evaluate(`(async () => {
    const images = [...document.images];
    images.forEach(img => img.loading = 'eager');
    await Promise.all(images.map(img => img.decode().catch(() => {})));
    return images.filter(img => !img.naturalWidth || img.src.includes('image-unavailable')).map(img => img.src);
  })()`);
}
await call('Runtime.enable');
await call('Page.enable');
const pause = () => new Promise(r=>setTimeout(r,120));
async function nav(path, selector='h1') {
  await evaluate(`location.href=${JSON.stringify('http://127.0.0.1:5173'+path)}`);
  await pause(); await ready(selector); await pause();
}
async function click(selector) { await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`); await pause(); }
async function field(selector,value) {
  await ready(selector);
  await evaluate(`(() => {const el=document.querySelector(${JSON.stringify(selector)});Object.getOwnPropertyDescriptor(el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(el,${JSON.stringify(value)});el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));})()`);await pause();
}
const state = () => evaluate(`JSON.parse(localStorage.getItem('kk-state'))`);
await nav('/');
const original = await evaluate(`localStorage.getItem('kk-state')`);
try {
  await evaluate(`localStorage.removeItem('kk-state')`); await nav('/');
  assert.equal(await evaluate(`document.querySelectorAll('.stage').length`),9);
  for (const [id] of stages) {
    await nav('/stage/'+id,'.product-grid');
    const ids = await evaluate(`[...document.querySelectorAll('.product-title')].map(a=>a.getAttribute('href').split('/').pop()).sort()`);
    assert.deepEqual(ids,products.filter(p=>p.stages.includes(id)).map(p=>p.id).sort());
  }
  console.log('PASS all nine stage routes and product relevance');
  await nav('/baby-profile');
  await click('.journey-form .tabs button');
  await field('[name=name]','Priya');
  const due = new Date();due.setDate(due.getDate()+20);
  await field('[name=date]',[due.getFullYear(),String(due.getMonth()+1).padStart(2,'0'),String(due.getDate()).padStart(2,'0')].join('-'));
  await click('.journey-form form .button');await nav('/');
  assert.ok(await evaluate(`document.querySelector('.journey-intro').textContent.includes('Hospital Ready')`));
  await nav('/baby-profile');await click('.journey-form .tabs button:nth-child(2)');
  await field('[name=name]','Aarav');
  const dob = new Date(); dob.setMonth(dob.getMonth()-7);dob.setDate(1);
  await field('[name=date]',[dob.getFullYear(),String(dob.getMonth()+1).padStart(2,'0'),'01'].join('-'));
  await click('.journey-form button[type=submit], .journey-form form .button');
  assert.equal((await state()).profile.name,'Aarav');
  await nav('/');await ready('#need-now');
  assert.ok(await evaluate(`document.querySelector('.journey-intro').textContent.includes('Aarav')`));
  await nav('/essentials');
  assert.ok(await evaluate(`document.querySelector('h2').textContent.includes('Weaning')`));
  await click('.essential-row input');
  assert.ok((await state()).owned.includes('14'));
  await nav('/product/14');
  assert.ok(await evaluate(`document.querySelector('.detail-extras button').textContent.includes('Already')`));
  await nav('/essentials');
  await click('.panel > .button');await ready('dialog[open]');
  assert.equal((await state()).cart.length,0,'bulk addition waits for confirmation');
  await click('dialog button[type=submit]');
  assert.equal((await state()).cart.length,2);
  await nav('/baby');await click('.product-card .add-small');await ready('dialog[open]');
  assert.equal(await evaluate(`document.querySelector('dialog button[type=submit]').disabled`),true);
  const size = await evaluate(`document.querySelector('dialog select option:nth-child(2)').value`);
  await field('dialog select',size);await click('dialog button[type=submit]');
  assert.ok((await state()).cart.some(p=>p.size===size));
  await nav('/cart');
  await call('Emulation.setDeviceMetricsOverride',{width:360,height:844,deviceScaleFactor:1,mobile:true});
  assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth`),'Filled cart mobile layout');
  await click('.cart-item .qty button:last-child');
  assert.equal((await state()).cart[0].qty,2);
  await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await nav('/box/1');await click('.box-summary input');
  await click('.box-summary .button');await ready('dialog[open]');
  assert.equal(await evaluate(`document.querySelectorAll('.purchase-item').length`),2);
  await click('dialog button[type=button]');
  await nav('/search?q=6%20month');await ready('.search-stage-results');
  assert.equal(await evaluate(`document.querySelectorAll('.product-card').length`),products.filter(p=>p.stages.includes('6-12-months')).length);
  await field('.filters select','weaning');
  assert.equal(await evaluate(`document.querySelectorAll('.product-card').length`),products.filter(p=>p.category==='weaning'&&p.stages.includes('6-12-months')).length);
  await click('.product-card .heart');await nav('/wishlist');assert.equal(await evaluate(`document.querySelectorAll('.product-card').length`),1);
  await nav('/registry');await field('[name=name]','Little welcome');await click('.registry-setup button');await click('.registry-catalog button');
  assert.equal((await state()).registry.items.length,1);
  await nav('/checkout');
  for(const [name,value] of [['name','Test Parent'],['email','parent@example.test'],['address','Demo address'],['city','Chennai'],['pin','600001']]) await field('[name='+name+']',value);
  await click('#checkout-form input[type=checkbox]');await click('button[form=checkout-form]');await ready('.confirmation');
  assert.equal((await state()).orders.length,1);assert.equal((await state()).cart.length,0);
  console.log('PASS profile, persistence, ownership, bulk review, clothing sizes, customizable boxes, age search, filters, wishlist, registry and demo checkout');
  for(const width of [360,390,430]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});
    for(const path of ['/','/baby-profile','/essentials','/stage/pregnancy','/product/5','/box/1','/registry','/cart','/checkout']) {
      await nav(path);
      const overflow = await evaluate(`({width:innerWidth,scroll:document.documentElement.scrollWidth,elements:[...document.querySelectorAll('main *')].filter(el=>el.getBoundingClientRect().right>innerWidth+1).slice(0,8).map(el=>el.className)})`);
      assert.ok(overflow.scroll<=width,`${width}px ${path}: ${JSON.stringify(overflow)}`);
    }
  }
  await nav('/');await loadImages();
  fs.writeFileSync('artifacts/journey-mobile.png',Buffer.from((await call('Page.captureScreenshot')).data,'base64'));
  await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await nav('/');await loadImages();
  fs.writeFileSync('artifacts/journey-desktop.png',Buffer.from((await call('Page.captureScreenshot',{captureBeyondViewport:true})).data,'base64'));
  assert.deepEqual(errors,[]);
  console.log('PASS 360/390/430px layouts, screenshots and no browser runtime errors');
  await evaluate(`localStorage.setItem('kk-state',JSON.stringify({checked:{'Newborn Essentials':['1']}}))`);await nav('/product/1');
  assert.ok((await state()).owned.includes('1'),'legacy checklist migration');
  await click('.detail-extras button');await nav('/product/1');
  assert.ok(!(await state()).owned.includes('1'),'ownership undo persists after migration');
  await nav('/product/unknown');assert.ok(await evaluate(`document.querySelector('main').textContent.includes('wasn’t found')`));
  await nav('/search?q=zzzzzz');assert.ok(await evaluate(`document.querySelector('.empty').textContent.includes('No products')`));
  console.log('PASS legacy state migration, persistent undo and empty states');
} finally {
  await evaluate(original===null?`localStorage.removeItem('kk-state')`:`localStorage.setItem('kk-state',${JSON.stringify(original)})`);
  ws.close();
}
