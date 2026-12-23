#!/usr/bin/env node
/**
 * Refresh the cached editorial data for the William Smith blog article.
 *
 * Sources (all fetched once at development time, never per page visit):
 *   - Europeana Search API  → src/data/blog/william-smith-europeana.json
 *   - Wikidata + Wikipedia  → src/data/blog/william-smith-wikidata.json
 *   - Open Library          → src/data/blog/william-smith-bibliography.json
 *
 * Usage:
 *   npm run fetch:blog:smith
 *
 * The script uses EUROPEANA_API_KEY when present and falls back to Europeana's
 * public demo key so the editorial cache can always be rebuilt. The Astro build
 * reads only the committed JSON files in src/data/blog/.
 */
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUTPUT_DIR = path.join(ROOT, 'src', 'data', 'blog');

const UA = 'VintageMapsArchiveBot/1.0 (https://vintagemaps.online; editorial research)';
const EUROPEANA_API = 'https://api.europeana.eu/record/search.json';
const EUROPEANA_AGENT = 'http://data.europeana.eu/agent/168187';
const EUROPEANA_ENTITY = '168187-william-smith';
const WIKIDATA_QID = 'Q559411';
const OPEN_LIBRARY_AUTHOR = 'OL840316A';

function loadDotEnv(file) {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const equals = trimmed.indexOf('=');
    if (equals === -1) continue;
    const key = trimmed.slice(0, equals).trim();
    let value = trimmed.slice(equals + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchJson(url, { attempts = 3, label = url } = {}) {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        redirect: 'follow',
      });
      if (response.status === 429 || response.status >= 500) {
        throw Object.assign(new Error(`${label}: HTTP ${response.status}`), { retryable: true });
      }
      if (!response.ok) {
        const detail = (await response.text()).slice(0, 240);
        throw Object.assign(new Error(`${label}: HTTP ${response.status} ${detail}`), { retryable: false });
      }
      return await response.json();
    } catch (error) {
      if (attempt === attempts || error.retryable === false) throw error;
      const wait = attempt * 1500;
      console.warn(`  ${error.message}. Retrying in ${wait / 1000}s…`);
      await sleep(wait);
    }
  }
  throw new Error(`Unreachable: ${label}`);
}

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

function flatten(value) {
  if (value == null) return [];
  if (typeof value === 'string' || typeof value === 'number') return [String(value)];
  if (Array.isArray(value)) return value.flatMap(flatten);
  if (typeof value === 'object') {
    if ('def' in value) return flatten(value.def);
    return Object.values(value).flatMap(flatten);
  }
  return [];
}

function decodeEntities(value) {
  return String(value)
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)));
}

