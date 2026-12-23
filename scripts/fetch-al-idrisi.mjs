#!/usr/bin/env node
/**
 * Refresh the cached editorial data for the Al-Idrisi blog article.
 *
 * Sources (all fetched once at development time, never per page visit):
 *   - Europeana Search API  → src/data/blog/al-idrisi-europeana.json
 *   - Wikidata + Wikipedia  → src/data/blog/al-idrisi-wikidata.json
 *   - Open Library          → src/data/blog/al-idrisi-bibliography.json
 *
 * Usage:
 *   npm run fetch:blog:idrisi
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
const EUROPEANA_AGENT = 'http://data.europeana.eu/agent/167421';
const EUROPEANA_ENTITY = '167421-abu-abdullah-muhammad-al-idrisi-al-qurtubi-al-hasani-as-sabti';
const WIKIDATA_QID = 'Q173441';
const CROSS_REF_QIDS = ['Q6353', 'Q559411', 'Q34943'];
const OPEN_LIBRARY_AUTHOR = 'OL149346A';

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
 * The Europeana agent entity for Al-Idrisi returns 32 records, all connected
 * to the geographer: the 1928 Charta Rogeriana, Arabic prints and European
 * editions of Nuzhat al-mushtaq, the 1619 Geographia nubiensis, and editions
 * of his Hispania, Africa and Syria chapters. All 32 are cached; 18 are
 * highlighted in the article gallery.
 */
const SELECTED_IDS = [
  /* Tabula Rogeriana (Charta Rogeriana) */
  '/1493/item_DJDOSLDFTQM7QYU6Y7MBHYB4IHBHQ4UZ',
  '/2024014/1618441',
  /* Nuzhat al-mushtaq: Arabic editions, manuscripts and translations */
  '/1493/item_F32Q5EKLX7KLEBGLJOQERHGKTG2ZBSYT',
  '/9200110/BibliographicResource_1000126603356',
  '/1321/https___id_kulturpool_at_86f67db8_8ee0_4669_be8f_98af2a04cc4e_cho',
  '/1321/https___id_kulturpool_at_d06928f4_cc4a_4f7d_94ec_f4df82801028_cho',
  '/368/item_YXBMGDTV27XSW2E4NIXCEZ34PCLKEJW2',
  '/1488/item_JKVRZLAEHHE3RCFIBBTSDCNGI3EWYZ5U',
  '/1493/item_3ZJKN4DV6M2ZIHNR35BCFIIWPRAIZTH3',
  '/368/item_VVYT7J3IREPVBT6Y2QZOU2IGWVOGSFON',
  /* Geographia nubiensis */
  '/368/item_TIUOCHK5Q26DSQW6RVRLLAQMVH6HD4GF',
  '/1321/https___id_kulturpool_at_84b74630_d83f_4a14_8729_2d7f11b1eab4_cho',
  /* Hispania and al-Andalus */
  '/1493/item_4PFQVVGJRCWCMJZNZE33O3CJZMW2IXFN',
  '/1493/item_4POVCBJYVS4Y6HL2NRZ3QX5QC6HXBU5O',
  '/368/item_SJVIVPIICTMMRIJHHJVCWPSVUT6G2ZXE',
  '/1488/item_G7VM4K36HLREJG35GEMC2LHESOBKYQHB',
  '/2022717/bnesearch_detalle_bdh0000000857',
  '/2022717/bnesearch_detalle_bdh0000203191',
  '/1321/https___id_kulturpool_at_c5d6f02d_1f81_46c7_9c38_179307eda0e2_cho',
  '/1321/https___id_kulturpool_at_83a5c747_24b2_43ac_8823_6da36dd0c5ec_cho',
  '/9200110/BibliographicResource_1000126620035',
  '/9200110/BibliographicResource_1000126620034',
  '/9200110/BibliographicResource_1000126599978',
  '/9200143/BibliographicResource_2000069300851',
  /* Africa, Syria and related studies */
  '/9200143/BibliographicResource_2000069507747',
  '/1488/item_KC326NG564OYLUTCPVJYKYG4OAON46LC',
  '/1493/item_5L5BFLBH5FZQA3OVA3CNBGYOVFY6WJTF',
  '/9200143/BibliographicResource_2000069507448',
  '/1321/https___id_kulturpool_at_e673bfbd_785d_4a7e_879d_0c2cbf1c10df_cho',
  '/9200143/BibliographicResource_2000069288342',
  '/1493/item_CWPZLLDKRJQI3HGYKAWKUZWECR4BL2OM',
  '/1321/https___id_kulturpool_at_51b13c5a_bdd2_48c5_91bc_b35e404e4e3d_cho',
];

