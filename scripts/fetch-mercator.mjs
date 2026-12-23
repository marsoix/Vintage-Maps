#!/usr/bin/env node
/**
 * Refresh the cached editorial data for the Gerardus Mercator blog article.
 *
 * Sources (all fetched once at development time, never per page visit):
 *   - Europeana Search API  → src/data/blog/mercator-europeana.json
 *   - Wikidata + Wikipedia  → src/data/blog/mercator-wikidata.json
 *   - Open Library          → src/data/blog/mercator-bibliography.json
 *
 * Usage:
 *   npm run fetch:blog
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
const EUROPEANA_AGENT = 'http://data.europeana.eu/agent/166673';
const EUROPEANA_ENTITY = '166673-gerardus-mercator';
const WIKIDATA_QID = 'Q6353';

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
    .map((title) => title.replace(/,\s*0$/, '').trim())
    .sort((a, b) => a.length - b.length)[0];
}

/* ------------------------------------------------------------------ */
/* Europeana                                                           */
/* ------------------------------------------------------------------ */

/**
 * Curated highlights from the 183 Europeana records linked to entity 166673.
 * Each entry overrides the catalogue title with a short editorial label and
 * adds a caption. Records are matched by their stable Europeana ID.
 */
const EUROPEANA_HIGHLIGHTS = [
  {
    id: '/783/item_XHGFW67SKAALSBZLECRC6WDOO3CY24JB',
    group: 'The mapmaker',
    kind: 'Portrait',
    title: 'Portrait of Gerardus Mercator',
    dateLabel: 'Copper engraving',
    caption:
      "Copper-engraved portrait of Mercator from the Leipzig University Library's portrait collection. It follows the portrait tradition begun by Frans Hogenberg's 1574 engraving of his friend, reproduced at the top of this article.",
  },
  {
    id: '/368/item_X67F6N5MJMQDY5JKCOOOCQS6LVUHUVO2',
    group: 'The mapmaker',
    kind: 'Globe',
    title: 'Terrestrial globe (1541)',
    dateLabel: '1541',
    caption:
      'The terrestrial globe Mercator made in Leuven, dedicated to Nicolas Perrenot de Granvelle, Emperor Charles V’s chief adviser. This copy is held by the Provinzialbibliothek Amberg and was digitized by the Bavarian State Library.',
  },
  {
    id: '/1493/item_BWO5FBDPX3O3SHJ5VN3QAYJSC3FZYFOX',
    group: 'The mapmaker',
    kind: 'Globe',
    title: 'Celestial globe (1551)',
    dateLabel: '1551',
    caption:
      'The companion celestial globe, dated April 1551 in Leuven and dedicated to George of Austria, Prince-Bishop of Liège. Its stars reflect the latest astronomy of the age, including Copernican ideas. This copy is held in Amberg and was digitized by the Bavarian State Library.',
  },
  {
    id: '/1488/item_LDSCMN6HN6Y6ZW5EK27C7SIKUE5HP4LW',
    group: 'The atlases',
    kind: 'Atlas',
    title: 'Atlas sive Cosmographicae Meditationes (1594)',
    dateLabel: '1594–95',
    caption:
      'Title page of Mercator’s Atlas, with maps dated 1594. The volume was published in Duisburg in 1595, after his death, by his son Rumold.',
  },
  {
    id: '/1488/item_N74D26FMB5ASTLJRNAOFFKJVPWVJSD4G',
    group: 'The atlases',
    kind: 'Atlas',
    title: 'Atlas (1602)',
    dateLabel: '1602',
    caption:
      'Title page of the 1602 Duisburg edition, reissued by the Mercator family with the text reset and no new maps.',
  },
  {
    id: '/368/item_SOKOJ6J3A7EDBG7IMUKIW3W26P7FU454',
    group: 'The atlases',
    kind: 'Atlas',
    title: 'Atlas, French edition (1633)',
    dateLabel: '1633',
    caption:
      'Engraved title page of the French edition of the Mercator–Hondius Atlas, published in Amsterdam with maps enlarged by Jodocus Hondius’s successors.',
  },
  {
    id: '/446/RMLE033555',
    group: 'The atlases',
    kind: 'Atlas Minor',
    title: 'Atlas Minor (1607)',
    dateLabel: '1607',
    caption:
      "The first Latin edition of the Atlas Minor, the compact epitome Jodocus Hondius prepared from Mercator's larger atlas and published in Amsterdam.",
  },
  {
    id: '/368/item_VVW2GTENLFC6OFIKP24BS7CBWCU2JB4R',
    group: 'The atlases',
    kind: 'Atlas Minor',
    title: 'Atlas minor, German edition (1609)',
    dateLabel: '1609',
    caption:
      'German-language edition of the Atlas Minor, printed in Amsterdam and sold across the Holy Roman Empire.',
  },
  {
    id: '/672/item_KURICWVY4W2S4JAARNCFTIKWJC4QNRR2',
    group: 'The atlases',
    kind: 'Atlas Minor',
    title: 'Atlas minor (1610)',
    dateLabel: '1610',
    caption:
      'Latin Atlas Minor issued in Amsterdam, “augmented and illustrated with many copper plates” by Jodocus Hondius.',
  },
  {
    id: '/1488/item_PMNN4ZJSG2U2O6GVZXLRSA2NF4V76QXV',
    group: 'The atlases',
    kind: 'Atlas Minor',
    title: 'Atlas Minor (1628)',
    dateLabel: '1628',
    caption:
      'Later Latin edition of the Atlas Minor published in Amsterdam by Johannes Janssonius, with an engraved title page.',
  },
  {
    id: '/92004/object_NKCR__19_B_000248_1G7WRWF',
    group: 'The atlases',
    kind: 'Atlas Minor',
    title: 'Atlas Minor (1651)',
    dateLabel: '1651',
    caption:
      'German-language Atlas Minor from the National Library of the Czech Republic, showing the long afterlife of the Hondius–Janssonius pocket atlas.',
  },
  {
    id: '/368/item_RL7OQ6KQB3KXH5C2BTKZYE367BQ26CCJ',
    group: 'Maps from the atlases',
    kind: 'Map',
    title: 'Universalis Tabula Iuxta Ptolemeum (1578)',
    dateLabel: '1578',
    caption:
      "World map from Mercator's edition of Ptolemy's Geographia, redrawn from the ancient Greek geographer's coordinates and published in Cologne.",
  },
  {
    id: '/446/BVEE017857',
    group: 'Maps from the atlases',
    kind: 'Map',
    title: 'Galliae tabulae geographicae (1585)',
    dateLabel: '1585',
    caption:
      'Title page of the first collection of modern maps: 51 maps of France, the Low Countries and Germany that became the nucleus of the 1595 Atlas.',
  },
  {
    id: '/168/item_GJGALZVHJOLOSX4Z4JFS7HJ7W4UNFRMZ',
    group: 'Maps from the atlases',
    kind: 'Map',
    title: 'Candia (Crete)',
    dateLabel: '1609',
    caption:
      'Hand-colored map of Crete from an Atlas Minor edition in the Herzog August Library, Wolfenbüttel.',
  },
  {
    id: '/168/item_QLVIKSUBMTGVHEGSYJ3TOV5ZN6ZJZIKE',
    group: 'Maps from the atlases',
    kind: 'Map',
    title: 'Walachia',
    dateLabel: '1632',
    caption:
      'Map of Wallachia from a later Atlas Minor edition in the Herzog August Library, Wolfenbüttel.',
  },
  {
    id: '/168/item_PKFZMGDTNXPWNGOR57T3RSH7I472IUZA',
    group: 'Maps from the atlases',
    kind: 'Map',
    title: 'Morea (the Peloponnese)',
    dateLabel: '1609',
    caption:
      'Map of the Peloponnese from an Atlas Minor edition in the Herzog August Library, Wolfenbüttel.',
  },
  {
    id: '/168/item_4LYGVB2N5FA67FUC7SVIX43D2JFMBGSI',
    group: 'Maps from the atlases',
    kind: 'Map',
    title: 'Turcicum Imperium (the Ottoman Empire)',
    dateLabel: '1609',
    caption:
      'Map of the Ottoman Empire and the eastern Mediterranean from an Atlas Minor edition in the Herzog August Library, Wolfenbüttel.',
  },
  {
    id: '/168/item_F3BZE64O2TG665O6NR4J6DPBRCNAA4A7',
    group: 'Maps from the atlases',
    kind: 'Map',
    title: 'Macedonia',
    dateLabel: '1632',
    caption: 'Map of Macedonia from a later Atlas Minor edition in the Herzog August Library, Wolfenbüttel.',
  },
  {
    id: '/168/item_PJXLIGFPRA5DGUYD4B6MSAT5TAGUXZ3B',
    group: 'Maps from the atlases',
    kind: 'Map',
    title: 'Graecia (Greece)',
    dateLabel: '1632',
    caption: 'Map of Greece from a later Atlas Minor edition in the Herzog August Library, Wolfenbüttel.',
  },
  {
    id: '/1493/item_2I7YGEHIGTHEMJDELU6LGA4FRS3APQ4K',
    group: 'Scholar, calligrapher, and legacy',
    kind: 'Calligraphy',
    title: 'Literarum Latinarum … Ratio (1540)',
    dateLabel: '1540',
    caption:
      'Mercator’s manual on writing the italic hand, printed in Leuven by Rutger Rescius. The elegant script it taught appears on his globes, maps and instruments.',
  },
  {
    id: '/1488/item_GI7YVY46CH6WBVTMZNF2QQCOWAEKQWUR',
    group: 'Scholar, calligrapher, and legacy',
    kind: 'Chronology',
    title: 'Chronologia (1569)',
    dateLabel: '1569',
    caption:
      'Title page of Mercator’s 400-page world chronology, published in the same year as the famous world map and built from eclipses and astronomical observations.',
  },
  {
    id: '/109/https___hispana_mcu_es_lod_oai_bvpb_mcu_es_441085_ent0',
    group: 'Scholar, calligrapher, and legacy',
    kind: 'Facsimile',
    title: 'Reproduction of the 1569 world map (1931)',
    dateLabel: '1931 reproduction',
    caption:
      'A 1931 photographic reproduction of the 1569 world map, made from the copy once held in Breslau, digitized by Spain’s Virtual Library of Bibliographical Heritage.',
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
  };
}