function cleanStrings(value) {
  return flatten(value)
    .map((entry) =>
      decodeEntities(entry)
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .map((entry) => entry.replace(/^\[\s*/, '').replace(/\s*\]$/, ''))
    .filter(Boolean);
}

function firstUrl(value) {
  return flatten(value).find((entry) => /^https?:\/\//i.test(entry)) ?? '';
}

function upgradeHttp(url) {
  return url.replace(/^http:\/\//i, 'https://');
}

function uniqueStrings(values) {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

function rightsLabel(url) {
  if (!url) return 'See source';
  const value = url.toLowerCase();
  if (value.includes('publicdomain/zero')) return 'CC0';
  if (value.includes('publicdomain/mark')) return 'Public Domain';
  if (value.includes('/by-nc-sa/')) return 'CC BY-NC-SA';
  if (value.includes('/by-nc/')) return 'CC BY-NC';
  if (value.includes('/by-sa/')) return 'CC BY-SA';
  if (value.includes('/by/')) return 'CC BY';
  if (value.includes('noc-nc')) return 'NoC-NC (no known copyright, non-commercial)';
  if (value.includes('noc-oklr')) return 'NoC-OKLR (no known copyright, other known legal restrictions)';
  if (value.includes('/inc/')) return 'In Copyright';
  if (value.includes('rightsstatements.org')) return 'Rights Statement';
  return 'See source';
}

function tidyTitle(raw) {
  const candidates = uniqueStrings(
    cleanStrings(raw).map((title) =>
      title
        .replace(/\s*\|\|\s*/g, ' — ')
        .replace(/\s+/g, ' ')
        .trim(),
    ),
  );
  if (candidates.length === 0) return 'Untitled';
  // Prefer the shortest complete-looking title (catalogues often repeat it in
  // several languages or append a digitised volume number).
  return candidates
    .map((title) => title.replace(/,\s*0$/, '').replace(/^[]/, '').trim())
    .sort((a, b) => a.length - b.length)[0];
}

/* ------------------------------------------------------------------ */
/* Europeana                                                           */
/* ------------------------------------------------------------------ */

/**
 * The Europeana agent entity for William Smith contains 13 records. Five are
 * not editions of his works (four 18th-century Livy volumes and one Gaelic
 * audio recording) and are kept in the raw data but never highlighted.
 *
 * The remaining entity records are supplemented by a curated set of records
 * found through targeted title searches for his classical dictionaries:
 * eight maps and plans from a British Library copy of the Dictionary of Greek
 * and Roman Geography, a Heidelberg page from the Smaller Dictionary, and a
 * Bavarian title page of the Biography and Mythology.
 */
const TITLE_SEARCHES = [
  { key: 'geography', label: 'Dictionary of Greek and Roman Geography', query: '"Dictionary of Greek and Roman Geography"', rows: 100 },
  { key: 'antiquities', label: 'Dictionary of Greek and Roman antiquities', query: '"Dictionary of Greek and Roman antiquities"', rows: 20 },
  { key: 'biography', label: 'Dictionary of Greek and Roman biography and mythology', query: '"Dictionary of Greek and Roman biography and mythology"', rows: 20 },
];

const SUPPLEMENTARY_IDS = [
  '/206/item_YI7EIXZSZTBOPPOY3PIPNCQNHQLZ2TAL',
  '/358/item_6ZV3TS6SDQEKGD72XKWOZ5V46WLSTTSW',
  '/2059209/3668_11020744894_464c0521c0_o_jpg',
  '/2059209/7306_11020646833_f4db43c4d8_o_jpg',
  '/2059209/3765_11019213513_4b6a220147_o_jpg',
  '/2059209/3826_11018692606_c50f2bd4ce_o_jpg',
  '/2059209/5536_11234643754_0581cd1627_o_jpg',
  '/2059209/2861_11020742695_334146bc4a_o_jpg',
  '/2059209/3667_11020708804_c7b47b6032_o_jpg',
  '/2059209/3806_11018475736_e525d0371e_o_jpg',
];

const EUROPEANA_HIGHLIGHTS = [
  /* The classical dictionaries */
  {
    id: '/206/item_YI7EIXZSZTBOPPOY3PIPNCQNHQLZ2TAL',
    group: 'The classical dictionaries',
    kind: 'Dictionary',
    title: 'A Smaller Dictionary of Greek and Roman Antiquities',
    dateLabel: '1871',
    caption:
      'A page from the 1871 Heidelberg copy of Smith’s abridged dictionary, with its two-column text and wood engravings after ancient monuments — the format that made his reference books usable in classrooms.',
  },
  {
    id: '/1321/https___id_kulturpool_at_3d19e75b_e72e_4ae4_ac30_b5b40229ef55_cho',
    group: 'The classical dictionaries',
    kind: 'Dictionary',
    title: 'Dictionary of Greek and Roman Geography, vol. I',
    dateLabel: '1856',
    caption:
      'Title page of the first volume (Abacaenum–Hytanis), held by the Austrian National Library. Smith designed the work to illustrate the Greek and Roman writers and the Bible, combining a gazetteer with maps and plans.',
  },
  {
    id: '/1321/https___id_kulturpool_at_d3034d70_9ac9_45a1_831c_29526580ddc5_cho',
    group: 'The classical dictionaries',
    kind: 'Dictionary',
    title: 'Dictionary of Greek and Roman Geography, vol. II',
    dateLabel: '1857',
    caption:
      'Title page of the second volume (Iabadius–Zymethus), dated 1857, completing the two-volume dictionary that remained a standard work of reference well into the twentieth century.',
  },
  {
    id: '/358/item_6ZV3TS6SDQEKGD72XKWOZ5V46WLSTTSW',
    group: 'The classical dictionaries',
    kind: 'Dictionary',
    title: 'Dictionary of Greek and Roman Biography and Mythology, vol. III',
    dateLabel: '1872',
    caption:
      'Title page of the third volume (Oarses–Zygia) of the 1872 John Murray edition. Thirty-five contributors besides Smith wrote for the three-volume dictionary, among them Henry Liddell, Benjamin Jowett, George Long and Leonhard Schmitz.',
  },
  {
    id: '/2022717/bnesearch_detalle_bdh0000096228',
    group: 'The classical dictionaries',
    kind: 'Dictionary',
    title: 'Dictionary of Greek and Roman Antiquities',
    dateLabel: '1848',
    caption:
      'The National Library of Spain’s copy of the 1848 edition of Smith’s first dictionary, the book that made his name and became the model for the series. Its microfilm-derived preview is dark, but the record documents the full scholarly edition behind the smaller school versions.',
  },

  /* Maps from the Geographical Dictionary (British Library) */
  {
    id: '/2059209/3668_11020744894_464c0521c0_o_jpg',
    group: 'Maps from the Geographical Dictionary',
    kind: 'Plan',
    title: 'Plan of the Pnyx, Athens',
    dateLabel: 'vol. I',
    caption:
      'A ground plan of the Pnyx, the hill where the Athenian assembly met, engraved for the Geography. Letters mark the retaining wall and the speaker’s platform.',
  },
  {
    id: '/2059209/7306_11020646833_f4db43c4d8_o_jpg',
    group: 'Maps from the Geographical Dictionary',
    kind: 'Map',
    title: 'Harbor and ruins of Cnidus',
    dateLabel: 'vol. I',
    caption:
      'The two harbors and ruins of Cnidus, a Greek port on the Carian coast of Asia Minor, surveyed for the Society of Dilettanti and adapted for Smith’s dictionary.',
  },
  {
    id: '/2059209/3765_11019213513_4b6a220147_o_jpg',
    group: 'Maps from the Geographical Dictionary',
    kind: 'Plan',
    title: 'Plan of Paestum',
    dateLabel: 'vol. II',
    caption:
      'A ground plan of Paestum, the Greek city of Poseidonia in southern Italy, showing its walls, gates and streets as reconstructed in the Geography.',
  },
  {
    id: '/2059209/3826_11018692606_c50f2bd4ce_o_jpg',
    group: 'Maps from the Geographical Dictionary',
    kind: 'Plan',
    title: 'Plan of Actium',
    dateLabel: 'vol. I',
    caption:
      'The gulf and headlands of Actium, where Octavian defeated Antony and Cleopatra in 31 BC. The plan illustrates the Geography’s entry on the town and the battle.',
  },
  {
    id: '/2059209/5536_11234643754_0581cd1627_o_jpg',
    group: 'Maps from the Geographical Dictionary',
    kind: 'Plan',
    title: 'Plan of Constantinople',
    dateLabel: 'vol. I',
    caption:
      'Constantinople, showing the peninsula between the Golden Horn and the Sea of Marmara, the numbered regions of the city and the suburb of Galata across the water.',
  },
  {
    id: '/2059209/2861_11020742695_334146bc4a_o_jpg',
    group: 'Maps from the Geographical Dictionary',
    kind: 'Map',
    title: 'Boudroum, or Halicarnassus',
    dateLabel: 'vol. I',
    caption:
      'Map of the harbor, walls and acropolis of Halicarnassus — modern Bodrum in Turkey — engraved for the Geography’s account of Caria.',
  },
  {
    id: '/2059209/3667_11020708804_c7b47b6032_o_jpg',
    group: 'Maps from the Geographical Dictionary',
    kind: 'Plan',
    title: 'Plan of Carthage (Mannert)',
    dateLabel: 'vol. I',
    caption:
      'A plan of Carthage based on the reconstruction by the German geographer Konrad Mannert, showing the Byrsa, the harbors and the circuit of the city as early nineteenth-century scholars imagined them.',
  },
  {
    id: '/2059209/3806_11018475736_e525d0371e_o_jpg',
    group: 'Maps from the Geographical Dictionary',
    kind: 'Plan',
    title: 'Plan of Argos',
    dateLabel: 'vol. I',
    caption:
      'Plan of Argos in the plain of the Inachus, showing the circuit of the ancient city, its hills and the course of the Charadrus.',
  },

  /* Christian biography and the French edition */
  {
    id: '/1321/https___id_kulturpool_at_6c86017a_d0d6_446c_b223_5e573f7ff5c4_cho',
    group: 'Christian biography and the French edition',
    kind: 'Dictionary',
    title: 'A Dictionary of Christian Biography, vol. I',
    dateLabel: '1877',
    caption:
      'Title page of the first volume (A–D), edited by William Smith and Henry Wace and published in London by John Murray in 1877. The four-volume work carried Smith’s dictionary method into church history, doctrine and literature.',
  },
  {
    id: '/1321/https___id_kulturpool_at_3fbb05a1_314c_44bc_ba1a_351682f3bca1_cho',
    group: 'Christian biography and the French edition',
    kind: 'Dictionary',
    title: 'A Dictionary of Christian Biography, vol. II',
    dateLabel: '1880',
    caption:
      'A two-column page from the second volume (Eaba–Hermocrates), dated 1880, showing the dictionary’s dense citations of councils, fathers and ecclesiastical historians.',
  },
  {
    id: '/1321/https___id_kulturpool_at_01ed52d1_a828_4241_8e28_90515483641b_cho',
    group: 'Christian biography and the French edition',
    kind: 'Dictionary',
    title: 'A Dictionary of Christian Biography, vol. III',
    dateLabel: '1882',
    caption:
      'An opening page from the third volume (Hermogenes–Myensis), dated 1882, in the Austrian National Library copy.',
  },
  {
    id: '/1321/https___id_kulturpool_at_c391a19f_01ba_475f_b20f_6e635cdf6fc0_cho',
    group: 'Christian biography and the French edition',
    kind: 'Dictionary',
    title: 'Dictionnaire de biographie, mythologie, géographie anciennes',
    dateLabel: '1865',
    caption:
      'Title page of the 1865 Paris edition for French readers, translated in large part from Smith’s classical dictionaries by M. N. Theil and illustrated with nearly a thousand engravings after the antique.',
  },
];

function normalizeEuropeanaRecord(record) {
  const title = tidyTitle(record.title);
  const description = cleanStrings(record.dcDescription).sort((a, b) => b.length - a.length)[0] ?? '';
  const preview = upgradeHttp(firstUrl(record.edmPreview));
  const fullImage = upgradeHttp(firstUrl(record.edmIsShownBy) || firstUrl(record.edmPreview));
  const sourceUrl = upgradeHttp(firstUrl(record.edmIsShownAt)) || upgradeHttp(firstUrl(record.guid));
  const rawGuid = firstUrl(record.guid);
  const europeanaUrl = rawGuid
    ? upgradeHttp(rawGuid.split('?')[0])
    : `https://www.europeana.eu/en/item${record.id ?? ''}`;
  const rightsUrl = upgradeHttp(firstUrl(record.rights));
  const years = [
    ...flatten(record.year),
    ...flatten(record.edmTimespanLabel).filter((value) => /^\d{4}$/.test(value)),
  ];
  const year = years.map((value) => value.match(/\b(1[0-9]{3}|20[0-2][0-9])\b/)?.[1]).find(Boolean);
  const provider = cleanStrings(record.dataProvider)[0] ?? cleanStrings(record.provider)[0] ?? 'Unknown institution';
  const aggregator = cleanStrings(record.provider)[0] ?? '';
  const country = cleanStrings(record.country)[0] ?? '';
  const cleanRights = rightsLabel(rightsUrl);
  const note = cleanStrings(record.dcDescription)
    .find((entry) => /scan \d+ from volume/i.test(entry));
  const volume = note?.match(/volume\s+0?(\d+)/i)?.[1] ?? null;
  return {
    id: String(record.id ?? ''),
    title,
    description,
    year: year ? Number(year) : null,
    type: String(record.type ?? ''),
    institution: provider,
    aggregator,
    country,
    rights: { url: rightsUrl, label: cleanRights },
    credit: `${provider}${cleanRights ? ` · ${cleanRights}` : ''}`,
    preview,
    fullImage,
    sourceUrl,
    europeanaUrl,
    volume: volume ? Number(volume) : null,
  };
}

function europeanaQuery(apiKey, query, start, rows) {
  const params = new URLSearchParams();
  params.set('wskey', apiKey);
  params.set('query', query);
  params.set('profile', 'standard');
  params.set('rows', String(rows));
  params.set('start', String(start));
  return `${EUROPEANA_API}?${params.toString()}`;
}

async function fetchEuropeana(apiKey) {
  const entityQuery = `edm_agent:"${EUROPEANA_AGENT}"`;
  const rows = 100;
  const first = await fetchJson(europeanaQuery(apiKey, entityQuery, 1, rows), { label: 'Europeana entity page 1' });
  const entityTotal = Number(first.totalResults) || 0;
  const entityRaw = [...(first.items ?? [])];
  for (let start = 1 + rows; start <= entityTotal; start += rows) {
    await sleep(350);
    const page = await fetchJson(europeanaQuery(apiKey, entityQuery, start, rows), {
      label: `Europeana entity page start=${start}`,
    });
    entityRaw.push(...(page.items ?? []));
  }

  const titleSearchTotals = {};
  const titleSearchRaw = new Map();
  for (const search of TITLE_SEARCHES) {
    await sleep(350);
    const data = await fetchJson(europeanaQuery(apiKey, search.query, 1, search.rows), {
      label: `Europeana title search: ${search.label}`,
    });
    titleSearchTotals[search.key] = Number(data.totalResults) || 0;
    for (const item of data.items ?? []) {
      if (!titleSearchRaw.has(item.id)) titleSearchRaw.set(item.id, item);
    }
  }

  const entityRecords = entityRaw.map(normalizeEuropeanaRecord).filter((item) => item.id && item.title);
  const supplementaryRecords = SUPPLEMENTARY_IDS.map((id) => {
    const raw = titleSearchRaw.get(id);
    if (!raw) {
      console.warn(`  ! Supplementary Europeana record not found in title searches: ${id}`);
      return null;
    }
    return normalizeEuropeanaRecord(raw);
  }).filter(Boolean);

  const seen = new Set(entityRecords.map((item) => item.id));
  const all = [...entityRecords];
  for (const item of supplementaryRecords) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      all.push(item);
    }
  }
  const byId = new Map(all.map((item) => [item.id, item]));

  const highlights = EUROPEANA_HIGHLIGHTS.map((highlight) => {
    const item = byId.get(highlight.id);
    if (!item) {
      console.warn(`  ! Highlight not found in Europeana response: ${highlight.title} (${highlight.id})`);
      return null;
    }
    return {
      ...item,
      group: highlight.group,
      kind: highlight.kind,
      displayTitle: highlight.title,
      dateLabel: highlight.dateLabel,
      caption: highlight.caption,
    };
  }).filter(Boolean);

  const countBy = (getKey) => {
    const counts = new Map();
    for (const item of all) {
      const key = getKey(item);
      if (!key) continue;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  };

  return {
    meta: {
      source: 'Europeana Search API',
      entity: EUROPEANA_ENTITY,
      edmAgent: EUROPEANA_AGENT,
      query: entityQuery,
      totalResults: entityTotal,
      entityResults: entityTotal,
      entityFetched: entityRecords.length,
      titleSearchTotals,
      fetched: all.length,
      highlights: highlights.length,
      generatedAt: new Date().toISOString(),
      note: 'Cached at development time from the William Smith agent entity plus targeted title searches for his dictionaries. The article and gallery render from this static file; visitors never query the Europeana API.',
      rightsNote:
        'Rights labels and source links are reproduced from Europeana metadata. Check each item page before reusing an image.',
    },
    stats: {
      byType: countBy((item) => item.type),
      byInstitution: countBy((item) => item.institution),
      byCountry: countBy((item) => item.country),
      byRights: countBy((item) => item.rights.label),
    },
    groups: [...new Set(highlights.map((item) => item.group))],
    highlights,
    all,
  };
}

/* ------------------------------------------------------------------ */
/* Wikidata + Wikipedia                                                */
/* ------------------------------------------------------------------ */

const LABEL_PROPS = {
  P19: 'birthPlaces',
  P20: 'deathPlaces',
  P27: 'citizenship',
  P106: 'occupations',
  P101: 'fields',
  P69: 'educatedAt',
  P108: 'employers',
  P40: 'children',
  P26: 'spouses',
  P1412: 'languages',
  P937: 'workLocations',
  P140: 'religion',
  P166: 'awards',
};

/** Wikidata items for Smith's principal dictionaries, used as notableWorks. */
const NOTABLE_WORK_IDS = ['Q783118', 'Q742042', 'Q1210336', 'Q116165803', 'Q7544840'];

function claimEntityIds(entity, property) {
  return (entity.claims?.[property] ?? [])
    .map((claim) => claim.mainsnak?.datavalue?.value?.id)
    .filter(Boolean);
}

function claimTime(entity, property) {
  const value = entity.claims?.[property]?.[0]?.mainsnak?.datavalue?.value;
  if (!value?.time) return null;
  const match = value.time.match(/^([+-])(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  return {
    iso: `${match[2]}-${match[3]}-${match[4]}`,
    display: new Date(`${match[2]}-${match[3]}-${match[4]}T00:00:00Z`).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    }),
    calendar: value.calendarmodel?.endsWith('Q1985786') ? 'Julian' : 'Gregorian',
    precision: value.precision,
  };
}

async function fetchWikidataAndWikipedia() {
  const entityUrl = `https://www.wikidata.org/w/api.php?${new URLSearchParams({
    action: 'wbgetentities',
    format: 'json',
    ids: WIKIDATA_QID,
    props: 'labels|descriptions|aliases|claims|sitelinks|info',
    languages: 'en',
    sitefilter: 'enwiki|commonswiki|dewiki|frwiki|eswiki|enwikisource',
  })}`;
  const wikidata = await fetchJson(entityUrl, { label: 'Wikidata Q559411' });
  const entity = wikidata.entities?.[WIKIDATA_QID];
  if (!entity) throw new Error('Wikidata entity Q559411 was not returned');

  const referencedQids = new Set(NOTABLE_WORK_IDS);
  for (const property of Object.keys(LABEL_PROPS)) {
    for (const id of claimEntityIds(entity, property)) referencedQids.add(id);
  }

  const labels = new Map();
  const descriptions = new Map();
  const qidList = [...referencedQids];
  for (let index = 0; index < qidList.length; index += 45) {
    const batch = qidList.slice(index, index + 45);
    const url = `https://www.wikidata.org/w/api.php?${new URLSearchParams({
      action: 'wbgetentities',
      format: 'json',
      ids: batch.join('|'),
      props: 'labels|descriptions',
      languages: 'en',
    })}`;
    let data;
    try {
      data = await fetchJson(url, { label: 'Wikidata labels' });
    } catch (error) {
      console.warn(`  ! Could not resolve Wikidata labels: ${error.message}`);
      continue;
    }
    for (const qid of batch) {
      const item = data.entities?.[qid];
      if (item?.labels?.en?.value) labels.set(qid, item.labels.en.value);
      if (item?.descriptions?.en?.value) descriptions.set(qid, item.descriptions.en.value);
    }
  }

  const entities = (property) =>
    claimEntityIds(entity, property).map((qid) => ({
      name: labels.get(qid) ?? qid,
      wikidata: qid,
      description: descriptions.get(qid) ?? '',
    }));

  const place = (property) => {
    const qid = claimEntityIds(entity, property)[0];
    if (!qid) return null;
    return {
      name: labels.get(qid) ?? qid,
      wikidata: qid,
      description: descriptions.get(qid) ?? '',
    };
  };

  const aliases = [
    ...(entity.aliases?.en ?? []).map((entry) => entry.value),
    ...(entity.claims?.P1477 ?? []).map((claim) => claim.mainsnak?.datavalue?.value?.text),
    ...(entity.claims?.P1559 ?? []).map((claim) => claim.mainsnak?.datavalue?.value?.text),
  ];

  const commonsFiles = (entity.claims?.P18 ?? [])
    .map((claim) => claim.mainsnak?.datavalue?.value)
    .filter(Boolean);

  const sitelinks = Object.fromEntries(
    Object.entries(entity.sitelinks ?? {}).map(([site, link]) => [site, { title: link.title, url: link.url }]),
  );

  let wikipedia = null;
  try {
    const summary = await fetchJson(
      'https://en.wikipedia.org/api/rest_v1/page/summary/William_Smith_(lexicographer)',
      { label: 'Wikipedia summary' },
    );
    const strip = (url) => (url ? url.split('?')[0] : '');
    wikipedia = {
      title: summary.title,
      description: summary.description,
      extract: summary.extract,
      url: summary.content_urls?.desktop?.page ?? 'https://en.wikipedia.org/wiki/William_Smith_(lexicographer)',
      thumbnail: summary.thumbnail
        ? { url: strip(summary.thumbnail.source), width: summary.thumbnail.width, height: summary.thumbnail.height }
        : null,
      originalImage: summary.originalimage
        ? { url: strip(summary.originalimage.source), width: summary.originalimage.width, height: summary.originalimage.height }
        : null,
      revision: summary.revision,
      timestamp: summary.timestamp,
    };
  } catch (error) {
    console.warn(`  ! Wikipedia summary unavailable: ${error.message}`);
  }

  const birthPlaces = entities('P19');
  const deathPlaces = entities('P20');
  // Wikidata lists both London and the Municipal Borough of Enfield; the
  // sources (DNB, Wikipedia) place his birth in Enfield.
  const birthPlace = birthPlaces.find((entry) => entry.wikidata === 'Q1952823') ?? birthPlaces[0] ?? null;
  const deathPlace = deathPlaces.find((entry) => entry.wikidata === 'Q84') ?? deathPlaces[0] ?? null;
  const label = entity.labels?.en?.value ?? 'William Smith';
  const description = entity.descriptions?.en?.value ?? '';

  return {
    meta: {
      source: 'Wikidata (Q559411) and Wikipedia REST API',
      qid: WIKIDATA_QID,
      generatedAt: new Date().toISOString(),
      note: 'Structured facts, the encyclopedic summary and a short historical-context note are cached here so the article renders without external requests.',
    },
    person: {
      name: label,
      description,
      aliases: uniqueStrings(aliases),
      birth: claimTime(entity, 'P569'),
      death: claimTime(entity, 'P570'),
      birthPlace,
      deathPlace,
      birthPlaces,
      deathPlaces,
      citizenship: entities('P27'),
      occupations: entities('P106'),
      fields: entities('P101'),
      notableWorks: NOTABLE_WORK_IDS.map((qid) => ({
        name: labels.get(qid) ?? qid,
        wikidata: qid,
        description: descriptions.get(qid) ?? '',
      })),
      educatedAt: entities('P69'),
      employers: entities('P108'),
      spouses: entities('P26'),
      children: entities('P40'),
      languages: entities('P1412'),
      workLocations: entities('P937'),
      awards: entities('P166'),
      commonsImages: commonsFiles.map((file) => ({
        file,
        page: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replaceAll(' ', '_'))}`,
        original: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file.replaceAll(' ', '_'))}`,
        thumb: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file.replaceAll(' ', '_'))}?width=960`,
      })),
    },
    wikipedia,
    historicalContext: {
      period: 'Victorian Britain, 1813–1893',
      summary:
        'Smith’s career ran through the reform of classical teaching in British schools, the expansion of cheap printing and the growth of London as a publishing center. His dictionaries, schoolbooks, the Quarterly Review and his work for the Royal Literary Fund placed him at the center of Victorian scholarly publishing, while the classical world he codified was being reshaped by German research and by archaeology.',
      relatedEvents: [
        'Reform of classical teaching in British schools and the rise of the school dictionary',
        'Expansion of John Murray’s publishing list under John Murray III',
        'Growth of the Victorian periodical press and the Quarterly Review',
        'Professionalization of classical scholarship in Britain and Germany',
        'Public debates over copyright and literary charities in the 1870s',
      ],
    },
    sameAs: [
      `https://www.wikidata.org/wiki/${WIKIDATA_QID}`,
      wikipedia?.url ?? 'https://en.wikipedia.org/wiki/William_Smith_(lexicographer)',
      'https://commons.wikimedia.org/wiki/Category:William_Smith_(lexicographer)',
      `https://openlibrary.org/authors/${OPEN_LIBRARY_AUTHOR}/William_Smith`,
    ],
    sitelinks,
  };
}

/* ------------------------------------------------------------------ */
/* Open Library                                                        */
/* ------------------------------------------------------------------ */

const OPEN_LIBRARY_RECOMMENDED = [
  {
    workKey: 'OL18521998W',
    editionKey: 'OL50498302M',
    title: 'The Oxford Classical Dictionary',
    authors: ['Simon Hornblower', 'Antony Spawforth', 'Esther Eidinow'],
    year: 2012,
    publisher: 'Oxford University Press',
    place: 'Oxford',
    isbn13: '9780191735257',
    note: 'Fourth edition. The standard one-volume classical reference of the modern era; its first edition in 1949 was hailed as “the new Smith.” Use it to see how classical dictionaries have changed since the nineteenth century.',
  },
  {
    workKey: 'OL18942425W',
    editionKey: 'OL26714326M',
    title: 'The Oxford Companion to Classical Civilization',
    authors: ['Simon Hornblower', 'Antony Spawforth', 'Esther Eidinow'],
    year: 2014,
    publisher: 'Oxford University Press',
    place: 'Oxford',
    isbn13: '9780191016769',
    note: 'Second edition. A compact A–Z of Greek and Roman civilization derived from the Oxford Classical Dictionary — the modern descendant of Smith’s one-volume reference model.',
  },
  {
    workKey: 'OL16227539W',
    editionKey: 'OL25083496M',
    title: 'The Classical Tradition',
    authors: ['Anthony Grafton', 'Glenn W. Most', 'Salvatore Settis'],
    year: 2010,
    publisher: 'Harvard University Press',
    place: 'Cambridge, MA',
    isbn13: '9780674035720',
    note: 'A richly illustrated guide to the afterlife of Greece and Rome in Western culture. Its entries on scholarship, dictionaries and classical education show how Smith’s project fits into the longer history of classical reference works.',
  },
  {
    workKey: 'OL1852865W',
    editionKey: 'OL4421129M',
    title: 'The Victorians and Ancient Greece',
    authors: ['Richard Jenkyns'],
    year: 1980,
    publisher: 'Harvard University Press',
    place: 'Cambridge, MA',
    note: 'A classic study of how nineteenth-century Britain imagined Greece. Read it for the world in which Smith’s dictionaries became schoolroom fixtures and “classical” became a mark of education.',
  },
  {
    workKey: 'OL20770273W',
    editionKey: 'OL28108550M',
    title: 'A History of Classical Scholarship, Volume 1',
    authors: ['John Edwin Sandys'],
    year: 2011,
    publisher: 'Cambridge University Press',
    place: 'Cambridge',
    isbn13: '9781108027069',
    note: 'First published in three volumes between 1903 and 1908, Sandys’s history remains a standard map of classical scholarship; volume 3 covers the eighteenth and nineteenth centuries, Smith’s own era. This is the Cambridge reissue of volume 1.',
  },
  {
    workKey: 'OL16919789W',
    editionKey: 'OL2540510M',
    title: 'The Oxford History of the Classical World',
    authors: ['John Boardman', 'Jasper Griffin', 'Oswyn Murray'],
    year: 1986,
    publisher: 'Oxford University Press',
    place: 'Oxford',
    note: 'A single-volume history of Greece and Rome by leading scholars of the 1980s — the kind of narrative that Smith’s dictionaries and school histories were designed to support.',
  },
  {
    workKey: 'OL548441W',
    editionKey: 'OL7384504M',
    title: 'Classics: A Very Short Introduction',
    authors: ['Mary Beard', 'John Henderson'],
    year: 1995,
    publisher: 'Oxford University Press',
    place: 'Oxford',
    isbn13: '9780192853134',
    note: 'A short, provocative guide to what classics is and how it has been taught since the nineteenth century — the ideal pocket companion for understanding why Smith’s schoolbooks mattered.',
  },
];

const OPEN_LIBRARY_HISTORICAL = [
  {
    workKey: 'OL4318748W',
    editionKey: 'OL6934062M',
    title: 'A Dictionary of Greek and Roman Antiquities',
    authors: ['William Smith (ed.)'],
    year: 1842,
    publisher: 'Taylor and Walton',
    place: 'London',
    category: 'Foundational dictionaries',
    note: 'The first edition, in large part written by Smith himself. It covered law, religion, architecture, warfare and daily life, with hundreds of wood engravings, and became the model for the rest of the series.',
  },
  {
    workKey: 'OL4318744W',
    editionKey: 'OL7140178M',
    title: 'Dictionary of Greek and Roman Biography and Mythology',
    authors: ['William Smith (ed.)'],
    year: 1844,
    editionYear: 1849,
    publisher: 'C.C. Little and J. Brown',
    place: 'Boston',
    category: 'Foundational dictionaries',
    note: 'Three volumes, published in London between 1844 and 1849 (this copy is the 1849 Boston printing). Smith enlisted thirty-five contributors, including Henry Liddell, Benjamin Jowett, George Long and Leonhard Schmitz, for a work of more than 3,700 pages.',
  },
  {
    workKey: 'OL4318741W',
    editionKey: 'OL7146469M',
    title: 'A Smaller Dictionary of Greek and Roman Antiquities',
    authors: ['William Smith (ed.)'],
    year: 1853,
    editionYear: 1884,
    publisher: 'John Murray',
    place: 'London',
    category: 'Schoolbooks & teaching',
    note: 'Smith’s compact school dictionary, first published in 1853 and reprinted for decades; this is the 12th edition of 1884. It condensed the larger Antiquities into a portable classroom reference of 474 pages with hundreds of woodcuts.',
  },
  {
    workKey: 'OL4318740W',
    editionKey: 'OL7176150M',
    title: 'Dictionary of Greek and Roman Geography',
    authors: ['William Smith (ed.)'],
    year: 1854,
    publisher: 'Walton and Maberly',
    place: 'London',
    category: 'Foundational dictionaries',
    note: 'The first volume (Abacaenum–Hytanis) appeared in 1854 and the second (Iabadius–Zymethus) in 1857. It described every important place, region and feature in Greek and Latin literature and the Bible, with maps and plans; it was last reissued in 2005.',
  },
  {
    workKey: 'OL3600151W',
    editionKey: 'OL17341175M',
    title: 'A Latin–English Dictionary',
    authors: ['William Smith'],
    year: 1855,
    publisher: 'John Murray',
    place: 'London',
    category: 'Schoolbooks & teaching',
    note: 'Based on the work of Forcellini and Freund, Smith’s Latin–English dictionary ran to more than 1,200 pages, was completed in 1855 and was reissued for some 35 years. It was later expanded with Theophilus D. Hall as Smith and Hall’s Latin–English Dictionary.',
  },
  {
    workKey: 'OL4318734W',
    editionKey: 'OL6757338M',
    title: 'A History of Greece, from the Earliest Times to the Roman Conquest',
    authors: ['William Smith'],
    year: 1855,
    publisher: 'Harper & Brothers',
    place: 'New York',
    category: 'Schoolbooks & teaching',
    note: 'Smith’s own volume in the Student’s Manuals of History and Literature, first published in 1854 and reprinted in New York in 1855. It carried his version of Greek history to American classrooms.',
  },
  {
    workKey: 'OL251107W',
    editionKey: 'OL52845586M',
    title: 'A Dictionary of the Bible',
    authors: ['William Smith (ed.)'],
    year: 1863,
    publisher: 'John Murray',
    place: 'London',
    category: 'Biblical & ecclesiastical works',
    note: 'First published in three volumes between 1860 and 1863 (some reference works date the set to 1860–65). It combined antiquities, biography, geography and natural history; contributors included J. B. Lightfoot and B. F. Westcott.',
  },
  {
    workKey: 'OL4318715W',
    editionKey: 'OL20533485M',
    title: 'A Dictionary of Christian Antiquities',
    authors: ['William Smith', 'Samuel Cheetham (eds.)'],
    year: 1875,
    publisher: 'John Murray',
    place: 'London',
    category: 'Biblical & ecclesiastical works',
    note: 'Published in two volumes between 1875 and 1880 with Archdeacon Samuel Cheetham, it covered the institutions, ritual, art and archaeology of the early Church; this copy is the first volume.',
  },
  {
    workKey: 'OL4318713W',
    editionKey: 'OL60509615M',
    title: 'An Atlas of Ancient Geography, Biblical and Classical',
    authors: ['William Smith', 'George Grove (eds.)'],
    year: 1875,
    editionYear: 1874,
    publisher: 'John Murray',
    place: 'London',
    category: 'Maps & atlases',
    note: 'Completed in 1875 with Sir George Grove, the atlas supplied the maps that Smith’s dictionaries assumed: the classical world, the Holy Land and the lands of the Bible. Open Library records copies dated 1874, and the work is often cited as 1874–75.',
  },
  {
    workKey: 'OL4318691W',
    editionKey: 'OL15055666M',
    title: 'A Dictionary of Christian Biography, Literature, Sects and Doctrines',
    authors: ['William Smith', 'Henry Wace (eds.)'],
    year: 1877,
    editionYear: 1974,
    publisher: 'AMS Press',
    place: 'New York',
    category: 'Biblical & ecclesiastical works',
    note: 'Four volumes, published between 1877 and 1887 under Smith and Henry Wace, extended the dictionary method to the writers, sects and controversies of the early Church. This 1974 AMS Press reprint reproduces the original text.',
  },
  {
    workKey: 'OL251108W',
    editionKey: 'OL23327119M',
    title: 'Principia Latina, Part I',
    authors: ['William Smith'],
    year: 1853,
    editionYear: 1886,
    publisher: 'Harper & Brothers',
    place: 'New York',
    category: 'Schoolbooks & teaching',
    note: 'Begun with John Murray in 1853, the Principia series taught Latin through graduated exercises and marked a step in school language teaching; this 1886 New York printing shows its long American career.',
  },
];

function pickEdition(editions, editionKey) {
  if (editionKey) {
    const match = editions.find((edition) => edition.key === `/books/${editionKey}`);
    if (match) return match;
  }
  return editions[0] ?? null;
}

async function fetchOpenLibraryEntry(entry, kind) {
  const workUrl = `https://openlibrary.org/works/${entry.workKey}.json`;
  const editionsUrl = `https://openlibrary.org/works/${entry.workKey}/editions.json?limit=50`;
  let work = null;
  let editions = [];
  try {
    const [workData, editionData] = await Promise.all([
      fetchJson(workUrl, { label: `Open Library work ${entry.workKey}` }),
      fetchJson(editionsUrl, { label: `Open Library editions ${entry.workKey}` }).catch(() => ({ entries: [] })),
    ]);
    work = workData;
    editions = editionData.entries ?? [];
  } catch (error) {
    console.warn(`  ! Open Library metadata unavailable for ${entry.workKey}: ${error.message}`);
  }

  const edition = pickEdition(editions, entry.editionKey);
  // Prefer the selected edition's cover, then any other edition of the same
  // work, then the work-level cover list.
  const editionCovers = (edition?.covers ?? []).find((cover) => Number.isFinite(cover) && cover > 0);
  const fallbackEditionCover = editions
    .flatMap((item) => item.covers ?? [])
    .find((cover) => Number.isFinite(cover) && cover > 0);
  const workCover = (work?.covers ?? []).find((cover) => Number.isFinite(cover) && cover > 0);
  const coverId = editionCovers ?? fallbackEditionCover ?? workCover ?? null;
  const editionKey = edition?.key?.replace(/^\/books\//, '') ?? entry.editionKey ?? null;
  const olUrl = editionKey
    ? `https://openlibrary.org/books/${editionKey}`
    : `https://openlibrary.org/works/${entry.workKey}`;

  return {
    kind,
    workKey: entry.workKey,
    editionKey,
    title: entry.title,
    authors: entry.authors,
    year: entry.year ?? null,
    editionYear: entry.editionYear ?? null,
    publisher: entry.publisher ?? null,
    place: entry.place ?? null,
    isbn13: entry.isbn13 ?? (edition?.isbn_13?.[0] ?? null),
    category: entry.category ?? (kind === 'recommended' ? 'Modern reference & scholarship' : 'Works by William Smith'),
    note: entry.note ?? '',
    openLibraryTitle: work?.title ?? null,
    openLibraryWorkFirstPublish: work?.first_publish_date ?? null,
    openLibraryEditionPublish: edition?.publish_date ?? null,
    coverId,
    coverUrl: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg` : null,
    coverLargeUrl: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : null,
    olUrl,
    workUrl: `https://openlibrary.org/works/${entry.workKey}`,
  };
}

async function fetchOpenLibrary() {
  const recommended = [];
  for (const entry of OPEN_LIBRARY_RECOMMENDED) {
    recommended.push(await fetchOpenLibraryEntry(entry, 'recommended'));
  }
  const historical = [];
  for (const entry of OPEN_LIBRARY_HISTORICAL) {
    historical.push(await fetchOpenLibraryEntry(entry, 'historical'));
  }
  return {
    meta: {
      source: 'Open Library (openlibrary.org) and cover images from covers.openlibrary.org',
      authorKey: OPEN_LIBRARY_AUTHOR,
      generatedAt: new Date().toISOString(),
      note: 'Bibliographic metadata and cover images are cached here. Links lead to Open Library work or edition pages.',
    },
    recommended,
    historical,
  };
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

async function writeJson(file, value) {
  await mkdir(OUTPUT_DIR, { recursive: true });
  await writeFile(path.join(OUTPUT_DIR, file), `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  const size = (JSON.stringify(value).length / 1024).toFixed(0);
  console.log(`  wrote src/data/blog/${file} (${size} KB)`);
}

async function main() {
  loadDotEnv(path.join(ROOT, '.env'));
  const apiKey = process.env.EUROPEANA_API_KEY?.trim() || 'api2demo';
  if (apiKey === 'api2demo') {
    console.log('Using Europeana demo key (set EUROPEANA_API_KEY in .env for higher rate limits).');
  }

  console.log('\nFetching Europeana records for William Smith (entity 168187) and his dictionaries…');
  const europeana = await fetchEuropeana(apiKey);
  console.log(
    `  ${europeana.meta.entityFetched} entity records (${europeana.meta.entityResults} reported) + ${europeana.meta.fetched - europeana.meta.entityFetched} supplementary records · ${europeana.highlights.length} curated highlights`,
  );

  console.log('\nFetching Wikidata Q559411, Wikipedia summary and Open Library bibliography…');
  const [wikidata, bibliography] = await Promise.all([fetchWikidataAndWikipedia(), fetchOpenLibrary()]);
  console.log(
    `  ${wikidata.person.notableWorks.length} notable works · ${bibliography.recommended.length} recommended books · ${bibliography.historical.length} historical works/editions`,
  );

  await writeJson('william-smith-europeana.json', europeana);
  await writeJson('william-smith-wikidata.json', wikidata);
  await writeJson('william-smith-bibliography.json', bibliography);
  console.log('\nDone. Static blog data refreshed for William Smith.\n');
}

main().catch((error) => {
  console.error(`\nBlog data fetch failed: ${error.message}\n`);
  process.exitCode = 1;
});