const EUROPEANA_HIGHLIGHTS = [
  /* The Tabula Rogeriana */
  {
    id: '/1493/item_DJDOSLDFTQM7QYU6Y7MBHYB4IHBHQ4UZ',
    group: 'The Tabula Rogeriana',
    kind: 'Map',
    title: 'Weltkarte des Idrisi, 1928',
    dateLabel: '1928',
    caption:
      'Konrad Miller’s 1928 facsimile and Latin transliteration of al-Idrisi’s 1154 world map, published as Charta Rogeriana. North is at the bottom, as in the original, and the Bavarian State Library digitized the whole sheet.',
  },
  {
    id: '/2024014/1618441',
    group: 'The Tabula Rogeriana',
    kind: 'Map',
    title: 'Charta Rogeriana',
    dateLabel: '1928',
    caption:
      'A 1928 reproduction of the Charta Rogeriana held in a Czech map collection, catalogued as a colour map measuring 85 × 193 cm. It shows the world map in its original, south-up orientation, with the known world stretching across Asia, Europe and Africa.',
  },

  /* Nuzhat al-mushtaq */
  {
    id: '/1493/item_F32Q5EKLX7KLEBGLJOQERHGKTG2ZBSYT',
    group: 'Nuzhat al-mushtāq: the Book of Roger',
    kind: 'Treatise',
    title: 'Kitāb Nuzhat al-muštāq, 1592',
    dateLabel: '1592',
    caption:
      'The 1592 Rome edition of the Nuzhat al-muštāq, printed in Arabic type at the Typographia Medicea. It made al-Idrisi’s geography available to European scholars in the original Arabic more than four centuries after it was written.',
  },
  {
    id: '/9200110/BibliographicResource_1000126603356',
    group: 'Nuzhat al-mushtāq: the Book of Roger',
    kind: 'Treatise',
    title: 'Kitāb Nuzhat al-muštāq, 1592',
    dateLabel: '1592',
    caption:
      'Another copy of the 1592 Arabic edition, digitized from the Complutense University of Madrid. The book’s seven climes and their regional subdivisions are the organizing frame of al-Idrisi’s geography.',
  },
  {
    id: '/1321/https___id_kulturpool_at_86f67db8_8ee0_4669_be8f_98af2a04cc4e_cho',
    group: 'Nuzhat al-mushtāq: the Book of Roger',
    kind: 'Manuscript',
    title: 'Kitāb Nuzhat al-muštāq, vol. 1',
    dateLabel: '1592',
    caption:
      'Volume one of a copy of the Nuzhat al-muštāq held by the Austrian National Library. Its catalogue dates the printing to 1592 and describes it as the first of two exemplars.',
  },
  {
    id: '/368/item_YXBMGDTV27XSW2E4NIXCEZ34PCLKEJW2',
    group: 'Nuzhat al-mushtāq: the Book of Roger',
    kind: 'Translation',
    title: 'Géographie d’Édrisi, vol. 1 (1836)',
    dateLabel: '1836',
    caption:
      'The first volume of P. Amédée Jaubert’s French translation, published in Paris in 1836. Jaubert’s two-volume Géographie d’Édrisi remained the standard European rendering of the Book of Roger for more than a century.',
  },
  {
    id: '/1488/item_JKVRZLAEHHE3RCFIBBTSDCNGI3EWYZ5U',
    group: 'Nuzhat al-mushtāq: the Book of Roger',
    kind: 'Translation',
    title: 'Géographie d’Édrisi, vol. 2 (1840)',
    dateLabel: '1840',
    caption:
      'The second volume of Jaubert’s translation, published in 1840, completing the journey through al-Idrisi’s seven climes. Like volume one it was printed in Paris by the Imprimerie Royale.',
  },

  /* Geographia nubiensis */
  {
    id: '/368/item_TIUOCHK5Q26DSQW6RVRLLAQMVH6HD4GF',
    group: 'Geographia nubiensis',
    kind: 'Treatise',
    title: 'Geographia nubiensis, Paris 1619',
    dateLabel: '1619',
    caption:
      'Title page of the 1619 Paris edition of the Geographia nubiensis, the Latin translation by Gabriel Sionita and Joannes Hesronita. For two centuries European readers knew al-Idrisi chiefly under the mistaken nickname “the Nubian geographer.”',
  },
  {
    id: '/1321/https___id_kulturpool_at_84b74630_d83f_4a14_8729_2d7f11b1eab4_cho',
    group: 'Geographia nubiensis',
    kind: 'Treatise',
    title: 'Geographia Nubiensis, 1619',
    dateLabel: '1619',
    caption:
      'The Austrian National Library’s copy of the same 1619 Latin translation, printed by Hieronymus Blageart in Paris. Its long title promises an exact description of Asia and Africa drawn from Arabic sources.',
  },

  /* Hispania and al-Andalus */
  {
    id: '/1493/item_4PFQVVGJRCWCMJZNZE33O3CJZMW2IXFN',
    group: 'Hispania and al-Andalus',
    kind: 'Treatise',
    title: 'Edrisii Hispaniae pars I (1802)',
    dateLabel: '1802',
    caption:
      'The first part of a three-volume edition of al-Idrisi’s description of Spain, printed in Latin and digitized by the Bavarian State Library. It collects the sections of the Book of Roger devoted to the Iberian Peninsula.',
  },
  {
    id: '/1493/item_4POVCBJYVS4Y6HL2NRZ3QX5QC6HXBU5O',
    group: 'Hispania and al-Andalus',
    kind: 'Treatise',
    title: 'Edrisii Hispaniae pars II (1803)',
    dateLabel: '1803',
    caption:
      'Part two of the same Spanish volume, issued in 1803. These extracts gave European readers a detailed picture of al-Andalus’s towns, rivers and roads in the twelfth century.',
  },
  {
    id: '/368/item_SJVIVPIICTMMRIJHHJVCWPSVUT6G2ZXE',
    group: 'Hispania and al-Andalus',
    kind: 'Treatise',
    title: 'Edrisii Hispaniae pars III (1818)',
    dateLabel: '1818',
    caption:
      'The third part, published in 1818, completes the Hispania extracts. The series appeared across two decades, a sign of the steady scholarly interest in al-Idrisi’s account of the peninsula.',
  },
  {
    id: '/2022717/bnesearch_detalle_bdh0000000857',
    group: 'Hispania and al-Andalus',
    kind: 'Translation',
    title: 'Dikr al-Andalus (1799)',
    dateLabel: '1799',
    caption:
      'Dikr al-Andalus, the Spanish translation of al-Idrisi’s description of Spain by José Antonio Conde, published in Madrid in 1799. Its title names the author “Xerif Aledris, conocido por el Nubiense.”',
  },
  {
    id: '/2022717/bnesearch_detalle_bdh0000203191',
    group: 'Hispania and al-Andalus',
    kind: 'Translation',
    title: 'La geografía de España del Edrisí (1881)',
    dateLabel: '1881',
    caption:
      'A later Spanish edition of the Geography of Spain, published in 1881 and digitized by the National Library of Spain. By then al-Idrisi’s account of al-Andalus had become a foundational source for Spanish medieval history.',
  },

  /* Africa, Syria and the wider world */
  {
    id: '/9200143/BibliographicResource_2000069507747',
    group: 'Africa, Syria and the wider world',
    kind: 'Treatise',
    title: 'Edrisii Africa, 1796',
    dateLabel: '1796',
    caption:
      'Edrisii Africa, the Latin edition of al-Idrisi’s African chapters prepared by Johann Melchior Hartmann and printed in Göttingen in 1796. It was one of the first attempts to present the Book of Roger’s African geography to a scholarly public.',
  },
  {
    id: '/1493/item_5L5BFLBH5FZQA3OVA3CNBGYOVFY6WJTF',
    group: 'Africa, Syria and the wider world',
    kind: 'Treatise',
    title: 'Syria descripta, 1828',
    dateLabel: '1828',
    caption:
      'Syria descripta a Scherifo El-Edrisio, edited by Ernst Friedrich Karl Rosenmüller in 1828. It pairs al-Idrisi’s description of Syria with a geographical lexicon by the fifteenth-century scholar Khalil al-Zahiri.',
  },
  {
    id: '/9200143/BibliographicResource_2000069288342',
    group: 'Africa, Syria and the wider world',
    kind: 'Treatise',
    title: 'Description de l’Afrique et de l’Espagne (1866)',
    dateLabel: '1866',
    caption:
      'The 1866 edition of al-Idrisi’s descriptions of Africa and Spain by Reinhart Dozy and Michael Jan de Goeje, published by Brill in Leiden. It remains a benchmark for the critical study of the Book of Roger.',
  },
  {
    id: '/368/item_VVYT7J3IREPVBT6Y2QZOU2IGWVOGSFON',
    group: 'Africa, Syria and the wider world',
    kind: 'Treatise',
    title: 'De geographia universali, 1592',
    dateLabel: '1592',
    caption:
      'A 1592 collection of geographical texts that includes al-Idrisi’s Kitāb Nuzhat al-muštāq under the Latin title De geographia universali. Bound with other works, it shows how the Book of Roger circulated alongside classical and Renaissance cosmographies.',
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
      note: `Cached at development time from the Al-Idrisi agent entity. All ${selected.length} records — the 1928 Charta Rogeriana, printed editions, translations and studies — were retained, and ${highlights.length} are highlighted. The article and gallery render from this static file; visitors never query the Europeana API.`,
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

/** Wikidata items for Al-Idrisi's principal works, used as notableWorks. */
const NOTABLE_WORK_IDS = ['Q1089336', 'Q42191879'];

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
  const wikidata = await fetchJson(entityUrl, { label: 'Wikidata Q173441' });
  const entity = wikidata.entities?.[WIKIDATA_QID];
  if (!entity) throw new Error('Wikidata entity Q173441 was not returned');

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
    const summary = await fetchJson('https://en.wikipedia.org/api/rest_v1/page/summary/Muhammad_al-Idrisi', {
      label: 'Wikipedia summary',
    });
    const strip = (url) => (url ? url.split('?')[0] : '');
    wikipedia = {
      title: summary.title,
      description: summary.description,
      extract: summary.extract,
      url: summary.content_urls?.desktop?.page ?? 'https://en.wikipedia.org/wiki/Muhammad_al-Idrisi',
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
        'Mercator’s 1578 edition of Ptolemy and his own world maps belong to the Latin mapmaking tradition that al-Idrisi’s Tabula Rogeriana had already challenged by refusing to close the Indian Ocean.',
    },
    {
      name: labels.get('Q559411') ?? 'William Smith',
      wikidata: 'Q559411',
      description: descriptions.get('Q559411') ?? '',
      url: 'https://www.wikidata.org/wiki/Q559411',
      relation:
        'Smith’s Dictionary of Greek and Roman Geography (1854–57) continued the Western gazetteer tradition whose medieval Arabic practitioners included al-Idrisi.',
    },
    {
      name: labels.get('Q34943') ?? 'Claudius Ptolemy',
      wikidata: 'Q34943',
      description: descriptions.get('Q34943') ?? '',
      url: 'https://www.wikidata.org/wiki/Q34943',
      relation:
        'Al-Idrisi’s Geography inherited Ptolemy’s seven climes and coordinate framework, while replacing the closed Indian Ocean of the ancient Geography with a navigable sea open to the east.',
    },
  ];

  const label = entity.labels?.en?.value ?? 'Al-Idrisi';
  const description = entity.descriptions?.en?.value ?? '';

  return {
    meta: {
      source: 'Wikidata (Q173441, with cross-references to Q6353, Q559411 and Q34943) and Wikipedia REST API',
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
      birthPlace: place('P19', 'Q5823'),
      deathPlace: place('P20', 'Q4951156'),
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
      period: 'Almoravid al-Andalus and Norman Sicily, c. 1100–1165',
      summary:
        'Al-Idrisi was born in Ceuta and educated in Córdoba during the Almoravid period, when Arabic geography, astronomy and travel writing flourished across the western Mediterranean. He entered the court of Roger II of Sicily at Palermo, a Norman kingdom whose Muslim, Greek, Latin and Jewish subjects made it an unusual crossroads of knowledge. Around 1138 Roger commissioned a geographical survey of the world, and al-Idrisi spent roughly fifteen years assembling oral reports, written itineraries and earlier maps into the Tabula Rogeriana and the Book of Roger.',
      relatedEvents: [
        'Rise of the Almoravid dynasty in North Africa and al-Andalus',
        'Norman conquest of Sicily and Roger II’s coronation as king in 1130',
        'Palermo as a multilingual crossroads of Arabic, Greek, Latin and Jewish learning',
        'European and Maghrebi trade and pilgrimage routes across the Mediterranean',
        'Printing of the Arabic Nuzhat al-mushtaq in Rome in 1592 and its Latin translation in 1619',
      ],
    },
    sameAs: [
      `https://www.wikidata.org/wiki/${WIKIDATA_QID}`,
      wikipedia?.url ?? 'https://en.wikipedia.org/wiki/Muhammad_al-Idrisi',
      'https://commons.wikimedia.org/wiki/Category:Al-Idrisi',
      `https://openlibrary.org/authors/${OPEN_LIBRARY_AUTHOR}/al-Idrisi`,
    ],
    sitelinks,
  };
}

