#!/usr/bin/env node
/**
 * Refresh the cached editorial data for the Claudius Ptolemy blog article.
 *
 * Sources (all fetched once at development time, never per page visit):
 *   - Europeana Search API  → src/data/blog/claudius-ptolemy-europeana.json
 *   - Wikidata + Wikipedia  → src/data/blog/claudius-ptolemy-wikidata.json
 *   - Open Library          → src/data/blog/claudius-ptolemy-bibliography.json
 *
 * Usage:
 *   npm run fetch:blog:ptolemy
 *
 * The Astro build reads only the committed JSON files in src/data/blog/.
 */
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUTPUT_DIR = path.join(ROOT, 'src', 'data', 'blog');

const UA = 'VintageMapsArchiveBot/1.0 (https://vintagemaps.online; editorial research)';
const EUROPEANA_API = 'https://api.europeana.eu/record/search.json';
const EUROPEANA_AGENT = 'http://data.europeana.eu/agent/166873';
const EUROPEANA_ENTITY = '166873-ptolemy';
const WIKIDATA_QID = 'Q34943';
const CROSS_REF_QIDS = ['Q6353', 'Q559411'];
const OPEN_LIBRARY_AUTHOR = 'OL45265A';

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

async function fetchJson(url, { attempts = 3, label = url, timeout = 20000 } = {}) {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        redirect: 'follow',
        signal: AbortSignal.timeout(timeout),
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
  return candidates
    .map((title) => title.replace(/,\s*0$/, '').replace(/^[]/, '').trim())
    .sort((a, b) => a.length - b.length)[0];
}

/* ------------------------------------------------------------------ */
/* Europeana                                                           */
/* ------------------------------------------------------------------ */

/**
 * The Europeana agent entity for Ptolemy returns 487 records, mixing maps,
 * manuscripts, printed editions and later works that merely mention him.
 * We keep a curated subset of 22 records: 13 maps from the Herzog August
 * Library and nine editions from five European libraries. Eighteen of the 22
 * are highlighted in the article gallery.
 */
const SELECTED_IDS = [
  /* Maps from the 1482 Rome Geography (Herzog August Library), plus one 1597 plate */
  '/168/item_3LGOQ3BBMFBEX7XA6P2WMREP3W7JRC5G',
  '/168/item_CFN7KAOZCMNFWRNORS2JSNCFDBGDDKG3',
  '/168/item_4VRLZRXEEAP7YLR4LUPKUOMO6WJJF6H2',
  '/168/item_DNVP7TKABXDSXACRRY46QTNOSYGHFESU',
  '/168/item_KMURUWQLI67ZUKU5Y34ZYMIYKFFHUDLV',
  '/168/item_KTVJMY6DEV5SSB73SOMTAZODNPBKXRP2',
  '/168/item_QQNKQTBJ5U75Y72CK4UEGC66ICYJTP6O',
  '/168/item_ZRPOPG2CGLUA6OT333BMUGRCBINIPPA5',
  '/168/item_YGF3JGUUG25Q4PZJYCQFLIBZTBZLOGSJ',
  '/168/item_27Y6NRCFSZUFKKRPW47AFI7QQLL7HKT5',
  '/168/item_CFOFSBM2P4PU4P6TOUNYAW3ZGUWEG2LV',
  '/168/item_NHNAR2XAXCEPCT7OZZV3RVAH5BWXCDGA',
  '/168/item_HGEHOWCINQ3I2SEPW2CBFTZZKZXTGROJ',
  /* Geography editions */
  '/672/item_CMHQG24OA4FT55ORCPT5TNRVUFXZ4BRV',
  '/672/item_XEZCHGMQHTBQHEDCD5I2J3J5GP5Z4O2W',
  '/672/item_LUZK7TE6OFP5GTGNKQ6OHIJMQ2BXVTKM',
  /* Astronomy, astrology and the Analemma */
  '/109/https___hispana_mcu_es_lod_oai_bvpb_mcu_es_406301_ent0',
  '/109/https___hispana_mcu_es_lod_oai_bvpb_mcu_es_488587_ent0',
  '/1321/https___id_kulturpool_at_85288ab9_7545_4187_afb9_b9c4843c14e4_cho',
  '/1488/item_NJOVDRPAW43QNG2YY6SEKRAJNSJJQ54E',
  '/1488/item_PSAB6AMV63LY7NPLS2YPBJE7JPERGZQV',
  '/1488/item_H6NTL2R2IUBDATDGEKDQHFWEQXRFR3KG',
];