function europeanaQuery(apiKey, start, rows) {
  const params = new URLSearchParams();
  params.set('wskey', apiKey);
  params.append('qf', `edm_agent:"${EUROPEANA_AGENT}"`);
  params.append('qf', 'contentTier:(1 OR 2 OR 3 OR 4)');
  params.set('query', `edm_agent:"${EUROPEANA_AGENT}"`);
  params.set('profile', 'standard');
  params.set('rows', String(rows));
  params.set('start', String(start));
  return `${EUROPEANA_API}?${params.toString()}`;
}

async function fetchEuropeana(apiKey) {
  const rows = 100;
  const first = await fetchJson(europeanaQuery(apiKey, 1, rows), { label: 'Europeana page 1' });

  const total = Number(first.totalResults) || 0;
  const raw = [...(first.items ?? [])];
  for (let start = 1 + rows; start <= total; start += rows) {
    await sleep(350);
    const page = await fetchJson(europeanaQuery(apiKey, start, rows), {
      label: `Europeana page start=${start}`,
    });
    raw.push(...(page.items ?? []));
  }

  const all = raw.map(normalizeEuropeanaRecord).filter((item) => item.id && item.title);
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
      query: `edm_agent:"${EUROPEANA_AGENT}"`,
      totalResults: total,
      fetched: all.length,
      generatedAt: new Date().toISOString(),
      note: 'Cached at development time. The article and gallery render from this static file; visitors never query the Europeana API.',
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
  P19: 'birthPlace',
  P20: 'deathPlace',
  P27: 'citizenship',
  P106: 'occupations',
  P101: 'fields',
  P800: 'notableWorks',
  P69: 'educatedAt',
  P108: 'employers',
  P40: 'children',
  P26: 'spouses',
  P1412: 'languages',
  P937: 'workLocations',
  P140: 'religion',
};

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
    sitefilter: 'enwiki|commonswiki|dewiki|frwiki|nlwiki',
  })}`;
  const wikidata = await fetchJson(entityUrl, { label: 'Wikidata Q6353' });
  const entity = wikidata.entities?.[WIKIDATA_QID];
  if (!entity) throw new Error('Wikidata entity Q6353 was not returned');

  const referencedQids = new Set();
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

  const place = (property) => {
    const qid = claimEntityIds(entity, property)[0];
    if (!qid) return null;
    return {
      name: labels.get(qid) ?? qid,
      wikidata: qid,
      description: descriptions.get(qid) ?? '',
    };
  };

  const entities = (property) =>
    claimEntityIds(entity, property).map((qid) => ({
      name: labels.get(qid) ?? qid,
      wikidata: qid,
      description: descriptions.get(qid) ?? '',
    }));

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
      'https://en.wikipedia.org/api/rest_v1/page/summary/Gerardus_Mercator',
      { label: 'Wikipedia summary' },
    );
    const strip = (url) => (url ? url.split('?')[0] : '');
    wikipedia = {
      title: summary.title,
      description: summary.description,
      extract: summary.extract,
      url: summary.content_urls?.desktop?.page ?? 'https://en.wikipedia.org/wiki/Gerardus_Mercator',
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

  const label = entity.labels?.en?.value ?? 'Gerardus Mercator';
  const description = entity.descriptions?.en?.value ?? '';

  return {
    meta: {
      source: 'Wikidata (Q6353) and Wikipedia REST API',
      qid: WIKIDATA_QID,
      generatedAt: new Date().toISOString(),
      note: 'Structured facts and the encyclopedic summary are cached here so the article renders without external requests.',
    },
    person: {
      name: label,
      description,
      aliases: uniqueStrings(aliases),
      birth: claimTime(entity, 'P569'),
      death: claimTime(entity, 'P570'),
      birthPlace: place('P19'),
      deathPlace: place('P20'),
      citizenship: entities('P27'),
      occupations: entities('P106'),
      fields: entities('P101'),
      notableWorks: entities('P800'),
      educatedAt: entities('P69'),
      employers: entities('P108'),
      spouses: entities('P26'),
      children: entities('P40'),
      languages: entities('P1412'),
      workLocations: entities('P937'),
      commonsImages: commonsFiles.map((file) => ({
        file,
        page: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replaceAll(' ', '_'))}`,
        original: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file.replaceAll(' ', '_'))}`,
        thumb: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file.replaceAll(' ', '_'))}?width=960`,
      })),
    },
    wikipedia,
    sameAs: [
      `https://www.wikidata.org/wiki/${WIKIDATA_QID}`,
      wikipedia?.url ?? 'https://en.wikipedia.org/wiki/Gerardus_Mercator',
      'https://commons.wikimedia.org/wiki/Category:Gerardus_Mercator',
    ],
    sitelinks,
  };
}

