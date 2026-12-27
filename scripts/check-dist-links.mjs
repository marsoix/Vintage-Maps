#!/usr/bin/env node
/**
 * Scans the built site in dist/ for internal links and anchors that do not
 * resolve, and lists every external link found in blog pages so the source
 * list can be spot-checked.
 *
 * Usage (after `npm run build`): node scripts/check-dist-links.mjs [--external]
 */
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const checkExternal = process.argv.includes('--external');

async function walk(dir, all = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, all);
    else all.push(full);
  }
  return all;
}

const allFiles = await walk(DIST);
const htmlFiles = allFiles.filter((file) => file.endsWith('.html'));
// Every file in dist counts as a link target (sitemap.xml, images, data shards…),
// not just HTML pages.
const fileSet = new Set(allFiles.map((file) => path.relative(DIST, file).replace(/\\/g, '/')));

function targetExists(href) {
  let clean = href.split('#')[0].split('?')[0];
  if (!clean) return true;
  try {
    clean = decodeURIComponent(clean);
  } catch {
    /* keep raw */
  }
  if (!clean.startsWith('/')) return true;
  let rel = clean.replace(/^\/+/, '');
  if (rel === '') return fileSet.has('index.html');
  if (rel.endsWith('/')) rel += 'index.html';
  return fileSet.has(rel) || fileSet.has(`${rel}/index.html`) || fileSet.has(rel.replace(/\/$/, ''));
}

const anchorCache = new Map();
async function anchorsOf(htmlFile) {
  if (anchorCache.has(htmlFile)) return anchorCache.get(htmlFile);
  const html = await readFile(path.join(DIST, htmlFile), 'utf8');
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  anchorCache.set(htmlFile, ids);
  return ids;
}

const internalBroken = [];
const anchorBroken = [];
const external = new Map();

// External checking is limited to the Markdown topic guides (src/content/blog/*.md
// plus the five hub pages): the older biography essays link to hundreds of Open
// Library catalogue records that are unreliable to probe automatically.
let externalPages = null;
if (checkExternal) {
  const guideSlugs = (await readdir(path.join(ROOT, 'src/content/blog'))).filter((file) => file.endsWith('.md')).map((file) => file.replace(/\.md$/, ''));
  const hubSlugs = ['railway-route-maps', 'atlases', 'world-maps', 'military-maps', '1970s-maps'];
  externalPages = new Set([
    'blog/index.html',
    ...guideSlugs.map((slug) => `blog/${slug}/index.html`),
    ...hubSlugs.map((hub) => `blog/topics/${hub}/index.html`),
  ]);
}

for (const file of htmlFiles) {
  const relFile = path.relative(DIST, file).replace(/\\/g, '/');
  const html = await readFile(file, 'utf8');
  // External-link checks look inside <main> only, so the site-wide footer
  // (Open Library, Wikidata…) is not probed on every single page.
  const mainHtml = html.slice(html.indexOf('<main'), html.lastIndexOf('</main>'));
  for (const m of html.matchAll(/<a\b[^>]*\shref="([^"]+)"[^>]*>/g)) {
    const href = m[1].replace(/&amp;/g, '&');
    if (/^(mailto:|tel:|javascript:)/.test(href)) continue;
    if (/^https?:\/\//.test(href)) {
      if (checkExternal && externalPages?.has(relFile) && mainHtml.includes(`href="${m[1]}"`) && !/vintagemaps\.online/.test(href)) {
        if (!external.has(href)) external.set(href, new Set());
        external.get(href).add(relFile);
      }
      continue;
    }
    if (href.startsWith('#')) {
      const id = href.slice(1);
      if (id && !(await anchorsOf(relFile)).has(id)) anchorBroken.push(`${relFile} → ${href}`);
      continue;
    }
    if (!targetExists(href)) {
      internalBroken.push(`${relFile} → ${href}`);
      continue;
    }
    if (href.includes('#')) {
      const [pathPart, id] = href.split('#');
      let rel = decodeURIComponent(pathPart).replace(/^\/+/, '');
      if (rel === '') rel = 'index.html';
      if (rel.endsWith('/')) rel += 'index.html';
      if (fileSet.has(rel) && id && !(await anchorsOf(rel)).has(id)) {
        anchorBroken.push(`${relFile} → ${href}`);
      }
    }
  }
}

console.log(`Scanned ${htmlFiles.length} HTML files.`);
console.log(`Broken internal links: ${internalBroken.length}`);
for (const line of internalBroken.slice(0, 40)) console.log('  ✗', line);
console.log(`Broken on-page anchors: ${anchorBroken.length}`);
for (const line of anchorBroken.slice(0, 40)) console.log('  ✗', line);

if (checkExternal) {
  console.log(`\nExternal links in the blog guides and topic hubs: ${external.size} unique URLs`);
  const urls = [...external.keys()].filter((url) => !/vintagemaps\.online/.test(url)).sort();
  const UA =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
  const results = new Map();
  const queue = [...urls];

  async function probe(url) {
    try {
      const response = await fetch(url, {
        redirect: 'follow',
        headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8' },
        signal: AbortSignal.timeout(25000),
      });
      await response.body?.cancel().catch(() => {});
      return response.status;
    } catch (error) {
      return `ERR ${error.cause?.code ?? error.name}`;
    }
  }

  // A small pool keeps the check to a couple of minutes even when a few hosts time out.
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (queue.length) {
        const url = queue.shift();
        results.set(url, await probe(url));
      }
    }),
  );

  let failures = 0;
  const blocked = [];
  for (const url of urls) {
    const status = results.get(url);
    const ok = typeof status === 'number' && status >= 200 && status < 400;
    // 401/403/405/429 usually mean the host blocks automated clients, not that the page is gone.
    const botBlocked = [401, 403, 405, 429].includes(status);
    if (!ok && !botBlocked) {
      failures += 1;
      console.log(`  ✗ [${status}] ${url}   ← ${[...external.get(url)].slice(0, 3).join(', ')}`);
    } else if (botBlocked) {
      blocked.push(`  ? [${status}] ${url}`);
    }
  }
  if (blocked.length) {
    console.log(`Bot-blocked (open manually to confirm): ${blocked.length}`);
    for (const line of blocked) console.log(line);
  }
  console.log(`\nExternal link check: ${urls.length} checked, ${failures} broken, ${blocked.length} bot-blocked.`);
  if (failures > 0) process.exitCode = 1;
}

if (internalBroken.length || anchorBroken.length) process.exitCode = 1;