const EUROPEANA_HIGHLIGHTS = [
  /* Maps from the Geography */
  {
    id: '/168/item_3LGOQ3BBMFBEX7XA6P2WMREP3W7JRC5G',
    group: 'Maps from the Geography',
    kind: 'Map',
    title: 'Gallia Novella',
    dateLabel: '1482',
    caption:
      'Ptolemy’s map of Gaul — roughly modern France, Belgium and the lands toward the Rhine — from the 1482 Rome edition. Its copperplate engraving and trapezoidal frame are characteristic of the first printed atlases to illustrate the Geography with maps.',
  },
  {
    id: '/168/item_CFN7KAOZCMNFWRNORS2JSNCFDBGDDKG3',
    group: 'Maps from the Geography',
    kind: 'Map',
    title: 'Hispania Novella',
    dateLabel: '1482',
    caption:
      'The Iberian Peninsula as Ptolemy described it, engraved for the same 1482 edition. The coastline and great rivers are recognizable, but the outline and interior distances preserve second-century coordinates rather than modern surveys.',
  },
  {
    id: '/168/item_4VRLZRXEEAP7YLR4LUPKUOMO6WJJF6H2',
    group: 'Maps from the Geography',
    kind: 'Map',
    title: 'Tabula Quinta de Asia',
    dateLabel: '1482',
    caption:
      'The fifth map of Asia, covering the Caucasus, Armenia and the lands between the Black and Caspian Seas. The mixed Latin and Italian title reflects the composite manuscript and translation traditions behind the earliest printed Ptolemies.',
  },
  {
    id: '/168/item_DNVP7TKABXDSXACRRY46QTNOSYGHFESU',
    group: 'Maps from the Geography',
    kind: 'Map',
    title: 'Tabula Quarta di Libya',
    dateLabel: '1482',
    caption:
      'The fourth map of “Libya” — Ptolemy’s name for North Africa west of Egypt. Mountain chains, rivers and interior peoples are plotted from travelers’ reports and earlier geographers, giving the map its dense, speculative interior.',
  },
  {
    id: '/168/item_KMURUWQLI67ZUKU5Y34ZYMIYKFFHUDLV',
    group: 'Maps from the Geography',
    kind: 'Map',
    title: 'Tabula Decima de Europa',
    dateLabel: '1482',
    caption:
      'The tenth of Ptolemy’s European maps, showing the Danube lands, the Balkans and the surrounding seas. Numbered regional maps like this let a reader move between the coordinate tables in Books II–VII and a picture of the known world.',
  },
  {
    id: '/168/item_KTVJMY6DEV5SSB73SOMTAZODNPBKXRP2',
    group: 'Maps from the Geography',
    kind: 'Map',
    title: 'Tabula Sexta de Asia',
    dateLabel: '1482',
    caption:
      'The sixth map of Asia, taking in the Arabian Peninsula, the Persian Gulf and the approaches to the Indian Ocean. Ptolemy’s Geography famously closes that ocean with a southern land bridge, a conjecture that shaped European world maps for centuries.',
  },
  {
    id: '/168/item_QQNKQTBJ5U75Y72CK4UEGC66ICYJTP6O',
    group: 'Maps from the Geography',
    kind: 'Map',
    title: 'Tabula Septima de Europa',
    dateLabel: '1482',
    caption:
      'The seventh map of Europe, engraved as a double-page spread with a graduated frame and closely packed coastal names. Like its companions, it translates Ptolemy’s lists of latitudes and longitudes into a connected visual atlas.',
  },
  {
    id: '/168/item_ZRPOPG2CGLUA6OT333BMUGRCBINIPPA5',
    group: 'Maps from the Geography',
    kind: 'Map',
    title: 'Tabula Nona d’Europa',
    dateLabel: '1482',
    caption:
      'The ninth map of Europe from the 1482 edition, centred on the eastern Mediterranean and the lands beyond the Aegean. The graticule, mountain ranges and river systems follow the conventions that Renaissance mapmakers learned from Ptolemy.',
  },
  {
    id: '/168/item_YGF3JGUUG25Q4PZJYCQFLIBZTBZLOGSJ',
    group: 'Maps from the Geography',
    kind: 'Map',
    title: 'Tabula di Libya Seconda',
    dateLabel: '1482',
    caption:
      'The second map of Libya, showing the North African coast and its desert interior. The sheet is an early witness to the Ptolemaic picture of Africa that Portuguese and later Atlantic navigators would gradually revise.',
  },
  {
    id: '/168/item_27Y6NRCFSZUFKKRPW47AFI7QQLL7HKT5',
    group: 'Maps from the Geography',
    kind: 'Map',
    title: 'Tabula Tertia d’Asia',
    dateLabel: '1482',
    caption:
      'The third map of Asia, covering Asia Minor and the eastern Aegean. The engraving shows how Ptolemy’s regional tables turned a mass of place names and coordinates into a continuous map that could be read alongside the text.',
  },
  {
    id: '/168/item_CFOFSBM2P4PU4P6TOUNYAW3ZGUWEG2LV',
    group: 'Maps from the Geography',
    kind: 'Map',
    title: 'Quella Italia',
    dateLabel: '1482',
    caption:
      'Italy in the Ptolemaic tradition: the peninsula, Sicily, Sardinia and Corsica, with the Adriatic and Tyrrhenian coasts crowded with ancient names. The Herzog August Library’s copy belongs to its Wagner collection of cartographic prints.',
  },
  {
    id: '/168/item_NHNAR2XAXCEPCT7OZZV3RVAH5BWXCDGA',
    group: 'Maps from the Geography',
    kind: 'Map',
    title: 'Graecia',
    dateLabel: '1597',
    caption:
      'Ptolemy’s Greece and the Aegean, a 1597 copper engraving from the Herzog August Library’s Wagner collection. By the end of the sixteenth century, mapmakers were pairing Ptolemy’s ancient coordinates with newer surveys and place names.',
  },

  /* The Geography in print */
  {
    id: '/672/item_CMHQG24OA4FT55ORCPT5TNRVUFXZ4BRV',
    group: 'The Geography in print',
    kind: 'Treatise',
    title: 'Cosmographia, Ulm 1482',
    dateLabel: '1482',
    caption:
      'Decorated binding of the 1482 Ulm Cosmographia, translated by Jacobus Angelus and edited by Nicolaus Germanus. Printed north of the Alps only a few years after the first Roman edition, it carried Ptolemy’s Geography into the world of woodcut maps and humanist scholarship.',
  },
  {
    id: '/672/item_XEZCHGMQHTBQHEDCD5I2J3J5GP5Z4O2W',
    group: 'The Geography in print',
    kind: 'Treatise',
    title: 'Geographia, Strasbourg 1513',
    dateLabel: '1513',
    caption:
      'Title page of the 1513 Strasbourg edition of the Geography, printed by Johannes Schott. Early sixteenth-century editors collated Greek manuscripts, revised the Latin text and added indexes, turning Ptolemy into a working handbook for Renaissance cosmographers.',
  },

  /* Astronomy, astrology and instruments */
  {
    id: '/1488/item_NJOVDRPAW43QNG2YY6SEKRAJNSJJQ54E',
    group: 'Astronomy, astrology and instruments',
    kind: 'Treatise',
    title: 'Almagestum, Venice 1515',
    dateLabel: '1515',
    caption:
      'Title page of the 1515 Latin Almagest printed in Venice by Peter Liechtenstein. The thirteen books of the Syntaxis Mathematica presented astronomy as a geometrical system capable of predicting planetary positions — the foundation of the subject for more than a millennium.',
  },
  {
    id: '/109/https___hispana_mcu_es_lod_oai_bvpb_mcu_es_406301_ent0',
    group: 'Astronomy, astrology and instruments',
    kind: 'Treatise',
    title: 'Quadripartitum opus, 1484',
    dateLabel: '1484',
    caption:
      'Opening page of the 1484 Venice edition of the Tetrabiblos, known in Latin as the Quadripartitum, printed by Erhard Ratdolt. In four books Ptolemy tried to give astrology a reasoned, natural-philosophical basis, separating its conjectures from the certainties of astronomy.',
  },
  {
    id: '/1488/item_PSAB6AMV63LY7NPLS2YPBJE7JPERGZQV',
    group: 'Astronomy, astrology and instruments',
    kind: 'Treatise',
    title: 'Tetrabiblos, 1553',
    dateLabel: '1553',
    caption:
      'Title page of a 1553 Greek-and-Latin edition of the Tetrabiblos. Its four books on the influence of the stars were studied by physicians, princes and astronomers alike, and the work remained a standard authority on astrology into the early modern period.',
  },
  {
    id: '/109/https___hispana_mcu_es_lod_oai_bvpb_mcu_es_488587_ent0',
    group: 'Astronomy, astrology and instruments',
    kind: 'Treatise',
    title: 'Liber de Analemmate, 1562',
    dateLabel: '1562',
    caption:
      'Title page of Federico Commandino’s 1562 restoration of the Analemma, printed in Rome by Paulus Manutius. The treatise explained how to project circles of the celestial sphere onto a plane, the geometry behind sundials and an astronomical instrument known simply as the analemma.',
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
  const query = `edm_agent:"${EUROPEANA_AGENT}"`;
  const rows = 100;
  const first = await fetchJson(europeanaQuery(apiKey, query, 1, rows), { label: 'Europeana entity page 1' });
  const total = Number(first.totalResults) || 0;
  const raw = [...(first.items ?? [])];
  for (let start = 1 + rows; start <= total; start += rows) {
    await sleep(350);
    const page = await fetchJson(europeanaQuery(apiKey, query, start, rows), {
      label: `Europeana entity page start=${start}`,
    });
    raw.push(...(page.items ?? []));
  }
  const rawById = new Map(raw.map((item) => [item.id, item]));
  const selected = SELECTED_IDS.map((id) => {
    const record = rawById.get(id);
    if (!record) {
      console.warn(`  ! Cached Europeana record not found in entity response: ${id}`);
      return null;
    }
    return normalizeEuropeanaRecord(record);
  }).filter(Boolean);
  const byId = new Map(selected.map((item) => [item.id, item]));

  const highlights = EUROPEANA_HIGHLIGHTS.map((highlight) => {
    const item = byId.get(highlight.id);
    if (!item) {
      console.warn(`  ! Highlight not found in cached selection: ${highlight.title} (${highlight.id})`);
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
    for (const item of selected) {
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
      query,
      totalResults: total,
      entityResults: total,
      entityFetched: raw.length,
      fetched: selected.length,
      highlights: highlights.length,
      generatedAt: new Date().toISOString(),
      note: 'Cached at development time from the Claudius Ptolemy agent entity. Of 487 records, 22 maps and editions were retained and 18 are highlighted. The article and gallery render from this static file; visitors never query the Europeana API.',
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
    all: selected,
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
  P26: 'spouses',
  P40: 'children',
  P1412: 'languages',
  P937: 'workLocations',
  P166: 'awards',
};

/** Wikidata items for Ptolemy's principal works, used as notableWorks. */
const NOTABLE_WORK_IDS = ['Q1194350', 'Q155952', 'Q1879027', 'Q42190733', 'Q48995887', 'Q1723863'];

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
  const precision = Number(value.precision) || 9;
  const year = match[2];
  const month = match[3];
  const day = match[4];
  let iso = year;
  let display = `c. ${Number(year)}`;
  if (precision >= 11) {
    iso = `${year}-${month}-${day}`;
    display = new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    });
  } else if (precision === 10) {
    iso = `${year}-${month}`;
    display = new Date(`${year}-${month}-01T00:00:00Z`).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    });
  }
  return {
    iso,
    display,
    calendar: value.calendarmodel?.endsWith('Q1985786') ? 'Julian' : 'Gregorian',
    precision,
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
  const wikidata = await fetchJson(entityUrl, { label: 'Wikidata Q34943' });
  const entity = wikidata.entities?.[WIKIDATA_QID];
  if (!entity) throw new Error('Wikidata entity Q34943 was not returned');

  const referencedQids = new Set([...NOTABLE_WORK_IDS, ...CROSS_REF_QIDS]);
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

  const place = (property, preferred) => {
    const ids = claimEntityIds(entity, property);
    const qid = ids.find((id) => id === preferred) ?? ids[0];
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
    const summary = await fetchJson('https://en.wikipedia.org/api/rest_v1/page/summary/Ptolemy', {
      label: 'Wikipedia summary',
    });
    const strip = (url) => (url ? url.split('?')[0] : '');
    wikipedia = {
      title: summary.title,
      description: summary.description,
      extract: summary.extract,
      url: summary.content_urls?.desktop?.page ?? 'https://en.wikipedia.org/wiki/Ptolemy',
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

  const crossReferences = [
    {
      name: labels.get('Q6353') ?? 'Gerardus Mercator',
      wikidata: 'Q6353',
      description: descriptions.get('Q6353') ?? '',
      url: 'https://www.wikidata.org/wiki/Q6353',
      relation:
        'Mercator re-engraved Ptolemy’s maps for his 1578 edition of the Geography and measured the older cartography against sixteenth-century discoveries.',
    },
    {
      name: labels.get('Q559411') ?? 'William Smith',
      wikidata: 'Q559411',
      description: descriptions.get('Q559411') ?? '',
      url: 'https://www.wikidata.org/wiki/Q559411',
      relation:
        'Smith’s Dictionary of Greek and Roman Geography (1854–57) relied on Ptolemaic place names and coordinates in its gazetteer of the ancient world.',
    },
  ];

  const label = entity.labels?.en?.value ?? 'Ptolemy';
  const description = entity.descriptions?.en?.value ?? '';

  return {
    meta: {
      source: 'Wikidata (Q34943, with cross-references to Q6353 and Q559411) and Wikipedia REST API',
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
      birthPlace: place('P19', 'Q1302772'),
      deathPlace: place('P20', 'Q87'),
      birthPlaces: entities('P19'),
      deathPlaces: entities('P20'),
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
    crossReferences,
    historicalContext: {
      period: 'Roman Egypt and the Antonine age, c. 100–170 CE',
      summary:
        'Ptolemy worked in Alexandria when Egypt was a province of the Roman Empire and Greek remained the language of scholarship. His synthesis of Greek astronomy, geography and mathematics was produced in a world of Roman roads, Indian Ocean trade and a growing corpus of astronomical observations, and it was later carried into the Islamic world and Latin Europe through translation and print.',
      relatedEvents: [
        'Alexandria as a center of Greek learning under Roman rule',
        'Accumulation of Babylonian and Hellenistic astronomical observations',
        'Roman commerce and travel across the Mediterranean, Red Sea and Indian Ocean',
        'Translation of Greek science into Arabic in the Abbasid period',
        'Recovery of the Geography in Renaissance Florence and its printing with maps',
      ],
    },
    sameAs: [
      `https://www.wikidata.org/wiki/${WIKIDATA_QID}`,
      wikipedia?.url ?? 'https://en.wikipedia.org/wiki/Ptolemy',
      'https://commons.wikimedia.org/wiki/Category:Ptolemy',
      `https://openlibrary.org/authors/${OPEN_LIBRARY_AUTHOR}/Ptolemy`,
    ],
    sitelinks,
  };
}

/* ------------------------------------------------------------------ */
/* Open Library                                                        */
/* ------------------------------------------------------------------ */

const OPEN_LIBRARY_RECOMMENDED = [
  {
    workKey: 'OL12000162W',
    editionKey: 'OL16991610M',
    coverId: 12770997,
    title: 'Ptolemy’s Geography: An Annotated Translation of the Theoretical Chapters',
    authors: ['J. L. Berggren', 'Alexander Jones'],
    year: 2000,
    publisher: 'Princeton University Press',
    place: 'Princeton, NJ',
    category: 'Modern translations & scholarship',
    note: 'The standard English translation of the theoretical chapters of the Geography, with lucid commentary on Ptolemy’s sources, projections and coordinate system. The best place to begin a serious study of the maps.',
  },
  {
    workKey: 'OL158177W',
    editionKey: 'OL371954M',
    coverId: 439414,
    title: 'Ptolemy’s Almagest',
    authors: ['Ptolemy', 'G. J. Toomer (trans.)'],
    year: 1998,
    publisher: 'Princeton University Press',
    place: 'Princeton, NJ',
    isbn13: '9780691002606',
    category: 'Modern translations & scholarship',
    note: 'G. J. Toomer’s translation of the Almagest, first published in 1984 and reissued by Princeton in 1998, is the standard English version. Its notes explain the geometry, observations and mathematical machinery of all thirteen books.',
  },
  {
    workKey: 'OL15011010W',
    editionKey: 'OL7694230M',
    coverId: 414725,
    title: 'Tetrabiblos',
    authors: ['Ptolemy', 'F. E. Robbins (trans.)'],
    year: 1940,
    publisher: 'Harvard University Press',
    place: 'Cambridge, MA',
    isbn13: '9780674994799',
    category: 'Modern translations & scholarship',
    note: 'F. E. Robbins’s Loeb Classical Library translation, with the Greek text facing the English. It remains the most convenient introduction to Ptolemy’s four books on astrology and his attempt to naturalize the art.',
  },
  {
    workKey: 'OL3808311W',
    editionKey: 'OL9084061M',
    coverId: 2277562,
    title: 'Ptolemy: Harmonics',
    authors: ['Ptolemy', 'Jon Solomon (trans.)'],
    year: 2000,
    publisher: 'Brill',
    place: 'Leiden',
    isbn13: '9789004115910',
    category: 'Modern translations & scholarship',
    note: 'Jon Solomon’s translation and commentary on the Harmonics, with the Greek text. It shows a different Ptolemy: a close reader of musical ratios who tested mathematical theory against the evidence of the ear.',
  },
  {
    workKey: 'OL15011015W',
    editionKey: 'OL1131794M',
    coverId: 3891859,
    title: 'Ptolemy’s Theory of Visual Perception',
    authors: ['Ptolemy', 'A. Mark Smith (trans.)'],
    year: 1996,
    publisher: 'American Philosophical Society',
    place: 'Philadelphia',
    category: 'Modern translations & scholarship',
    note: 'A. Mark Smith’s English translation of the Optics with an extensive commentary. It is the standard route into Ptolemy’s geometry of sight, mirrors and refraction, including his famous tables of angles.',
  },
  {
    workKey: 'OL1376903W',
    editionKey: 'OL5188849M',
    coverId: 10203784,
    title: 'A History of Ancient Mathematical Astronomy',
    authors: ['Otto Neugebauer'],
    year: 1975,
    publisher: 'Springer',
    place: 'Berlin',
    category: 'Modern translations & scholarship',
    note: 'Otto Neugebauer’s monumental three-part study remains the deepest technical guide to Greek mathematical astronomy and to Ptolemy’s place within it. Read it alongside the Almagest rather than instead of it.',
  },
  {
    workKey: 'OL15974861W',
    editionKey: 'OL24880008M',
    coverId: 8711800,
    title: 'Ptolemy in Perspective: Use and Criticism of His Work from Antiquity to the Nineteenth Century',
    authors: ['Alexander Jones (ed.)'],
    year: 2010,
    publisher: 'Springer',
    place: 'Dordrecht',
    isbn13: '9789048127870',
    category: 'Modern translations & scholarship',
    note: 'A collection of essays on how Ptolemy was used, attacked and remade from late antiquity to the nineteenth century — especially useful for the afterlife of the Geography and the Almagest.',
  },
  {
    workKey: 'OL6662098W',
    editionKey: 'OL4538076M',
    coverId: null,
    title: 'The Crime of Claudius Ptolemy',
    authors: ['Robert R. Newton'],
    year: 1977,
    publisher: 'Johns Hopkins University Press',
    place: 'Baltimore',
    category: 'Modern translations & scholarship',
    note: 'Robert R. Newton’s polemical case that some observations in the Almagest were fabricated or adapted rather than measured. Historians of science reject its sweeping verdict, but the book remains a useful spur to critical reading of Ptolemy’s data.',
  },
];

const OPEN_LIBRARY_HISTORICAL = [
  {
    workKey: 'OL158184W',
    editionKey: 'OL5964296M',
    coverId: null,
    title: 'Cosmographia',
    authors: ['Ptolemy'],
    year: 1478,
    publisher: 'Arnoldus Buckinck',
    place: 'Rome',
    category: 'Printed Geography & atlases',
    note: 'One of the earliest printed editions of the Geography to carry engraved maps, issued in Rome by Arnoldus Buckinck in 1478. Its copperplates helped establish the 27-map cycle that later editions repeated and revised.',
  },
  {
    workKey: 'OL158180W',
    editionKey: 'OL15401134M',
    coverId: null,
    title: 'Tetrabiblos (Quadripartitum)',
    authors: ['Ptolemy'],
    year: 1484,
    publisher: 'Erhard Ratdolt',
    place: 'Venice',
    category: 'Astronomy, astrology & instruments',
    note: 'First printed edition of the Tetrabiblos, issued in Venice in 1484 by the pioneering astronomical printer Erhard Ratdolt. The text is the Latin Quadripartitum, “the four books” of astrological theory.',
  },
  {
    workKey: 'OL158184W',
    editionKey: 'OL3386077M',
    coverId: 8242243,
    title: 'Claudii Ptholemaei Alexandrini Liber geographiae',
    authors: ['Ptolemy'],
    year: 1511,
    publisher: 'Jacobus Pentius de Leucho',
    place: 'Venice',
    category: 'Printed Geography & atlases',
    note: 'The 1511 Venetian edition of the Geography, printed by Jacobus Pentius de Leucho, with a world map and regional maps. It shows how quickly the newly recovered Greek text was being repackaged for sixteenth-century readers.',
  },
  {
    workKey: 'OL158184W',
    editionKey: 'OL22536341M',
    coverId: null,
    title: 'Geographia',
    authors: ['Ptolemy'],
    year: 1513,
    publisher: 'Johannes Schott',
    place: 'Strasbourg',
    category: 'Printed Geography & atlases',
    note: 'The 1513 Strasbourg edition printed by Johannes Schott, part of the burst of illustrated editions that turned the Geography into a humanist handbook. Its title page is reproduced in the gallery above from the Baden State Library copy.',
  },
  {
    workKey: 'OL158184W',
    editionKey: 'OL3384367M',
    coverId: null,
    title: 'La geografia di Claudio Tolomeo Alessandrino',
    authors: ['Ptolemy'],
    year: 1561,
    publisher: 'Vincenzo Valgrisi',
    place: 'Venice',
    category: 'Printed Geography & atlases',
    note: 'A 1561 Italian translation printed in Venice by Vincenzo Valgrisi. Vernacular editions like this carried Ptolemy’s geography to readers beyond the Latin universities, though “ancient” and “modern” maps were increasingly printed side by side.',
  },
  {
    workKey: 'OL13168183W',
    editionKey: 'OL18994294M',
    coverId: null,
    title: 'Liber de analemmate',
    authors: ['Ptolemy', 'Federico Commandino (ed.)'],
    year: 1562,
    publisher: 'Paulus Manutius',
    place: 'Rome',
    category: 'Astronomy, astrology & instruments',
    note: 'Federico Commandino’s 1562 restoration and commentary on the Analemma, printed in Rome by Paulus Manutius. It recovered Ptolemy’s geometrical method for projecting celestial circles and designing sundials.',
  },
  {
    workKey: 'OL158146W',
    editionKey: 'OL19037273M',
    coverId: null,
    title: 'Klaudiou Ptolemaiou Harmonikōn biblia 3',
    authors: ['Ptolemy'],
    year: 1682,
    publisher: 'Sheldonian Theatre',
    place: 'Oxford',
    category: 'Music & harmonics',
    note: 'The 1682 Oxford edition of the Harmonics, printed in Greek at the Sheldonian Theatre. Ptolemy’s three books on musical ratios and tuning remained a reference point for mathematicians and music theorists into the Enlightenment.',
  },
  {
    workKey: 'OL12857240W',
    editionKey: 'OL19799686M',
    coverId: null,
    title: 'Syntaxis mathematica',
    authors: ['Ptolemy', 'J. L. Heiberg (ed.)'],
    year: 1898,
    publisher: 'B. G. Teubner',
    place: 'Leipzig',
    category: 'Greek & critical editions',
    note: 'Johan Ludvig Heiberg’s critical Greek edition of the Almagest, published by Teubner in 1898. It replaced earlier texts and remains a foundation of modern Ptolemaic scholarship.',
  },
  {
    workKey: 'OL158171W',
    editionKey: 'OL6571447M',
    coverId: 5748153,
    title: 'Des Claudius Ptolemäus Handbuch der Astronomie',
    authors: ['Ptolemy', 'Karl Manitius (trans.)'],
    year: 1912,
    publisher: 'B. G. Teubner',
    place: 'Leipzig',
    category: 'Translations',
    note: 'Karl Manitius’s two-volume German translation of the Almagest (1912–13) made Ptolemy’s astronomy accessible to modern readers and is still cited by historians of science.',
  },
  {
    workKey: 'OL15010995W',
    editionKey: 'OL16614603M',
    coverId: null,
    title: 'Geography of Claudius Ptolemy',
    authors: ['Ptolemy', 'Edward Luther Stevenson (trans.)'],
    year: 1932,
    publisher: 'New York Public Library',
    place: 'New York',
    category: 'Translations',
    note: 'Edward Luther Stevenson’s 1932 translation, published by the New York Public Library, made the full Geography available in English and remained a standard English version for decades.',
  },
  {
    workKey: 'OL15010966W',
    editionKey: 'OL5544567M',
    coverId: 14871747,
    title: 'The Arabic Version of Ptolemy’s Planetary Hypotheses',
    authors: ['Ptolemy', 'Bernard R. Goldstein (ed.)'],
    year: 1967,
    publisher: 'American Philosophical Society',
    place: 'Philadelphia',
    category: 'Arabic & medieval transmission',
    note: 'Bernard R. Goldstein’s edition and translation of the Arabic Planetary Hypotheses opened a crucial witness to Ptolemy’s physical cosmology: his system of nested spheres and planetary distances.',
  },
  {
    workKey: 'OL158149W',
    editionKey: 'OL2191165M',
    coverId: 4886619,
    title: 'L’Optique de Claude Ptolémée',
    authors: ['Ptolemy', 'Albert Lejeune (ed.)'],
    year: 1989,
    publisher: 'E. J. Brill',
    place: 'Leiden',
    category: 'Translations',
    note: 'Albert Lejeune’s edition of the Latin Optics, translated from the Arabic of Eugene of Sicily and first published in 1956, with a revised Brill edition in 1989. It is a principal route into Ptolemy’s geometrical optics and refraction tables.',
  },
];

let openLibraryMode = null;
const openLibraryCache = new Map();

async function detectOpenLibraryMode() {
  if (openLibraryMode) return openLibraryMode;
  try {
    const response = await fetch(`https://openlibrary.org/authors/${OPEN_LIBRARY_AUTHOR}.json`, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(7000),
    });
    openLibraryMode = response.ok ? 'direct' : 'proxy';
  } catch {
    openLibraryMode = 'proxy';
  }
  if (openLibraryMode === 'proxy') {
    console.log('  Open Library direct connection unavailable; using text proxy for the cache refresh.');
  }
  return openLibraryMode;
}

async function fetchOpenLibraryJson(target, label) {
  const key = target;
  if (openLibraryCache.has(key)) return openLibraryCache.get(key);
  const promise = (async () => {
    const mode = await detectOpenLibraryMode();
    const attempts = 3;
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      try {
        if (mode === 'direct') {
          const response = await fetch(`https://openlibrary.org${target}`, {
            headers: { 'User-Agent': UA, Accept: 'application/json' },
            signal: AbortSignal.timeout(15000),
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return await response.json();
        }
        const response = await fetch(`https://r.jina.ai/http://openlibrary.org${target}`, {
          headers: { 'User-Agent': UA },
          signal: AbortSignal.timeout(30000),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const text = await response.text();
        const first = text.indexOf('{');
        const last = text.lastIndexOf('}');
        if (first === -1 || last <= first) throw new Error('Proxy response did not contain JSON');
        return JSON.parse(text.slice(first, last + 1));
      } catch (error) {
        if (attempt === attempts) {
          console.warn(`  ! Open Library metadata unavailable for ${label}: ${error.message}`);
          return null;
        }
        await sleep(attempt * 1000);
      }
    }
    return null;
  })();
  openLibraryCache.set(key, promise);
  return promise;
}

function pickEdition(editions, editionKey) {
  if (editionKey) {
    const match = editions.find((edition) => edition.key === `/books/${editionKey}`);
    if (match) return match;
  }
  return editions[0] ?? null;
}

async function fetchOpenLibraryEntry(entry, kind) {
  const work = await fetchOpenLibraryJson(`/works/${entry.workKey}.json`, `work ${entry.workKey}`);
  const editionData = await fetchOpenLibraryJson(
    `/works/${entry.workKey}/editions.json?limit=50`,
    `editions ${entry.workKey}`,
  );
  const editions = editionData?.entries ?? [];
  const edition = pickEdition(editions, entry.editionKey);

  const editionCovers = (edition?.covers ?? []).find((cover) => Number.isFinite(cover) && cover > 0);
  const fallbackEditionCover = editions
    .flatMap((item) => item.covers ?? [])
    .find((cover) => Number.isFinite(cover) && cover > 0);
  const workCover = (work?.covers ?? []).find((cover) => Number.isFinite(cover) && cover > 0);
  const coverId =
    Object.prototype.hasOwnProperty.call(entry, 'coverId')
      ? entry.coverId
      : editionCovers ?? fallbackEditionCover ?? workCover ?? null;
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
    publisher: entry.publisher ?? edition?.publishers?.[0] ?? null,
    place: entry.place ?? edition?.publish_places?.[0] ?? null,
    isbn13: entry.isbn13 ?? (edition?.isbn_13?.[0] ?? null),
    category: entry.category ?? 'Works by Ptolemy',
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
  await detectOpenLibraryMode();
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

  console.log('\nFetching Europeana records for Claudius Ptolemy (entity 166873)…');
  const europeana = await fetchEuropeana(apiKey);
  console.log(
    `  ${europeana.meta.entityFetched} entity records · ${europeana.meta.fetched} cached records · ${europeana.highlights.length} curated highlights`,
  );

  console.log('\nFetching Wikidata Q34943, Wikipedia summary and Open Library bibliography…');
  const [wikidata, bibliography] = await Promise.all([fetchWikidataAndWikipedia(), fetchOpenLibrary()]);
  console.log(
    `  ${wikidata.person.notableWorks.length} notable works · ${bibliography.recommended.length} recommended books · ${bibliography.historical.length} historical works/editions`,
  );

  await writeJson('claudius-ptolemy-europeana.json', europeana);
  await writeJson('claudius-ptolemy-wikidata.json', wikidata);
  await writeJson('claudius-ptolemy-bibliography.json', bibliography);
  console.log('\nDone. Static blog data refreshed for Claudius Ptolemy.\n');
}

main().catch((error) => {
  console.error(`\nBlog data fetch failed: ${error.message}\n`);
  process.exitCode = 1;
});
