#!/usr/bin/env node
/**
 * Builds the hero and Open Graph images for the data-driven blog guides.
 *
 * For every guide in MANIFEST this script fetches one public-domain source
 * image (from Wikimedia Commons or from an archive record in items.json),
 * crops it to the shared 16:9 hero (1600×900) and renders a branded
 * 1200×630 Open Graph card. The results are written to public/blog/ and are
 * committed to the repository, so the site build itself stays offline.
 *
 * Usage: npm run blog:images   (re-run only when a source image changes)
 */
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');
const UA = 'VintageMapsArchiveBot/1.0 (https://vintagemaps.online; editors@vintagemaps.online)';
const HERO = { width: 1600, height: 900 };
const OG = { width: 1200, height: 630 };

/**
 * source: 'commons' → file is a Wikimedia Commons file title (without "File:").
 * source: 'archive' → id is a record in src/data/items.json.
 * position: sharp crop position ('attention', 'centre', 'top', 'left'…).
 * ogTitle: short title used on the social card (defaults to title).
 */
const MANIFEST = [
  // Railway & Route Maps
  {
    slug: 'history-of-railway-maps',
    cluster: 'Railway & Route Maps',
    title: 'The History of Railway Maps',
    source: 'commons',
    file: 'Eisenbahnkarte Deutschland 1908-Wm05514a.jpg',
    position: 'centre',
  },
  {
    slug: 'how-to-read-railway-route-maps',
    cluster: 'Railway & Route Maps',
    title: 'How to Read a Railway Route Map',
    source: 'archive',
    id: 'dusseldorf-map-of-the-railroads-streets-and-county-roads-856e0b',
    position: 'centre',
  },
  {
    slug: 'railway-atlases-and-junction-diagrams',
    cluster: 'Railway & Route Maps',
    title: 'Railway Atlases and Junction Diagrams',
    source: 'commons',
    file: "Bradshaw's Railway Timetables (No3.) 1839 - Railways in England and Wales.jpg",
    position: 'top',
  },
  {
    slug: 'collecting-railway-and-route-maps',
    cluster: 'Railway & Route Maps',
    title: 'Collecting Vintage Railway and Route Maps',
    source: 'commons',
    file: 'Eisenbahnkarte von Oesterreich-Ungarn.jpg',
    position: 'centre',
  },
  // Atlases
  {
    slug: 'history-of-the-atlas',
    cluster: 'Atlases & Map Books',
    title: 'What Is an Atlas? A History of the Map Book',
    source: 'commons',
    file: 'Theatrum Orbis Terrarum, by Abraham Ortelius, World, 1572.jpg',
    position: 'centre',
  },
  {
    slug: 'how-to-identify-vintage-atlases',
    cluster: 'Atlases & Map Books',
    title: 'How to Identify a Vintage Atlas',
    source: 'commons',
    file: '((Title-page)) - Atlas Maior, vol 10 - Joan Blaeu, 1667 - BL 114.h(star).10 - 009.jpg',
    position: 'centre',
  },
  {
    slug: 'types-of-atlases',
    cluster: 'Atlases & Map Books',
    title: 'Types of Atlases',
    source: 'commons',
    file: 'Stielers Handatlas 1891 51.jpg',
    position: 'centre',
  },
  {
    slug: 'collecting-antique-atlases',
    cluster: 'Atlases & Map Books',
    title: 'Collecting Antique Atlases',
    source: 'commons',
    file: '1730 double hemisphere map of the world by Matthaus Seutter.jpg',
    position: 'centre',
  },
  // World Maps
  {
    slug: 'history-of-world-maps',
    cluster: 'World Maps & Planispheres',
    title: 'The History of World Maps',
    source: 'commons',
    file: 'Waldseemuller map 2.jpg',
    position: 'centre',
  },
  {
    slug: 'map-projections-explained',
    cluster: 'World Maps & Planispheres',
    title: 'Map Projections Explained',
    source: 'commons',
    file: 'Mercator and Equal Earth projections, Africa and Greenland, comparison.png',
    position: 'centre',
  },
  {
    slug: 'mythical-places-on-old-world-maps',
    cluster: 'World Maps & Planispheres',
    title: 'Phantom Places on Old World Maps',
    source: 'commons',
    file: '1635 Blaeu Map Guiana, Venezuela, and El Dorado - Geographicus - Guiana-blaeu-1635.jpg',
    position: 'centre',
  },
  {
    slug: 'vintage-world-maps-buying-guide',
    cluster: 'World Maps & Planispheres',
    title: 'How to Choose a Vintage World Map',
    source: 'commons',
    file: 'Wilhelm Blaeu - Map of the World 1649.jpg',
    position: 'centre',
  },
  // Military Maps
  {
    slug: 'history-of-military-maps',
    cluster: 'Military & Campaign Maps',
    title: 'The History of Military Maps',
    source: 'commons',
    file: 'Third Battle of Ypres - German trench lines (Sept 1917).jpg',
    position: 'centre',
  },
  {
    slug: 'how-to-read-military-maps',
    cluster: 'Military & Campaign Maps',
    title: 'How to Read Military Maps',
    source: 'commons',
    file: "Plan de la bataille d'Hastenbeck - btv1b8494023s (1 of 2).jpg",
    position: 'centre',
  },
  {
    slug: 'world-war-one-trench-maps',
    cluster: 'Military & Campaign Maps',
    title: 'Trench Maps of the First World War',
    source: 'commons',
    file: 'Battle of Broodseinde - Trench map showing disposition of the 2nd Autralian Division.jpg',
    position: 'centre',
  },
  {
    slug: 'star-forts-and-siege-maps',
    cluster: 'Military & Campaign Maps',
    title: 'Star Forts and Siege Maps',
    source: 'commons',
    file: "Plan du bourg du palais et citadelle de Belle-Isle, contenant le projet des réfections de l'une et un dessin de fortification pour l'autre. 2e feuille. Fait à Belleisle, le 31 mars 1683 - Signé Vauban - btv1b84407136.jpg",
    position: 'centre',
  },
  // 1970s Maps
  {
    slug: 'maps-of-the-1970s',
    cluster: '1970s Maps',
    title: 'Maps of the 1970s',
    source: 'archive',
    id: 'pecs-terkep-2e1f60',
    position: 'centre',
  },
  {
    slug: 'how-to-date-1970s-maps',
    cluster: '1970s Maps',
    title: 'How to Date a Map from the 1970s',
    source: 'archive',
    id: 'baranya-megye-a5fec5',
    position: 'centre',
  },
  {
    slug: '1970s-road-and-travel-maps',
    cluster: '1970s Maps',
    title: 'The Folded Map Decade',
    source: 'archive',
    id: 'mecseki-terkep-reszlet-2be4a9',
    position: 'centre',
  },
  {
    slug: 'collecting-1970s-maps',
    cluster: '1970s Maps',
    title: 'Collecting Maps from the 1970s',
    source: 'archive',
    id: 'baranyai-etterem-terkep-30b6e6',
    position: 'centre',
  },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function escapeXml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

async function fetchWithRetry(url, { as = 'json', attempts = 5 } = {}) {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
      if (as === 'json') {
        const data = await response.json();
        if (data?.error) throw new Error(`${data.error.code}: ${data.error.info}`);
        return data;
      }
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      lastError = error;
      await sleep(1500 + attempt * 1200);
    }
  }
  throw lastError;
}

