#!/usr/bin/env node
/**
 * Validates the Markdown guides in src/content/blog/ before a build:
 *  - every featured map id exists in src/data/items.json
 *  - every related post slug and in-body /blog/, /map/ and /collections/ link resolves
 *  - meta descriptions are 140–160ish characters and titles are not too long
 *  - prints word counts and reading times
 *
 * Usage: npm run check:blog
 */
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const BLOG_DIR = path.join(ROOT, 'src/content/blog');
const LEGACY = ['gerardus-mercator', 'william-smith', 'claudius-ptolemy', 'al-idrisi'];

const items = JSON.parse(await readFile(path.join(ROOT, 'src/data/items.json'), 'utf8'));
const mapIds = new Set(items.map((item) => item.id));

const taxonomy = JSON.parse(await readFile(path.join(ROOT, 'src/data/taxonomy.json'), 'utf8'));
const tagSlugs = new Set(taxonomy.tags.map((tag) => tag.slug));

const slugify = (value) =>
  value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const eraSlugs = new Set([...new Set(items.map((item) => item.decade))].map(slugify));
const collectionSlugs = new Set([...tagSlugs, ...eraSlugs]);

const files = (await readdir(BLOG_DIR)).filter((file) => file.endsWith('.md'));
const postSlugs = new Set([...files.map((file) => file.replace(/\.md$/, '')), ...LEGACY]);
const clusters = new Set(['railway-route-maps', 'atlases', 'world-maps', 'military-maps', '1970s-maps']);
const hubSlugs = new Set(['railway-route-maps', 'atlases', 'world-maps', 'military-maps', '1970s-maps']);

let errors = 0;
const fail = (file, message) => {
  errors += 1;
  console.error(`✗ ${file}: ${message}`);
};

const rows = [];
for (const file of files.sort()) {
  const raw = await readFile(path.join(BLOG_DIR, file), 'utf8');
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) {
    fail(file, 'missing frontmatter block');
    continue;
  }
  const [, frontmatter, body] = match;
  const field = (name) => {
    const m = frontmatter.match(new RegExp(`^${name}:\\s*"?(.*?)"?\\s*$`, 'm'));
    return m ? m[1] : null;
  };
  const list = (name) => {
    const block = frontmatter.match(new RegExp(`^${name}:\\n((?:  - .*\\n?)+)`, 'm'));
    return block ? [...block[1].matchAll(/- "([^"]+)"/g)].map((m) => m[1]) : [];
  };

  const description = field('description') ?? '';
  const title = field('title') ?? '';
  const seoTitle = field('seoTitle') ?? title;
  const cluster = field('cluster');
  const published = field('published');
  const updated = field('updated');

  if (description.length < 140 || description.length > 175) fail(file, `description length ${description.length} (aim 140–175)`);
  if (seoTitle.length > 75) fail(file, `seoTitle length ${seoTitle.length} (>75 may be truncated in search)`);
  if (!clusters.has(cluster)) fail(file, `unknown cluster "${cluster}"`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(published ?? '')) fail(file, 'published must be YYYY-MM-DD');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(updated ?? '')) fail(file, 'updated must be YYYY-MM-DD');

  for (const id of list('featuredMapIds')) {
    if (!mapIds.has(id)) fail(file, `featuredMapId not in items.json: ${id}`);
  }
  for (const slug of list('relatedPosts')) {
    if (!postSlugs.has(slug)) fail(file, `relatedPosts slug not found: ${slug}`);
    if (slug === file.replace(/\.md$/, '')) fail(file, 'relatedPosts lists the post itself');
  }

  for (const m of body.matchAll(/\]\((\/[^)\s]+)\)/g)) {
    const href = m[1];
    const link = href.split('#')[0];
    if (!link.startsWith('/')) continue;
    let ok = true;
    let mm;
    if ((mm = link.match(/^\/map\/([^/]+)\/$/))) ok = mapIds.has(mm[1]);
    else if ((mm = link.match(/^\/blog\/([^/]+)\/$/))) ok = postSlugs.has(mm[1]);
    else if ((mm = link.match(/^\/blog\/topics\/([^/]+)\/$/))) ok = hubSlugs.has(mm[1]);
    else if ((mm = link.match(/^\/collections\/([^/]+)\/$/))) ok = collectionSlugs.has(mm[1]);
    else if (link === '/blog/' || link === '/collections/' || link === '/' || link === '/about/') ok = true;
    else if (/^\/map\/$|^\/blog\/topics\/$/.test(link)) ok = false;
    if (!ok) fail(file, `unresolved internal link: ${href}`);
  }

  const plain = body
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<[^>]+>/g, ' ');
  const words = plain.split(/\s+/).filter((token) => /[A-Za-z0-9]/.test(token)).length;
  rows.push({
    file: file.replace(/\.md$/, ''),
    cluster,
    published,
    desc: description.length,
    title: seoTitle.length,
    words,
    minutes: Math.max(4, Math.round(words / 220)),
  });
}

rows.sort((a, b) => (a.cluster + a.published).localeCompare(b.cluster + b.published));
console.table(rows);

const byCluster = {};
for (const row of rows) byCluster[row.cluster] = (byCluster[row.cluster] ?? 0) + 1;
console.log('Guides per cluster:', byCluster);
console.log('Total guides:', rows.length);

if (errors > 0) {
  console.error(`\n${errors} problem(s) found.`);
  process.exitCode = 1;
} else {
  console.log('\nAll blog content checks passed.');
}