/* ------------------------------------------------------------------ */
/* Open Library                                                        */
/* ------------------------------------------------------------------ */

const OPEN_LIBRARY_RECOMMENDED = [
  {
    workKey: 'OL2149050W',
    editionKey: 'OL7932669M',
    title: 'Mercator: The Man Who Mapped the Planet',
    authors: ['Nicholas Crane'],
    year: 2003,
    publisher: 'Henry Holt and Co.',
    place: 'New York',
    isbn13: '9780805066241',
    note: 'The standard popular biography in English. Crane follows Mercator from Rupelmonde and Leuven through the heresy arrest of 1544 to his final decades in Duisburg. First published in London in 2002.',
  },
  {
    workKey: 'OL3229050W',
    editionKey: 'OL7876844M',
    title: 'The World of Gerard Mercator: The Mapmaker Who Revolutionized Geography',
    authors: ['Andrew Taylor'],
    year: 2004,
    publisher: 'Walker & Company',
    place: 'New York',
    isbn13: '9780802713773',
    note: 'A brisk narrative biography that shows how Mercator gathered geographic knowledge from sailors, merchants, diplomats and scholars across Europe — and why the 1569 map was a practical tool for navigators.',
  },
  {
    workKey: 'OL17050019W',
    editionKey: 'OL25619230M',
    title: 'A History of the World in Twelve Maps',
    authors: ['Jerry Brotton'],
    year: 2012,
    publisher: 'Viking Penguin',
    place: 'New York',
    isbn13: '9781101637999',
    note: 'Places Mercator’s 1569 world map in a global history of cartography. Useful for understanding the projection’s navigational purpose and the later criticism of its distorted world view.',
  },
  {
    workKey: 'OL44245581W',
    editionKey: 'OL20232260M',
    title: 'Gerardus Mercator Rupelmundanus',
    authors: ['Marcel Watelet'],
    year: 1994,
    publisher: 'Mercatorfonds Paribas',
    place: 'Antwerp',
    note: 'Exhibition catalogue published for the 500th anniversary of Mercator’s birth. Richly illustrated and especially strong on the globes, scientific instruments and the Leuven years.',
  },
  {
    workKey: 'OL1402354W',
    editionKey: 'OL21061332M',
    title: 'The Mercator Atlas of Europe',
    authors: ['James R. Akerman', 'Marcel Watelet', 'Peter M. Barber', 'Arthur Durst', 'Mireille Pastoureau'],
    year: 1998,
    publisher: 'Walking Tree Press',
    place: 'Pleasant Hill, OR',
    isbn13: '9780965973571',
    note: 'Essays and facsimile pages on the remarkable Atlas of Europe assembled by Mercator in the early 1570s, now held in the British Library — a unique collection of his own maps and sheets by Abraham Ortelius.',
  },
  {
    workKey: 'OL8479884W',
    editionKey: 'OL7994425M',
    title: 'Gerardus Mercator',
    authors: ['Ann Heinrichs'],
    year: 2007,
    publisher: 'Compass Point Books',
    place: 'Minneapolis, MN',
    isbn13: '9780756533120',
    note: 'A short, well-illustrated biography for younger readers and students: a good first book on Mercator’s life, globes and world map.',
  },
  {
    workKey: 'OL28047708W',
    editionKey: 'OL38383926M',
    title: 'How to Lie with Maps',
    authors: ['Mark Monmonier'],
    year: 2018,
    publisher: 'University of Chicago Press',
    place: 'Chicago',
    isbn13: '9780226436081',
    note: 'Third edition of a modern classic on map distortion and persuasion. Its discussion of projections explains why the Mercator is a poor choice for thematic world maps — and why it remains essential for navigation.',
  },
];

