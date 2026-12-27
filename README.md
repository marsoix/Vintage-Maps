# Vintage Maps Archive

A static, SEO-friendly archive of historical maps, atlases, charts and city plans. Built with **Astro + React + TypeScript + Tailwind CSS** and designed to stay fast with 1,000–3,000+ records.

Live domain: [vintagemaps.online](https://vintagemaps.online)

The site is fully static: no backend, database, accounts or tracking. It deploys for free on Cloudflare Pages.

## Features

- Editorial gallery UI with a parchment light theme and a dark archive theme.
- Instant client-side search by title, institution, place, era or license.
- Combinable filters for category, era, country and license.
- Responsive CSS-columns masonry grid with lazy-loaded images and "Load more" pagination.
- Quick-view dialog plus one static, indexable page per map at `/map/[id]/`.
- Auto-generated category and era collections at `/collections/[slug]/`, skipped when they would be thin.
- Related-map internal linking on every record.
- JSON-LD (`Map`, `CollectionPage`, `BreadcrumbList`, `WebSite`), dynamic Open Graph/Twitter tags, `sitemap.xml` (plus `sitemap-index.xml`) and `robots.txt`.
- Pinterest-ready metadata and save buttons on cards, modal and detail pages.
- Cloudflare Pages `_headers` file with caching and security defaults.
- A static `/blog/` with five topic hubs and 20 in-depth guides (railway and route maps, atlases, world maps, military maps and 1970s maps), four long-form biographies (Al-Idrisi, Ptolemy, Mercator and William Smith), build-time cached reference data (Europeana, Wikidata, Open Library), a public `/llms.txt` and optional Google AdSense slots.

## Scalable gallery index

The gallery does **not** ship the whole archive to the browser. Each record is
reduced to a compact `GalleryItem` (id, title, year, era, country, institution,
tags, thumbnail, license label) and split into 250-record JSON shards:

- The homepage embeds only the first 24 compact records in the HTML.
- After hydration, `Gallery.tsx` fetches `/data/archive-index/1.json`,
  `2.json`, … progressively and merges them by id.
- Collection pages use the same mechanism with
  `/data/collections/[slug]/[page].json`.
- Full descriptions, source URLs, license URLs and full-resolution images stay
  on the static `/map/[id]/` pages.

This keeps the initial HTML and hydration payload small even when the archive
grows to several thousand maps.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Astro (static output) |
| Interactive UI | React islands |
| Language | TypeScript |
| Styling | Tailwind CSS (v4 via `@tailwindcss/vite`) |
| SEO | `@astrojs/sitemap`, JSON-LD, Open Graph |
| Hosting | Cloudflare Pages |

## Requirements

- Node.js **20.12+** (Node 22/24 recommended)
- npm 9+

## Quick start

```bash
npm install
npm run dev
```

Open the local URL printed by Astro (usually `http://localhost:4321`).

Production build:

```bash
npm run build
npm run preview
```

The static output is written to `dist/`.

## Fetching cartography from Europeana

The archive reads `src/data/items.json`.

1. Create a free account at [apis.europeana.eu](https://apis.europeana.eu/) and request an API key.
2. Copy the environment template and add the key:

   ```bash
   cp .env.example .env
   # Windows PowerShell:
   # Copy-Item .env.example .env
   ```

   ```dotenv
   EUROPEANA_API_KEY=your-real-key
   ```

3. Run the extractor:

   ```bash
   npm run fetch:data
   ```

The script (`scripts/fetch-europeana.mjs`) queries the Europeana Search API with:

```text
query      = (map OR carte OR karte OR mappa OR mapa)
qf         = TYPE:IMAGE
reusability= open
media      = true
rows       = 100
cursor     = *  (then follows nextCursor)
```

The same query is run once per country (`qf=COUNTRY:France`, …) because the
Search API returns records grouped by data provider; without that pass a single
museum can dominate the archive. Set `EUROPEANA_COUNTRY_BALANCE=0` to disable it.
Records whose titles describe non-cartographic objects (tapestries, furniture
maquettes, photographs) are discarded, and insecure image URLs are upgraded to
`https`.

Cursor pagination has no 1,000-record ceiling, so the script can collect
3,000–5,000 records by raising `EUROPEANA_TARGET_ITEMS`. `EUROPEANA_MAX_PAGES`
is an optional safety cap.

It keeps records with `edmIsShownBy` or `edmPreview`, deduplicates by record and
image URL, normalises country/rights metadata and writes compact JSON to
`src/data/items.json`.

Each record contains:

```ts
{
  id, title, description, year, decade, country, provider,
  thumbnail, fullImage, sourceUrl,
  rights: { url, label },
  tags: string[]
}
```

Optional `.env` tuning:

```dotenv
EUROPEANA_TARGET_ITEMS=1200
EUROPEANA_ROWS=100
# EUROPEANA_MAX_PAGES=60
# EUROPEANA_COUNTRY_BALANCE=0
```

## Blog and cached research data

The blog lives at `/blog/` and is plain static Astro pages. Its essays,
`/blog/gerardus-mercator/` and `/blog/william-smith/`, read build-time
snapshots instead of calling third-party APIs during a visit:

1. `npm run fetch:blog` runs `scripts/fetch-mercator.mjs` and writes three
   cached files to `src/data/blog/`:
   - `mercator-europeana.json` — 183 Europeana records for the Mercator agent
     entity (166673), plus 22 curated highlights grouped for the gallery.
   - `mercator-wikidata.json` — structured facts and the Wikipedia summary
     from Wikidata (Q6353).
   - `mercator-bibliography.json` — modern books and historical editions from
     Open Library.
2. `npm run fetch:blog:smith` runs `scripts/fetch-william-smith.mjs` and
   writes a parallel set for William Smith (Europeana agent 168187, Wikidata
   Q559411, Open Library author OL840316A):
   - `william-smith-europeana.json` — 13 entity records plus 10 curated
     supplementary records found through targeted title searches, with 17
     highlights (including eight British Library map plates from the
     *Dictionary of Greek and Roman Geography*).
   - `william-smith-wikidata.json` — structured facts, the Wikipedia summary,
     portrait files and a short historical-context note.
   - `william-smith-bibliography.json` — 7 recommended modern works and 11
     historical editions from Open Library.
   `npm run fetch:blog:all` refreshes both caches. Both scripts use
   `EUROPEANA_API_KEY` when present and otherwise fall back to Europeana's
   public demo key.
3. Hand-written editorial copy (timeline, FAQ, TOC, SEO strings) lives in
   `src/lib/blog.ts` (Mercator) and `src/lib/blog-william-smith.ts` (Smith);
   JSON-LD builders live in `src/lib/blog-seo.ts`.
4. The articles are `src/pages/blog/gerardus-mercator.astro` and
   `src/pages/blog/william-smith.astro`; the index is
   `src/pages/blog/index.astro`. Shared pieces are
   `src/components/blog/ArticleToc.astro` and
   `src/components/blog/EuropeanaGallery.astro`.
5. `public/llms.txt` is a hand-maintained, static Markdown guide for AI
   agents: site architecture, canonical citation policy and key pages. It is
   copied verbatim to `/llms.txt`, uses the canonical origin configured in
   `astro.config.mjs` (rewritten at build time if `SITE_URL` differs) and is
   excluded from the sitemap.

Gallery records reproduce each contributing institution's rights label and
link to the Europeana record. Open Library covers are hot-linked; titles
without a cover show a typographic placeholder. Wikipedia-derived facts are
attributed under CC BY-SA 4.0.

### Topic guides (railway maps, atlases, world maps, military maps, 1970s maps)

Next to the biographies, the blog publishes 20 data-driven reference guides:
four each for railway and route maps, atlases, world maps, military maps and
1970s maps.

- **Content** lives in `src/content/blog/<slug>.md` (Markdown body plus YAML
  frontmatter: title, SEO title, description, cluster, dates, TL;DR, key facts,
  hero/OG images, featured map ids, related posts, FAQ, timeline, sources and
  further reading). The schema is `src/content.config.ts`.
- **Clusters and helpers** live in `src/lib/blog-hub.ts`: five topic
  definitions, post cards, reading-time calculation, TOC building and the
  `Article`, `CollectionPage`/`Blog` and FAQ JSON-LD builders.
- **Pages:** `src/pages/blog/[slug].astro` renders each guide (hero, TL;DR,
  key facts, Markdown body, timeline, FAQ, sources, related archive maps,
  related posts, previous/next in the cluster).
  `src/pages/blog/topics/[slug].astro` renders the five pillar hubs at
  `/blog/topics/<cluster>/`. `src/pages/blog/index.astro` lists every guide by
  topic alongside the biographies.
- **Internal linking:** collection pages (`src/pages/collections/[slug].astro`)
  list the guides and biographies that belong to them; each guide links back
  to its hub, its collection, archive map records (`/map/<id>/`) and sibling or
  cross-topic guides.
- **Images:** `scripts/fetch-blog-images.mjs` (`npm run blog:images`) fetches
  each public-domain source image (Wikimedia Commons or a Europeana archive
  record), crops the 1600×900 hero and renders the 1200×630 Open Graph card
  into `public/blog/`. The outputs are committed, so the build stays offline.
- **Checks:** `npm run check:blog` validates frontmatter, featured map ids,
  related posts and in-body links against the archive data. After a build,
  `npm run check:links` verifies every internal link and on-page anchor in
  `dist/`, and `npm run check:links:external` additionally probes external
  source URLs.

### Optional AdSense

Set any of these build-time variables to enable ads; leave them unset and no
ad code is emitted:

```dotenv
PUBLIC_ADSENSE_CLIENT=ca-pub-0000000000000000
PUBLIC_ADSENSE_SLOT_IN_ARTICLE=1234567890
PUBLIC_ADSENSE_SLOT_SIDEBAR=1234567890
PUBLIC_ADSENSE_SLOT_INDEX=1234567890
```

`src/components/AdSlot.astro` renders a labelled placeholder only when both
the client and the matching slot are set.

## Customising for another niche

The template is data-driven:

1. **`src/config/site.ts`** — site name, description, navigation, UI copy, items per page, collection threshold and era blurbs.
2. **`src/data/taxonomy.json`** — category names, slugs, descriptions and keyword rules used by the extractor to infer tags.
3. **`src/data/items.json`** — the archive records.
4. **`src/styles/global.css`** — color tokens and typography for light/dark themes.

## Project structure

```text
.
├── public/
│   ├── _headers
│   └── favicon.svg
├── scripts/
│   └── fetch-europeana.mjs       # Europeana cartography extractor
├── src/
│   ├── components/
│   │   ├── gallery/
│   │   │   ├── FilterSelect.tsx
│   │   │   ├── Gallery.tsx
│   │   │   ├── MapCard.tsx
│   │   │   ├── MapImage.tsx
│   │   │   ├── QuickView.tsx
│   │   │   └── icons.tsx
│   │   ├── Breadcrumbs.astro
│   │   ├── CollectionCard.astro
│   │   ├── Footer.astro
│   │   ├── Header.astro
│   │   ├── MapTile.astro
│   │   └── PinLink.astro
│   ├── config/site.ts
│   ├── data/
│   │   ├── items.json
│   │   └── taxonomy.json
│   ├── layouts/BaseLayout.astro
│   ├── lib/
│   │   ├── collections.ts
│   │   ├── era.ts
│   │   ├── filter-maps.ts
│   │   ├── format.ts
│   │   ├── gallery-index.ts
│   │   ├── maps.ts
│   │   ├── seo.ts
│   │   ├── share.ts
│   │   └── slug.ts
│   ├── pages/
│   │   ├── collections/[slug].astro
│   │   ├── collections/index.astro
│   │   ├── data/archive-index/[page].json.ts
│   │   ├── data/collections/[slug]/[page].json.ts
│   │   ├── map/[id].astro
│   │   ├── 404.astro
│   │   ├── about.astro
│   │   ├── index.astro
│   │   └── robots.txt.ts
│   ├── styles/global.css
│   └── types/map.ts
├── astro.config.mjs
├── package.json
└── tsconfig.json
```

## Deploying to Cloudflare Pages

1. Push this folder to a Git repository (GitHub/GitLab).
2. In the Cloudflare dashboard go to **Workers & Pages → Create → Pages → Connect to Git**.
3. Select the repository and use:
   - **Framework preset:** Astro
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Node version:** `NODE_VERSION=20.12` or higher
4. Add `SITE_URL=https://vintagemaps.online` if the domain differs from the fallback.
5. Deploy. Every push builds a new static version.

No adapter or server runtime is required. `public/_headers` is copied to `dist/_headers` and picked up by Cloudflare Pages automatically.

For a custom domain, add it under the Pages project's **Custom domains** settings and set `SITE_URL` to the final URL so canonical links, Open Graph tags and the sitemap stay correct.

## License and images

The archive code is free to reuse. Map images remain with their contributing
institutions and keep the license stated on each record (public domain, CC0,
CC BY, CC BY-SA or the license shown on the source page). Always check the
license link before reusing an image.