/* ------------------------------------------------------------------ */
/* Open Library                                                        */
/* ------------------------------------------------------------------ */

const OPEN_LIBRARY_RECOMMENDED = [
  {
    workKey: 'OL8975356W',
    editionKey: 'OL8841983M',
    coverId: 971522,
    title: 'La Première Géographie de l’Occident',
    authors: ['Al-Idrisi', 'Henri Bresc', 'Annliese Nef (eds.)'],
    year: 1999,
    publisher: 'Flammarion',
    place: 'Paris',
    isbn13: '9782080710697',
    category: 'Modern translations & scholarship',
    note: 'A modern French presentation of al-Idrisi’s geography of the Occident, with an introduction and notes by Henri Bresc and Annliese Nef. It is a convenient starting point for readers of French who want the Mediterranean and European chapters in context.',
  },
  {
    workKey: 'OL2472963W',
    editionKey: 'OL30863123M',
    coverId: 12405234,
    title: 'Description de l’Afrique et de l’Espagne',
    authors: ['Al-Idrisi', 'Reinhart Dozy', 'Michael Jan de Goeje (eds.)'],
    year: 2015,
    publisher: 'Brill',
    place: 'Leiden',
    isbn13: '9789004293366',
    category: 'Modern editions & translations',
    note: 'The Brill reprint of Dozy and de Goeje’s edition of the Arabic text with French translation, first published in 1866. Their critical handling of the African and Spanish sections made the Book of Roger a working source for modern medievalists.',
  },
  {
    workKey: 'OL40963694W',
    editionKey: 'OL55661938M',
    coverId: null,
    title: 'La Sicilia e il Mediterraneo nel Libro di Ruggero',
    authors: ['Al-Idrisi'],
    year: 2013,
    publisher: 'AccadeinSicilia libri',
    place: 'Modica',
    isbn13: '9788890854811',
    category: 'Modern studies',
    note: 'An Italian collection centred on al-Idrisi’s Sicily and the Mediterranean as described in the Book of Roger, the region al-Idrisi knew best as a court geographer in Palermo.',
  },
  {
    workKey: 'OL13252094W',
    editionKey: 'OL20895638M',
    coverId: null,
    title: 'Geografía de España',
    authors: ['Al-Idrisi'],
    year: 1974,
    publisher: null,
    place: 'Valencia',
    category: 'Spanish editions & studies',
    note: 'A Spanish edition of al-Idrisi’s geography of Spain, issued in Valencia in 1974. It gathers the Andalusian sections that historians still mine for the topography of towns, rivers and routes.',
  },
  {
    workKey: 'OL17964751W',
    editionKey: 'OL1491671M',
    coverId: 9943678,
    title: 'Los Caminos de Al-Andalus en el Siglo XII',
    authors: ['Al-Idrisi'],
    year: 1989,
    publisher: 'Consejo Superior de Investigaciones Científicas',
    place: 'Madrid',
    category: 'Modern studies',
    note: 'A study of the roads and routes of twelfth-century al-Andalus from the CSIC, using al-Idrisi’s descriptions to reconstruct the geography of travel across the peninsula.',
  },
  {
    workKey: 'OL2472968W',
    editionKey: 'OL49856503M',
    coverId: null,
    title: 'India and the Neighbouring Territories',
    authors: ['Al-Idrisi', 'S. Maqbul Ahmad (trans.)'],
    year: 1960,
    publisher: 'E. J. Brill',
    place: 'Leiden',
    category: 'Modern translations & scholarship',
    note: 'S. Maqbul Ahmad’s English translation of the sections of the Nuzhat al-mushtaq on India and its neighbours, published by Brill in 1960. It remains a standard route into al-Idrisi’s Asian geography.',
  },
  {
    workKey: 'OL3446313W',
    editionKey: 'OL16373292M',
    coverId: null,
    title: 'al-Sharīf al-Idrīsī',
    authors: ['Ibrāhīm Khūrī'],
    year: 2000,
    publisher: 'Markaz Zāyid lil-Turāth wa-al-Tārīkh',
    place: 'al-ʻAyn',
    category: 'Biography & studies',
    note: 'An Arabic biography and study of al-Idrisi published in the United Arab Emirates in 2000, covering his family background, education and career at the Norman court.',
  },
  {
    workKey: 'OL39340184W',
    editionKey: null,
    coverId: null,
    title: 'Aš-Šarīf al-Idrīsī (d. c. 560/1165)',
    authors: ['E. Neubauer', 'Carl Ehrig-Eggert', 'Fuat Sezgin (eds.)'],
    year: 2009,
    publisher: null,
    place: null,
    category: 'Biography & studies',
    note: 'A volume of collected studies and texts on al-Idrisi in the Publications of the Institute for the History of Arabic-Islamic Science, useful for the scholarly reception of his work in both the Islamic and European traditions.',
  },
];