const OPEN_LIBRARY_HISTORICAL = [
  {
    workKey: 'OL35484465W',
    editionKey: 'OL47911087M',
    title: 'Literarum Latinarum, quas Italicas, cursoriasque vocant, scribendarum ratio',
    authors: ['Gerardus Mercator'],
    year: 1540,
    publisher: 'Rutger Rescius',
    place: 'Leuven',
    category: 'Works by Mercator',
    note: 'Mercator’s manual on writing the italic or chancery hand. The calligraphy it taught appears on his globes, maps and instruments for the rest of his career.',
  },
  {
    workKey: 'OL33120872W',
    editionKey: 'OL44993720M',
    title: 'Chronologia',
    authors: ['Gerardus Mercator'],
    year: 1577,
    publisher: 'Thomas Guarinus',
    place: 'Basel',
    category: 'Works by Mercator',
    note: 'A 400-page chronology of world history. Mercator first published it in 1569, the same year as his world map; this Basel edition appeared in 1577.',
  },
  {
    workKey: 'OL44656497W',
    editionKey: 'OL60995306M',
    title: 'Galliae tabulae geographicae',
    authors: ['Gerardus Mercator'],
    year: 1585,
    publisher: null,
    place: 'Duisburg',
    category: 'Works by Mercator',
    note: 'The first collection of modern maps: 51 maps of France, the Low Countries and Germany, engraved in Mercator’s workshop and later folded into the 1595 Atlas.',
  },
  {
    workKey: 'OL1402358W',
    editionKey: 'OL18951562M',
    title: 'Atlas sive Cosmographicae Meditationes de Fabrica Mundi et Fabricati Figura',
    authors: ['Gerardus Mercator', 'Rumold Mercator (editor)'],
    year: 1595,
    editionYear: 1602,
    publisher: null,
    place: 'Duisburg',
    category: 'Works by Mercator',
    note: 'Published in 1595 by Mercator’s son Rumold, with maps dated 1594. This 1602 issue resets the text and adds no new maps. Open Library records the work under the 1602 edition.',
  },
  {
    workKey: 'OL1402344W',
    editionKey: 'OL17610085M',
    title: 'Atlas minor Gerardi Mercatoris a I. Hondio plurimis aeneis tabulis auctus et illustratus',
    authors: ['Gerardus Mercator', 'Jodocus Hondius', 'Johannes Janssonius'],
    year: 1607,
    editionYear: 1628,
    publisher: 'Johannes Janssonius',
    place: 'Amsterdam',
    category: 'Early editions',
    note: 'Jodocus Hondius first published this compact Atlas Minor in 1607. The edition recorded here was printed in Amsterdam by Johannes Janssonius in 1628.',
  },
  {
    workKey: 'OL17112292W',
    editionKey: 'OL44082034M',
    title: 'Historia mundi: or Mercator’s atlas',
    authors: ['Gerardus Mercator', 'Jodocus Hondius', 'Wye Saltonstall'],
    year: 1635,
    publisher: 'T. Cotes for Michael Sparke and Samuel Cartwright',
    place: 'London',
    category: 'Early editions',
    note: 'An English epitome of the Mercator–Hondius atlas, translated by Wye Saltonstall and printed in London during the 1630s atlas boom.',
  },
  {
    workKey: 'OL1402346W',
    editionKey: 'OL15437137M',
    title: 'Atlas, or a geographicke description of the regions, countries and kingdomes of the world (Volume 2)',
    authors: ['Gerardus Mercator', 'Jodocus Hondius', 'Henry Hexham'],
    year: 1641,
    publisher: 'Henry Hondius',
    place: 'Amsterdam',
    category: 'Early editions',
    note: 'The second volume of the English folio edition, translated by Henry Hexham and published by Jodocus Hondius’s son Henricus.',
  },
  {
    workKey: 'OL1402349W',
    editionKey: 'OL218031M',
    title: 'Correspondance mercatorienne',
    authors: ['Gerardus Mercator', 'Maurice van Durme (editor)'],
    year: 1959,
    publisher: 'Nederlandsche Boekhandel',
    place: 'Antwerp',
    category: 'Primary sources & facsimiles',
    note: 'Collected letters to and from Mercator, edited by Maurice van Durme — the best window into the scholarly network behind his maps.',
  },
  {
    workKey: 'OL1402357W',
    editionKey: 'OL19893479M',
    title: 'Map of the world (1569) in the form of an atlas in the Maritiem Museum “Prins Hendrik” at Rotterdam',
    authors: ['Gerardus Mercator', 'Bert van ’t Hoff'],
    year: 1961,
    publisher: null,
    place: 'Rotterdam',
    category: 'Primary sources & facsimiles',
    note: 'A facsimile and study of the Rotterdam copy — the 1569 wall map dissected and reassembled as an atlas by Mercator himself.',
  },
  {
    workKey: 'OL1402352W',
    editionKey: 'OL12981849M',
    title: 'Gerhard Mercator: Weltkarte ad usum navigantium, Duisburg 1569',
    authors: ['Gerardus Mercator'],
    year: 1994,
    publisher: 'Mercator-Verlag',
    place: 'Duisburg',
    isbn13: '9783874632119',
    category: 'Primary sources & facsimiles',
    note: 'A modern reproduction and study of the 1569 world map published in Duisburg for the 500th anniversary of Mercator’s birth.',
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
    category: entry.category ?? (kind === 'recommended' ? 'Modern biography & history' : 'Works by Mercator'),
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
      authorKey: 'OL144434A',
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

  console.log('\nFetching Europeana records for Gerardus Mercator (entity 166673)…');
  const europeana = await fetchEuropeana(apiKey);
  console.log(`  ${europeana.meta.fetched} of ${europeana.meta.totalResults} records · ${europeana.highlights.length} curated highlights`);

  console.log('\nFetching Wikidata Q6353, Wikipedia summary and Open Library bibliography…');
  const [wikidata, bibliography] = await Promise.all([fetchWikidataAndWikipedia(), fetchOpenLibrary()]);
  console.log(`  ${wikidata.person.notableWorks.length} notable works · ${bibliography.recommended.length} recommended books · ${bibliography.historical.length} historical works/editions`);

  await writeJson('mercator-europeana.json', europeana);
  await writeJson('mercator-wikidata.json', wikidata);
  await writeJson('mercator-bibliography.json', bibliography);
  console.log('\nDone. Static blog data refreshed.\n');
}

main().catch((error) => {
  console.error(`\nBlog data fetch failed: ${error.message}\n`);
  process.exitCode = 1;
});