async function fetchCommons(fileTitle) {
  const api = new URL('https://commons.wikimedia.org/w/api.php');
  api.search = new URLSearchParams({
    action: 'query',
    format: 'json',
    titles: `File:${fileTitle}`,
    prop: 'imageinfo',
    iiprop: 'url|size|extmetadata',
    iiurlwidth: '2400',
  }).toString();
  const data = await fetchWithRetry(api);
  const page = Object.values(data.query?.pages ?? {})[0];
  const info = page?.imageinfo?.[0];
  if (!info) throw new Error(`No imageinfo for Commons file: ${fileTitle}`);
  const sourceUrl = info.thumburl || info.url;
  const buffer = await fetchWithRetry(sourceUrl, { as: 'buffer' });
  const meta = info.extmetadata ?? {};
  const strip = (html) => String(html ?? '').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/gi, ' ').replace(/\s+/g, ' ').trim();
  return {
    buffer,
    credit: {
      file: fileTitle,
      page: info.descriptionurl,
      license: strip(meta.LicenseShortName?.value),
      artist: strip(meta.Artist?.value).slice(0, 120),
    },
  };
}

async function fetchArchive(id, items) {
  const item = items.find((record) => record.id === id);
  if (!item) throw new Error(`Archive record not found: ${id}`);
  let buffer;
  try {
    const response = await fetch(item.fullImage, { headers: { 'User-Agent': UA } });
    const type = response.headers.get('content-type') ?? '';
    if (!response.ok || !type.startsWith('image')) throw new Error(`HTTP ${response.status} ${type}`);
    buffer = Buffer.from(await response.arrayBuffer());
  } catch {
    buffer = await fetchWithRetry(item.thumbnail, { as: 'buffer' });
  }
  return {
    buffer,
    credit: {
      archiveId: id,
      page: item.sourceUrl,
      provider: item.provider,
      rights: item.rights.label,
    },
  };
}

