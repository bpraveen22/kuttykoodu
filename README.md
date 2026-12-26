# KuttyKoodu

Frontend-only ReactJS/JSX shopping MVP. No backend or TypeScript.

## Run

```bash
npm install
npm run dev
```

Open the local address printed by Vite. Production build: `npm run build`.

## Structure

- `src/components`: shared layout and product components
- `src/pages`: route-level views
- `src/data/products.js`: illustrative catalog, stages and checklists
- `src/store.jsx`: shared localStorage state and shopping actions
- `src/styles.css`: responsive theme

All catalog names, prices, ratings and orders are demo data. Category and product images are local AI-generated illustrations, not actual supplier product photos. No real account or payment is created. Profile dates, cart, wishlist, checklist, owned items and registry are saved only in the current browser. Shared registries are snapshots and do not synchronize reservations.

Category tile and header images share `src/data/categoryContent.js`. The 56 product images and eight category overview images are saved in `public/images/catalog`. Product-specific copy lives in `src/data/productContent.js`. Generation prompts and provenance are recorded in `docs/catalog-images.md`.

Future FastAPI integration can replace store actions with API calls while preserving page components. Never use this demo's local profile as production authentication.

Photo sources: Pexels photo IDs 5961616, 3875080, 35727373, 6951563, 374756, 37185810, 5853049, 19773991.

## Stage journey

The existing routes, catalog IDs, images, and `kk-state` storage key are preserved. `src/data/journey.js` connects recommendations, essentials, search and stage boxes to the nine stages in `products.js`. Profiles take priority over the saved manual stage. Expecting profiles switch to Hospital Ready within 42 days of the due date; an overdue profile remains there until the parent updates it. Baby stages use completed calendar months, including month-end birthdays. The final stage is 3–5 Years and has no next-stage recommendation.

Legacy checked items are merged into owned products when loading storage. Ownership is shared by product cards, essentials and My Journey. Reusable owned items are excluded from missing recommendations, while consumables remain available to reorder. Existing checklist keys remain readable. Bulk additions require review; clothing requires an explicit size. Box totals use the actual selected product prices.

## Checks

```bash
node scripts/check-journey-model.mjs
npm run build
```

With Vite running on port 5173 and a separate Chrome test profile open to the app with remote debugging on port 9223:

```bash
node scripts/check-categories.mjs
node scripts/check-journey-browser.mjs
```

Browser checks cover stage and category routes, profile persistence, ownership migration, size selection, bulk confirmation, customized boxes, search, filters, cart, wishlist, registry, demo checkout and mobile layouts at 360, 390 and 430px. The journey check restores the test browser's original local state on completion. Screenshots are written to `artifacts/`.
