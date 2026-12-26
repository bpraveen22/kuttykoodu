import fs from 'node:fs';
import assert from 'node:assert/strict';
import { products } from '../src/data/products.js';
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
await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
fs.mkdirSync('artifacts', { recursive: true });
for (const [id, content] of Object.entries(categoryContent)) {
  await call('Page.navigate', { url: 'http://127.0.0.1:5173/' });
  await ready('.category-grid');
  assert.equal(await evaluate(`document.querySelector('.category[href="/${id}"] img').getAttribute('src')`), catalogImage(content.image));
  if (id === 'maternity') {
    assert.deepEqual(await loadImages(), []);
    const rect = await evaluate(`(() => { const r=document.querySelector('.categories-section').getBoundingClientRect(); return {x:r.x,y:r.y+scrollY,width:r.width,height:r.height,scale:1}; })()`);
    const capture = await call('Page.captureScreenshot', { clip: rect, captureBeyondViewport: true });
    fs.writeFileSync('artifacts/categories-desktop.png', Buffer.from(capture.data, 'base64'));
  }
  await evaluate(`document.querySelector('.category[href="/${id}"]').click()`);
  await ready('.category-page');
  assert.equal(await evaluate('location.pathname'), `/${id}`);
  assert.equal(await evaluate(`document.querySelector('.category-hero-thumb img').getAttribute('src')`), catalogImage(content.image));
  const ids = await evaluate(`[...document.querySelectorAll('.product-card .product-title')].map(a => a.getAttribute('href').split('/').pop()).sort()`);
  assert.deepEqual(ids, products.filter(p => p.category === id).map(p => p.id).sort());
  assert.deepEqual(await loadImages(), [], `${id}: broken images`);
  console.log(`PASS ${id}: tile click, matching header, ${ids.length} related products, images loaded`);
}
await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await call('Page.navigate', { url: 'http://127.0.0.1:5173/weaning' });
await ready('.category-page');
assert.deepEqual(await loadImages(), []);
assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, 'Mobile overflow');
const capture = await call('Page.captureScreenshot');
fs.writeFileSync('artifacts/weaning-mobile.png', Buffer.from(capture.data, 'base64'));
assert.deepEqual(errors, [], 'Browser runtime errors');
console.log('PASS mobile layout and browser runtime checks');
ws.close();