async function renderHero(buffer, position) {
  return sharp(buffer)
    .rotate()
    .resize(HERO.width, HERO.height, { fit: 'cover', position })
    .flatten({ background: '#e6ddc8' })
    .jpeg({ quality: 84, mozjpeg: true })
    .toBuffer();
}

function wrapTitle(title, maxChars) {
  const lines = [];
  let current = '';
  for (const word of title.split(/\s+/)) {
    if (!current) current = word;
    else if (`${current} ${word}`.length <= maxChars) current += ` ${word}`;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function renderOg(heroBuffer, { cluster, title }) {
  const { width, height } = OG;
  const fontSize = title.length > 34 ? 50 : 58;
  const lineHeight = Math.round(fontSize * 1.12);
  const lines = wrapTitle(title, title.length > 34 ? 27 : 24);
  const blockHeight = lines.length * lineHeight;
  const titleBottom = height - 96;
  const titleTop = titleBottom - blockHeight;
  const eyebrowY = titleTop - 26;
  const barY = eyebrowY - 46;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs>
      <linearGradient id="shade" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="#0b100e" stop-opacity="0.96"/>
        <stop offset="0.58" stop-color="#0b100e" stop-opacity="0.82"/>
        <stop offset="1" stop-color="#0b100e" stop-opacity="0.22"/>
      </linearGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#shade)"/>
    <rect x="64" y="${barY}" width="52" height="4" fill="#d3a45c"/>
    <text x="64" y="${eyebrowY}" font-family="Arial, Helvetica, sans-serif" font-size="19" font-weight="bold" letter-spacing="4" fill="#d3a45c">${escapeXml(cluster.toUpperCase())}</text>
    <text x="64" y="${titleTop + fontSize}" font-family="Georgia, 'Times New Roman', serif" font-size="${fontSize}" font-weight="bold" fill="#f7f3e8">${lines
      .map((line, index) => `<tspan x="64" dy="${index === 0 ? 0 : lineHeight}">${escapeXml(line)}</tspan>`)
      .join('')}</text>
    <text x="64" y="${height - 38}" font-family="Arial, Helvetica, sans-serif" font-size="18" letter-spacing="4" fill="#d8d2c2">VINTAGE MAPS ARCHIVE · VINTAGEMAPS.ONLINE</text>
  </svg>`;

  return sharp(heroBuffer)
    .resize(width, height, { fit: 'cover', position: 'centre' })
    .composite([{ input: Buffer.from(svg) }])
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();
}

async function main() {
  const only = process.argv.slice(2);
  const items = JSON.parse(await readFile(path.join(ROOT, 'src/data/items.json'), 'utf8'));
  const credits = [];

  for (const entry of MANIFEST) {
    if (only.length && !only.includes(entry.slug)) continue;
    const { buffer, credit } =
      entry.source === 'commons' ? await fetchCommons(entry.file) : await fetchArchive(entry.id, items);
    const sourceMeta = await sharp(buffer).metadata();
    if ((sourceMeta.width ?? 0) < 1000) {
      console.warn(`! ${entry.slug}: source is only ${sourceMeta.width}px wide`);
    }

    const hero = await renderHero(buffer, entry.position ?? 'centre');
    const og = await renderOg(hero, entry);
    const heroDir = path.join(PUBLIC_DIR, 'blog', entry.slug);
    await mkdir(heroDir, { recursive: true });
    await import('node:fs/promises').then(({ writeFile }) =>
      Promise.all([
        writeFile(path.join(heroDir, 'hero.jpg'), hero),
        writeFile(path.join(PUBLIC_DIR, 'blog', `${entry.slug}-og.jpg`), og),
      ]),
    );

    credits.push({ slug: entry.slug, source: entry.source, ...credit });
    console.log(`✓ ${entry.slug} (${sourceMeta.width}×${sourceMeta.height} → ${HERO.width}×${HERO.height} + OG)`);
  }

  console.log('\nCredits used — copy the relevant fields into each article’s frontmatter:');
  console.log(JSON.stringify(credits, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