const OPEN_LIBRARY_HISTORICAL = [
  {
    workKey: 'OL17036943W',
    editionKey: 'OL25606522M',
    coverId: 9857357,
    title: 'Kitāb Nuzhat al-muštāq fī ikhtirāq al-āfāq',
    authors: ['Al-Idrisi'],
    year: 1592,
    publisher: 'Typographia Medicea',
    place: 'Rome',
    category: 'Printed editions & early translations',
    note: 'The editio princeps of the Book of Roger in Arabic, printed in Rome in 1592 at the Typographia Medicea. Its Arabic type and page layout introduced al-Idrisi’s full text to early modern Orientalists.',
  },
  {
    workKey: 'OL32428380W',
    editionKey: 'OL44204311M',
    coverId: null,
    title: 'Geographia nubiensis',
    authors: ['Al-Idrisi', 'Gabriel Sionita', 'Joannes Hesronita (trans.)'],
    year: 1619,
    publisher: 'Hieronymus Blageart',
    place: 'Paris',
    category: 'Printed editions & early translations',
    note: 'The first complete Latin translation, printed in Paris in 1619 by Gabriel Sionita and Joannes Hesronita. Its title helped brand al-Idrisi for centuries as the “Nubian geographer.”',
  },
  {
    workKey: 'OL2472974W',
    editionKey: 'OL17939422M',
    coverId: 5977782,
    title: 'Edrisii Africa',
    authors: ['Al-Idrisi', 'Johann Melchior Hartmann (ed.)'],
    year: 1796,
    publisher: 'J. C. Dieterich',
    place: 'Göttingen',
    category: 'Printed editions & early translations',
    note: 'A Latin edition of al-Idrisi’s African chapters, prepared by Johann Melchior Hartmann and printed in Göttingen in 1796. It reflects the Enlightenment appetite for Arabic geographical sources on Africa.',
  },
  {
    workKey: 'OL37338798W',
    editionKey: null,
    coverId: null,
    title: 'Descripción de España de Xerif Aledris',
    authors: ['Al-Idrisi', 'José Antonio Conde (trans.)'],
    year: 1799,
    publisher: 'Imprenta Real',
    place: 'Madrid',
    category: 'Spanish editions & early translations',
    note: 'José Antonio Conde’s Spanish translation of al-Idrisi’s description of Spain, published in Madrid in 1799. It gave Spanish historians their first full view of the Book of Roger’s Andalusian chapters.',
  },
  {
    workKey: 'OL32430950W',
    editionKey: null,
    coverId: null,
    title: 'Géographie d’Édrisi',
    authors: ['Al-Idrisi', 'P. Amédée Jaubert (trans.)'],
    year: 1836,
    editionYear: 1840,
    publisher: 'Imprimerie Royale',
    place: 'Paris',
    category: 'Printed editions & early translations',
    note: 'P. Amédée Jaubert’s two-volume French translation of the Book of Roger, published in Paris in 1836–1840. For more than a century it was the version through which most European readers met al-Idrisi.',
  },
  {
    workKey: 'OL2472963W',
    editionKey: 'OL37903313M',
    coverId: null,
    title: 'Description de l’Afrique et de l’Espagne',
    authors: ['Al-Idrisi', 'Reinhart Dozy', 'Michael Jan de Goeje (eds.)'],
    year: 1866,
    publisher: 'E. J. Brill',
    place: 'Leiden',
    category: 'Critical editions',
    note: 'The 1866 Leiden edition by Reinhart Dozy and Michael Jan de Goeje, with the Arabic text and French translation of the African and Spanish sections. It set a new standard for editing the Book of Roger.',
  },
  {
    workKey: 'OL32430933W',
    editionKey: null,
    coverId: null,
    title: 'La geografía de España del Edrisí',
    authors: ['Al-Idrisi'],
    year: 1881,
    publisher: null,
    place: null,
    category: 'Spanish editions & early translations',
    note: 'A Spanish edition of the Geography of Spain issued in 1881, reprinting the Andalusian chapters for a new generation of medieval historians.',
  },
  {
    workKey: 'OL2472970W',
    editionKey: null,
    coverId: null,
    title: 'La géographie d’Édrisi',
    authors: ['Al-Idrisi', 'P. Amédée Jaubert (trans.)'],
    year: 1975,
    publisher: null,
    place: null,
    category: 'Reprints & facsimiles',
    note: 'A late twentieth-century reprint of Jaubert’s French translation, keeping the nineteenth-century text in circulation for modern libraries and researchers.',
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
    category: entry.category ?? 'Works by Al-Idrisi',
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

  console.log('\nFetching Europeana records for Al-Idrisi (entity 167421)…');
  const europeana = await fetchEuropeana(apiKey);
  console.log(
    `  ${europeana.meta.entityFetched} entity records · ${europeana.meta.fetched} cached records · ${europeana.highlights.length} curated highlights`,
  );

  console.log('\nFetching Wikidata Q173441, Wikipedia summary and Open Library bibliography…');
  const [wikidata, bibliography] = await Promise.all([fetchWikidataAndWikipedia(), fetchOpenLibrary()]);
  console.log(
    `  ${wikidata.person.notableWorks.length} notable works · ${bibliography.recommended.length} recommended books · ${bibliography.historical.length} historical works/editions`,
  );

  await writeJson('al-idrisi-europeana.json', europeana);
  await writeJson('al-idrisi-wikidata.json', wikidata);
  await writeJson('al-idrisi-bibliography.json', bibliography);
  console.log('\nDone. Static blog data refreshed for Al-Idrisi.\n');
}

main().catch((error) => {
  console.error(`\nBlog data fetch failed: ${error.message}\n`);
  process.exitCode = 1;
});
