/**
 * Topic clusters, shared helpers and JSON-LD builders for the data-driven
 * blog guides in src/content/blog/.
 *
 * The four earlier long-form biographies (Mercator, William Smith, Ptolemy,
 * Al-Idrisi) live in src/pages/blog/*.astro and src/lib/blog*.ts; they are
 * folded into the same card index here so the blog index, topic hubs and
 * "related reading" lists can link to every essay in one place.
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import type { BlogClusterId } from '../content.config';
import { SITE } from '../config/site';
import type { BlogPostMeta, FaqItem, TocEntry } from '../types/blog';
import { absoluteUrl } from './seo';
import { mercatorPost } from './blog';
import { smithPost } from './blog-william-smith';
import { ptolemyPost } from './blog-claudius-ptolemy';
import { alIdrisiPost } from './blog-al-idrisi';

export type BlogEntry = CollectionEntry<'blog'>;

/* ------------------------------------------------------------------ */
/* URLs                                                                */
/* ------------------------------------------------------------------ */

export function postPath(slug: string): string {
  return `/blog/${slug}/`;
}

export function hubPath(clusterSlug: string): string {
  return `/blog/topics/${clusterSlug}/`;
}

/* ------------------------------------------------------------------ */
/* Topic clusters (pillar pages at /blog/topics/<slug>/)               */
/* ------------------------------------------------------------------ */

export interface BlogCluster {
  id: BlogClusterId;
  /** URL segment of the hub page. */
  slug: string;
  /** Display name, e.g. "Railway & Route Maps". */
  name: string;
  /** Short label for chips and breadcrumbs. */
  shortName: string;
  /** Archive collection this cluster feeds. */
  collectionSlug: string;
  /** SEO / Open Graph title for the hub. */
  seoTitle: string;
  /** Meta description (roughly 140–160 characters). */
  description: string;
  /** On-page H1. */
  headline: string;
  /** Standfirst under the hub H1. */
  dek: string;
  intro: string[];
  highlights: string[];
  faq: FaqItem[];
  about: Array<{ name: string; sameAs?: string }>;
  relatedClusters: BlogClusterId[];
  /** Slug of the article whose OG image is reused for the hub page. */
  heroPostSlug: string;
}

export const blogClusters: BlogCluster[] = [
  {
    id: 'railway-route-maps',
    slug: 'railway-route-maps',
    name: 'Railway & Route Maps',
    shortName: 'Railway maps',
    collectionSlug: 'railway-route-maps',
    seoTitle: 'Railway & Route Maps: History, Reading Guides and Collecting',
    description:
      'Guides to railway and route maps: how the iron road changed cartography, how to read strip maps, network maps and timetables, and how to collect them.',
    headline: 'Railway & Route Maps',
    dek: 'From stagecoach strip maps to Beck’s circuit diagram: how the railway age invented a new way of drawing the world — and how to read, identify and collect its maps.',
    intro: [
      'Railways did more than shrink distance; they changed what a map had to do. A stagecoach traveller wanted a road, a posting stage and a mile figure. A railway passenger wanted a line, a station, a departure time and a fare — and, above all, a network that could be grasped at a glance. The result, worked out between the 1830s and the 1930s, was a family of maps that look like nothing else in cartography: linear route maps stitched into guidebooks, dense national network maps, engineering junction diagrams and, eventually, the pure schematic that Harry Beck drew for London Underground.',
      'The four guides in this hub follow that story from every useful angle. Start with the history, learn to read the different formats, go deep into the atlases and junction diagrams that railway companies and clearing houses produced, and finish with practical advice on collecting and caring for railway and route maps. Each guide draws on examples held in the <a href="/collections/railway-route-maps/">Railway & Route Maps collection</a> of the archive, from a 1848 German post-and-railway map to early twentieth-century city plans.',
    ],
    highlights: [
      'How railway mapping grew out of stagecoach, post-road and canal maps',
      'Strip maps, network maps, timetables and schematic diagrams explained',
      'Railway atlases, official guides and Railway Clearing House junction diagrams',
      'What to look for, what to avoid and how to care for a collection',
    ],
    faq: [
      {
        id: 'faq-what-is-a-railway-map',
        question: 'What is a railway map?',
        answer:
          'A railway map is any map made to show a rail network and how to use it. The main types are geographic network maps (lines drawn over real terrain), strip or linear maps (the route unrolled as a band, as in early railway guides), timetable maps (tables and diagrams arranged by service), engineering junction diagrams (schematic plans of how lines connect), and schematic transit maps such as Harry Beck’s 1933 London Underground diagram, which ignore geography in favour of clarity.',
      },
      {
        id: 'faq-when-did-railway-maps-appear',
        question: 'When did the first railway maps appear?',
        answer:
          'Railway maps appeared with the first public railways in the 1820s and 1830s. The Liverpool and Manchester Railway of 1830 was quickly followed by route maps and guidebooks, and George Bradshaw’s railway guides from 1841 made timetables and route maps a mass-market format. The railway mania of the 1840s in Britain produced the first dense national network maps, while German states, France, Belgium and North America developed their own railway cartography in the same decades.',
      },
      {
        id: 'faq-strip-map-vs-schematic',
        question: 'What is the difference between a strip map and a schematic map?',
        answer:
          'A strip map shows a route as a continuous band, with distances, stations and landmarks in the order the traveller meets them; John Ogilby’s 1675 road strips are the classic example, and railway companies adapted the idea for guidebooks. A schematic map abandons geography altogether: lines are straightened to horizontal, vertical and 45-degree angles and stations are spaced evenly. Beck’s London Underground map of 1933 is the model for the second approach.',
      },
      {
        id: 'faq-are-vintage-railway-maps-valuable',
        question: 'Are old railway maps valuable?',
        answer:
          'Most railway and route maps are modestly priced, which makes them an accessible collecting field. Value depends on rarity, the company or region shown, the date, decorative appeal and condition: an early pre-1850 railway map, a scarce junction diagram or a fine coloured network map can be worth many times a common 1950s folding map. Condition matters greatly — folds, tears, trimming and later colouring all reduce what a collector will pay.',
      },
    ],
    about: [
      { name: 'Railway map' },
      { name: 'Public transport map' },
      { name: 'History of rail transport' },
      { name: 'Strip map' },
    ],
    relatedClusters: ['atlases', '1970s-maps'],
    heroPostSlug: 'history-of-railway-maps',
  },
  {
    id: 'atlases',
    slug: 'atlases',
    name: 'Atlases & Map Books',
    shortName: 'Atlases',
    collectionSlug: 'atlases',
    seoTitle: 'Atlases & Map Books: History, Identification and Collecting',
    description:
      'Everything about atlases: how the map book began with Ortelius and Mercator, how to identify old editions and plates, the many types of atlas, and collecting advice.',
    headline: 'Atlases & Map Books',
    dek: 'A history of the book of maps, a field guide to identifying old editions and plates, and practical advice for anyone who wants to read, collect or simply enjoy an atlas.',
    intro: [
      'An atlas is the map’s natural home: a bound, deliberate collection that turns a stack of sheets into an argument about the world. The word itself is a seventeenth-century gift from Gerardus Mercator, and the format was perfected by Abraham Ortelius, Joan Blaeu and the great publishing houses of Antwerp, Amsterdam, Gotha and Edinburgh. From a 1640 manuscript atlas of the Brazilian coast to the school atlases of the nineteenth century, the books in the archive’s <a href="/collections/atlases/">Atlases & Map Books collection</a> show how varied the genre became.',
      'These four guides are written for readers, students and collectors alike. The history explains how the atlas evolved from Ptolemy’s coordinates to the modern road atlas. The identification guide walks through title pages, imprints, plate numbers, paper and printing techniques so you can tell an edition, a later reissue or a facsimile. The types guide maps out world, national, school, road, pocket, thematic and celestial atlases, and the collecting guide covers buying, condition, storage and display.',
    ],
    highlights: [
      'The history of the atlas from Ptolemy and Ortelius to the modern map book',
      'How to identify editions, imprints, plates, paper and printing techniques',
      'World, national, school, road, pocket, thematic and celestial atlases compared',
      'Buying, caring for and displaying antique atlases',
    ],
    faq: [
      {
        id: 'faq-what-is-an-atlas',
        question: 'What is an atlas?',
        answer:
          'An atlas is a bound collection of maps, usually planned as a coherent whole and often accompanied by text, indexes and tables. The word was introduced to map publishing by Gerardus Mercator, whose Atlas appeared in 1595, although Abraham Ortelius’s Theatrum Orbis Terrarum of 1570 is generally treated as the first modern atlas because its maps were uniform in size and selected for a single volume.',
      },
      {
        id: 'faq-who-invented-the-atlas',
        question: 'Who published the first atlas?',
        answer:
          'Abraham Ortelius published the first modern atlas, the Theatrum Orbis Terrarum, in Antwerp in 1570, with 53 uniform maps and a list of the authorities he had consulted. Collections of maps existed earlier, not least the manuscript copies of Ptolemy’s Geographia, and Mercator coined the name “atlas” with his 1595 book. But Ortelius established the format — uniform sheets, a title page, a catalogue of sources — that later atlases followed.',
      },
      {
        id: 'faq-how-tell-old-atlas',
        question: 'How can I tell how old an atlas is?',
        answer:
          'Start with the title page and imprint: the publisher, place, date and any statement such as “second edition” or “newly revised” are the strongest evidence. Then check the number and dates of the maps, which often carry earlier dates than the title page, look for plate numbers and signatures, examine the paper and printing method, and compare political boundaries and place names with the history of the period. Bibliographies such as Phillips’s List of Geographical Atlases in the Library of Congress and library catalogues can confirm an edition.',
      },
      {
        id: 'faq-are-antique-atlases-worth-money',
        question: 'Are antique atlases valuable?',
        answer:
          'Original atlases from the sixteenth to the eighteenth century are rare and valuable, especially complete, finely coloured copies in good bindings. Nineteenth-century school, reference and road atlases are far more common and usually inexpensive, though large hand-coloured plates, important publishers and unusual imprints attract collectors. Condition, completeness and edition are the main factors, so compare copies at reputable map and book dealers and at auction before buying.',
      },
    ],
    about: [
      { name: 'Atlas' },
      { name: 'Theatrum Orbis Terrarum' },
      { name: 'Cartography' },
    ],
    relatedClusters: ['world-maps', 'railway-route-maps'],
    heroPostSlug: 'history-of-the-atlas',
  },
  {
    id: 'world-maps',
    slug: 'world-maps',
    name: 'World Maps & Planispheres',
    shortName: 'World maps',
    collectionSlug: 'world-maps',
    seoTitle: 'World Maps: History, Projections and Buying Guides',
    description:
      'Explore world maps from Babylon to the digital globe: how projections work and distort the Earth, the phantom places old maps showed, and how to choose a vintage world map.',
    headline: 'World Maps & Planispheres',
    dek: 'Every world map is a compromise. These guides trace how the whole Earth has been drawn across two and a half thousand years — and what that means for reading, choosing and hanging one today.',
    intro: [
      'No sheet of paper can hold the whole planet without giving something up. Every world map chooses which truths to keep — angles, areas, distances, or a navigable straight line — and which to distort. That single tension runs through the history of world cartography: from the Babylonian clay tablet that placed Babylon at the centre of a circular earth, through Ptolemy’s grid and the great age of discovery, to Mercator’s 1569 projection and the equal-area and compromise projections of the twentieth century.',
      'This hub collects four guides to that history. The first is a complete history of world maps; the second explains map projections and why the Mercator, Peters, Robinson and Equal Earth views of the planet disagree with one another. The third visits the phantom places — Terra Australis, El Dorado, Frisland and the island of California — that appeared on serious maps for centuries. The fourth is a buyer’s guide to choosing a vintage world map for your wall or collection. For original sheets and charts, browse the archive’s <a href="/collections/world-maps/">World Maps & Planispheres collection</a>.',
    ],
    highlights: [
      'A complete history of world maps from Babylon and Ptolemy to the digital globe',
      'How map projections work, what they preserve and why every flat world map distorts',
      'Terra Australis, El Dorado and the phantom places that haunted old world maps',
      'How to choose, judge and display a vintage world map',
    ],
    faq: [
      {
        id: 'faq-oldest-world-map',
        question: 'What is the oldest known world map?',
        answer:
          'The oldest surviving map of the world is the Babylonian Map of the World, a clay tablet usually dated to about the sixth century BCE and now in the British Museum. It shows Babylon at the centre of a disc, surrounded by a circular ocean and outlying regions. Reconstruction of lost Greek world maps begins with Anaximander of Miletus in the sixth century BCE, but those maps survive only through descriptions.',
      },
      {
        id: 'faq-why-world-maps-distort',
        question: 'Why do all world maps distort the Earth?',
        answer:
          'The Earth is (almost) a sphere, and a sphere cannot be flattened onto a plane without stretching or tearing it. Carl Friedrich Gauss proved in 1827 that no flat map can preserve all distances, areas and angles at once. Every projection therefore chooses what to keep: Mercator keeps compass bearings and local shape but exaggerates high-latitude areas; equal-area projections such as Equal Earth and Mollweide keep area ratios but distort shape.',
      },
      {
        id: 'faq-what-is-a-planisphere',
        question: 'What is a planisphere?',
        answer:
          'A planisphere is literally a “flattened sphere”: a map of the whole globe, or of the celestial sphere, drawn on a flat surface from a particular projection. In the history of cartography the term is used for world maps such as Al-Idrisi’s Tabula Rogeriana or Ortelius’s oval Typus Orbis Terrarum. In astronomy today a planisphere usually means a star chart with a rotating cover that shows which stars are visible at a given date and time.',
      },
      {
        id: 'faq-best-projection-world-map',
        question: 'Which projection is best for a world map?',
        answer:
          'It depends on the job. Mercator is the right choice for navigation and nautical charts because rhumb lines are straight, but it is a poor general world map. For comparing the true sizes of continents and countries, use an equal-area projection such as Equal Earth, Mollweide or Eckert IV. For a balanced classroom or wall map, compromise projections such as Robinson, Winkel Tripel or Natural Earth remain the most widely used.',
      },
    ],
    about: [
      { name: 'World map' },
      { name: 'Map projection' },
      { name: 'Mercator projection' },
    ],
    relatedClusters: ['atlases', '1970s-maps'],
    heroPostSlug: 'history-of-world-maps',
  },
  {
    id: 'military-maps',
    slug: 'military-maps',
    name: 'Military & Campaign Maps',
    shortName: 'Military maps',
    collectionSlug: 'military-maps',
    seoTitle: 'Military Maps: History, Reading Guides and Trench Maps',
    description:
      'How wars have been mapped: the history of military cartography, how to read battle and situation maps, First World War trench maps, and the art of the siege plan.',
    headline: 'Military & Campaign Maps',
    dek: 'Armies have always needed maps, but the modern military map — surveyed in peacetime, printed in the field, revised overnight — is a surprisingly recent invention. These guides show how it was made and how to read it.',
    intro: [
      'Military mapping sits where science meets urgency. A campaign map must be accurate enough to move a corps along a road it has never seen, clear enough to be read in a headquarters tent, and current enough to show where the enemy was yesterday. The results range from the beautiful plan, section and prospect drawings of eighteenth-century fortification engineers to the mass-produced trench maps of the First World War and the satellite-derived products of the digital age.',
      'The four guides below begin with the history of military cartography, from siege plans and Vauban’s fortresses to satellite imagery and open-source intelligence. A practical guide explains how to read military maps: scales, grids, contours, unit symbols, phase lines and situation maps. A dedicated essay follows the surveyors, photographers and printers who produced the trench maps of the Western Front. The last explores star forts and siege maps, and how to read the plans, sections and prospects left by early modern engineers. The archive’s <a href="/collections/military-maps/">Military & Campaign Maps collection</a> gathers genuine examples, including Portuguese fortification plans of the 1790s and an 1882 map of the Egyptian war theatre.',
    ],
    highlights: [
      'The history of military cartography from Renaissance siege plans to satellite imagery',
      'A field guide to reading military maps: grids, scales, symbols and situation maps',
      'First World War trench maps and the survey, air-photo and printing work behind them',
      'Star forts, bastions and sieges: reading early modern military plans, sections and prospects',
    ],
    faq: [
      {
        id: 'faq-what-is-a-military-map',
        question: 'What is a military map?',
        answer:
          'A military map is a map produced or adapted for military purposes: moving troops and supplies, planning operations, directing artillery, holding ground or governing occupied territory. It ranges from topographic and trench maps to situation maps overprinted with friendly and enemy positions, campaign maps for planning, aerial photographic maps and city plans. Most use a standard scale, grid and symbology so that officers and allied forces can read them in the same way.',
      },
      {
        id: 'faq-why-is-red-enemy-blue-friendly',
        question: 'Why are enemy forces often shown in red?',
        answer:
          'The red-for-enemy, blue-for-friendly convention is widespread in modern Western situation maps and in many historical atlases, but it is not universal. British trench maps of the First World War printed British trenches in blue and German trenches in red, while many British and American battle maps use red for British or Allied troops and blue for the enemy. Always check the legend or the map’s title before assuming which colour is which.',
      },
      {
        id: 'faq-what-were-trench-maps',
        question: 'What were the trench maps of the First World War?',
        answer:
          'Trench maps were large-scale maps of the Western Front, most commonly at 1:10,000 and 1:20,000, showing trenches, wire, mine craters, dugouts, strong points, roads, railways and contours, overprinted on a topographic base with a grid. British production was run by the Ordnance Survey and the Royal Engineers’ field survey units, using aerial photographs, plane-table surveys, sound ranging and raid intelligence. They were revised and reissued constantly, so the date and edition of a trench map matter as much as the place.',
      },
      {
        id: 'faq-what-is-a-siege-map',
        question: 'What is a siege map?',
        answer:
          'A siege map records the attack or defence of a fortified place. Early modern examples combine a plan of the fortress and its bastions, sections through ditches and walls, and prospects or elevations of the town, often with the besieger’s approach trenches, parallels, batteries and lines of circumvallation drawn in. They were working documents for engineers, commemorative prints for commanders and kings, and are today among the richest sources for the history of fortification.',
      },
    ],
    about: [
      { name: 'Military map' },
      { name: 'Trench map' },
      { name: 'Siege' },
      { name: 'Fortification' },
    ],
    relatedClusters: ['railway-route-maps', 'world-maps'],
    heroPostSlug: 'history-of-military-maps',
  },
  {
    id: '1970s-maps',
    slug: '1970s-maps',
    name: '1970s Maps',
    shortName: '1970s maps',
    collectionSlug: '1970s',
    seoTitle: '1970s Maps: Design, Dating Clues, Road Maps and Collecting',
    description:
      'Maps of the 1970s: the bold design, metrication, new nations and satellite-era technology of a pivotal decade — plus how to date, collect and display its paper maps.',
    headline: '1970s Maps',
    dek: 'Metrication, new nations, the oil shock and the first Landsat images: the 1970s was the last great age of the printed map and the first draft of the digital one.',
    intro: [
      'Look closely at a map printed in the 1970s and you can almost hear the decade: avocado greens and burnt oranges, Helvetica lettering, folded covers designed to sit on a car dashboard, and legends that still give distances in miles beside kilometres. It was a hinge decade. Paper cartography reached extraordinary technical and commercial polish just as the tools that would replace it — phototypesetting, mainframe plotting, Landsat imagery and the first GPS satellites — were being switched on.',
      'The four guides in this hub look at the 1970s map from four directions. An overview follows the decade’s design, politics, metrication and technology. A dating guide lists the clues — place names, postcodes, currencies, barcodes, fonts and boundary changes — that let you pin a map to a year or a narrow window. A third guide explores the folded road and tourist maps that filled glove compartments from Budapest to Birmingham. The last is for collectors: what to look for, how to judge condition and how to store and display these increasingly scarce paper artefacts. Explore the archive’s own <a href="/collections/1970s/">1970s collection</a>, led by Hungarian county and city maps from Pécs.',
    ],
    highlights: [
      'What made 1970s cartography distinctive in design, colour and technology',
      'How to date a map from the 1970s using names, codes, prices and printing clues',
      'Folded road, city and tourist maps of the motorway age',
      'Collecting, storing and displaying 1970s maps',
    ],
    faq: [
      {
        id: 'faq-why-collect-1970s-maps',
        question: 'Why collect maps from the 1970s?',
        answer:
          'Maps from the 1970s are affordable, abundant enough to find but ephemeral enough to be scarce in good condition, and visually distinctive. They capture a turning point: the last decade in which most maps were drawn by hand and printed by offset lithography, before digital mapping and satellite navigation changed the craft. Many were free promotional items — oil-company road maps, tourist-office city plans, transit leaflets — and were thrown away, which makes clean surviving copies more interesting today.',
      },
      {
        id: 'faq-how-to-tell-if-map-is-from-1970s',
        question: 'How can I tell if a map is from the 1970s?',
        answer:
          'Look for a printed date or code first: copyright lines, edition statements, printer’s codes such as “6/72” and catalogue numbers. Then check the political map for names and borders that existed only in that decade, such as Zaire (from 1971), Bangladesh (1971) or Sri Lanka (1972). Clues such as decimal prices in Britain after 1971, metric-only contour lines, the absence of barcodes before the late 1970s, and the typography and colour palette help narrow the window.',
      },
      {
        id: 'faq-what-is-special-about-1970s-map-design',
        question: 'What is distinctive about 1970s map design?',
        answer:
          '1970s maps combine the confidence of mid-century graphic design with the new freedom of phototypesetting and cheap four-colour offset. Typical features include bold flat colour, earthy palettes of orange, brown, olive and cream, sans-serif lettering such as Helvetica and Univers, simplified pictograms and, in tourist maps, pictorial or isometric city views. Massimo Vignelli’s 1972 New York City subway map, with its abstract geometry, is the decade’s most famous and controversial example.',
      },
      {
        id: 'faq-are-1970s-maps-worth-anything',
        question: 'Are 1970s maps worth money?',
        answer:
          'Most individual 1970s road and tourist maps sell for modest sums, but value rises sharply for scarce or iconic items: first printings of admired transit diagrams, promotional maps by well-known designers, complete maps in mint condition, and regional maps with strong local demand. As with all ephemera, condition, fold wear, fading and provenance matter more than age alone, so compare recent sold prices rather than asking prices.',
      },
    ],
    about: [
      { name: 'Cartography' },
      { name: 'Road map' },
      { name: 'Landsat program', sameAs: 'https://www.wikidata.org/wiki/Q212867' },
      { name: 'Metrication' },
    ],
    relatedClusters: ['railway-route-maps', 'atlases'],
    heroPostSlug: 'maps-of-the-1970s',
  },
];

export function getBlogCluster(id: BlogClusterId): BlogCluster {
  const cluster = blogClusters.find((entry) => entry.id === id);
  if (!cluster) throw new Error(`Unknown blog cluster: ${id}`);
  return cluster;
}

/* ------------------------------------------------------------------ */
/* Legacy essays (src/pages/blog/*.astro)                              */
/* ------------------------------------------------------------------ */

const legacyPosts: BlogPostMeta[] = [mercatorPost, smithPost, ptolemyPost, alIdrisiPost];

export const legacyPostSlugs = legacyPosts.map((post) => post.slug);

/* ------------------------------------------------------------------ */
/* Cards, word counts, lookup                                          */
/* ------------------------------------------------------------------ */

export interface PostCard {
  slug: string;
  title: string;
  seoTitle: string;
  headline: string;
  dek: string;
  description: string;
  /** Display category shown on cards. */
  category: string;
  cluster?: BlogClusterId;
  tags: string[];
  keywords: string[];
  published: string;
  updated: string;
  readingMinutes: number;
  wordCount: number;
  heroImage: string;
  heroImageAlt: string;
  heroImageWidth: number;
  heroImageHeight: number;
  heroImageCaption: string;
  ogImage: string;
  ogImageAlt: string;
  featuredMapIds: string[];
  relatedCollectionSlugs: string[];
  author: { name: string; url: string };
  legacy: boolean;
}

export function countWords(value: string): number {
  return value
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/[#>*_`|~]/g, ' ')
    .split(/\s+/)
    .filter((token) => /[A-Za-z0-9]/.test(token)).length;
}

/** Total editorial word count: body, summary, key facts, FAQ, timeline and captions. */
export function entryWordCount(entry: BlogEntry): number {
  const data = entry.data;
  const parts: string[] = [entry.body ?? '', data.tldr, data.dek];
  for (const fact of data.keyFacts) parts.push(fact.value);
  for (const item of data.faq) parts.push(item.question, item.answer);
  for (const item of data.timeline) parts.push(item.title, item.body);
  for (const source of data.sources) parts.push(source.note);
  return parts.reduce((total, part) => total + countWords(part), 0);
}

export function entryReadingMinutes(entry: BlogEntry): number {
  return Math.max(4, Math.round(entryWordCount(entry) / 220));
}

export function toPostCard(entry: BlogEntry): PostCard {
  const data = entry.data;
  const cluster = getBlogCluster(data.cluster);
  return {
    slug: entry.id,
    title: data.title,
    seoTitle: data.seoTitle ?? data.title,
    headline: data.title,
    dek: data.dek,
    description: data.description,
    category: cluster.name,
    cluster: data.cluster,
    tags: data.tags,
    keywords: data.keywords,
    published: data.published,
    updated: data.updated,
    readingMinutes: entryReadingMinutes(entry),
    wordCount: entryWordCount(entry),
    heroImage: data.hero.src,
    heroImageAlt: data.hero.alt,
    heroImageWidth: data.hero.width,
    heroImageHeight: data.hero.height,
    heroImageCaption: data.hero.caption,
    ogImage: data.og.src,
    ogImageAlt: data.og.alt,
    featuredMapIds: data.featuredMapIds,
    relatedCollectionSlugs: [cluster.collectionSlug],
    author: { name: 'Vintage Maps Archive Editors', url: '/about/' },
    legacy: false,
  };
}

function legacyToPostCard(post: BlogPostMeta): PostCard {
  return {
    slug: post.slug,
    title: post.title,
    seoTitle: post.seoTitle,
    headline: post.headline,
    dek: post.dek,
    description: post.description,
    category: post.category,
    tags: post.tags,
    keywords: post.keywords,
    published: post.datePublished,
    updated: post.dateModified,
    readingMinutes: post.readingMinutes,
    wordCount: post.wordCount,
    heroImage: post.ogImage,
    heroImageAlt: post.ogImageAlt,
    heroImageWidth: 1200,
    heroImageHeight: 630,
    heroImageCaption: post.heroImageCaption,
    ogImage: post.ogImage,
    ogImageAlt: post.ogImageAlt,
    featuredMapIds: post.featuredMapIds,
    relatedCollectionSlugs: post.relatedCollectionSlugs,
    author: post.author,
    legacy: true,
  };
}

export interface PostIndex {
  /** New guides, newest first. */
  guides: PostCard[];
  /** The four earlier biography essays. */
  biographies: PostCard[];
  bySlug: Map<string, PostCard>;
}

export async function getPostIndex(): Promise<PostIndex> {
  const entries = await getCollection('blog');
  const guides = entries
    .map(toPostCard)
    .sort((a, b) => b.published.localeCompare(a.published) || a.title.localeCompare(b.title));
  const biographies = legacyPosts.map(legacyToPostCard);
  const bySlug = new Map<string, PostCard>();
  for (const card of [...biographies, ...guides]) bySlug.set(card.slug, card);
  return { guides, biographies, bySlug };
}

/** Guides in a cluster, in editorial order (oldest pillar first). */
export function guidesInCluster(cards: PostCard[], clusterId: BlogClusterId): PostCard[] {
  return cards
    .filter((card) => card.cluster === clusterId)
    .sort((a, b) => a.published.localeCompare(b.published) || a.title.localeCompare(b.title));
}

/** Guides and essays that belong to an archive collection (for "Further reading"). */
export function postsForCollection(collectionSlug: string, index: PostIndex): PostCard[] {
  const cluster = blogClusters.find((entry) => entry.collectionSlug === collectionSlug);
  const guides = cluster ? guidesInCluster(index.guides, cluster.id) : [];
  const biographies = index.biographies.filter((card) => card.relatedCollectionSlugs.includes(collectionSlug));
  return [...guides, ...biographies];
}

/**
 * Resolve the `relatedPosts` slugs of a guide into cards. Unknown slugs throw
 * so that a typo fails the build instead of shipping a dead link.
 */
export function resolveRelatedPosts(slugs: string[], index: PostIndex, ownerSlug: string): PostCard[] {
  const resolved: PostCard[] = [];
  for (const slug of slugs) {
    if (slug === ownerSlug) continue;
    const card = index.bySlug.get(slug);
    if (!card) throw new Error(`Unknown related post "${slug}" referenced by "${ownerSlug}"`);
    resolved.push(card);
  }
  return resolved;
}

/* ------------------------------------------------------------------ */
/* Table of contents                                                   */
/* ------------------------------------------------------------------ */

export interface MarkdownHeading {
  depth: number;
  slug: string;
  text: string;
}

/** Build a two-level TOC from the Markdown headings plus the generated sections. */
export function buildToc(
  headings: MarkdownHeading[],
  options: { timeline?: number; faq?: number; books?: number },
): TocEntry[] {
  const toc: TocEntry[] = [];
  for (const heading of headings) {
    if (heading.depth === 2) {
      toc.push({ id: heading.slug, label: heading.text });
    } else if (heading.depth === 3 && toc.length > 0) {
      const parent = toc[toc.length - 1];
      parent.children = parent.children ?? [];
      parent.children.push({ id: heading.slug, label: heading.text });
    }
  }
  if (options.timeline) toc.push({ id: 'timeline', label: 'Timeline' });
  if (options.books) toc.push({ id: 'further-reading', label: 'Further reading' });
  if (options.faq) toc.push({ id: 'faq', label: 'Frequently asked questions' });
  toc.push({ id: 'sources', label: 'Sources and credits' });
  return toc;
}

/* ------------------------------------------------------------------ */
/* JSON-LD                                                             */
/* ------------------------------------------------------------------ */

function organizationRef() {
  return {
    '@type': 'Organization',
    '@id': `${SITE.url}/#organization`,
    name: SITE.name,
    url: SITE.url,
    logo: {
      '@type': 'ImageObject',
      url: absoluteUrl('/favicon.svg'),
      width: 64,
      height: 64,
    },
  };
}

function blogRef() {
  return {
    '@type': 'Blog',
    '@id': `${absoluteUrl('/blog/')}#blog`,
    name: `${SITE.name} Blog`,
    url: absoluteUrl('/blog/'),
  };
}

/** Article JSON-LD for a topic guide. */
export function guideArticleJsonLd(input: {
  card: PostCard;
  cluster: BlogCluster;
  canonical: string;
  sources: Array<{ label: string; href: string }>;
}) {
  const { card, cluster, canonical, sources } = input;
  const articleId = `${canonical}#article`;
  const citations = sources.map((source) => source.href);

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': articleId,
    url: canonical,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    headline: card.headline,
    description: card.description,
    image: [
      {
        '@type': 'ImageObject',
        url: absoluteUrl(card.ogImage),
        width: 1200,
        height: 630,
        caption: card.ogImageAlt,
      },
      {
        '@type': 'ImageObject',
        url: absoluteUrl(card.heroImage),
        width: card.heroImageWidth,
        height: card.heroImageHeight,
        caption: card.heroImageCaption,
      },
    ],
    datePublished: card.published,
    dateModified: card.updated,
    inLanguage: 'en-US',
    wordCount: card.wordCount,
    timeRequired: `PT${card.readingMinutes}M`,
    articleSection: cluster.name,
    genre: 'History of cartography',
    keywords: card.keywords.join(', '),
    author: {
      '@type': 'Organization',
      name: card.author.name,
      url: absoluteUrl(card.author.url),
    },
    publisher: organizationRef(),
    isAccessibleForFree: true,
    isPartOf: blogRef(),
    about: cluster.about.map((thing) =>
      thing.sameAs
        ? { '@type': 'Thing', name: thing.name, sameAs: thing.sameAs }
        : { '@type': 'Thing', name: thing.name },
    ),
    mentions: card.tags.slice(0, 6).map((tag) => ({ '@type': 'Thing', name: tag })),
    citation: citations,
    isBasedOn: citations.slice(0, 2),
    isRelatedTo: {
      '@type': 'WebPage',
      '@id': `${absoluteUrl(hubPath(cluster.slug))}#hub`,
      name: `${cluster.name} · ${SITE.name}`,
      url: absoluteUrl(hubPath(cluster.slug)),
    },
  };
}

/** CollectionPage + ItemList JSON-LD for a topic hub (/blog/topics/<slug>/). */
export function blogHubJsonLd(cluster: BlogCluster, posts: PostCard[], canonical: string) {
  return {
    '@context': 'https://schema.org',
    '@type': ['CollectionPage', 'Blog'],
    '@id': `${canonical}#hub`,
    url: canonical,
    name: cluster.seoTitle,
    description: cluster.description,
    inLanguage: 'en-US',
    isPartOf: { ...blogRef(), name: `${SITE.name} Blog` },
    publisher: organizationRef(),
    about: cluster.about.map((thing) =>
      thing.sameAs
        ? { '@type': 'Thing', name: thing.name, sameAs: thing.sameAs }
        : { '@type': 'Thing', name: thing.name },
    ),
    mainEntity: {
      '@type': 'ItemList',
      name: cluster.name,
      numberOfItems: posts.length,
      itemListElement: posts.map((post, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: absoluteUrl(postPath(post.slug)),
        name: post.title,
      })),
    },
    hasPart: posts.map((post) => ({
      '@type': 'BlogPosting',
      '@id': `${absoluteUrl(postPath(post.slug))}#article`,
      headline: post.title,
      description: post.description,
      url: absoluteUrl(postPath(post.slug)),
      datePublished: post.published,
      dateModified: post.updated,
      image: absoluteUrl(post.ogImage),
      author: { '@type': 'Organization', name: post.author.name, url: absoluteUrl(post.author.url) },
    })),
  };
}

/**
 * A BlogPostMeta-shaped object for the new guides so the existing
 * `blogIndexJsonLd()` builder can list every essay on /blog/.
 */
export async function getIndexJsonLdPosts(): Promise<BlogPostMeta[]> {
  const entries = await getCollection('blog');
  const guides: BlogPostMeta[] = entries.map((entry) => {
    const data = entry.data;
    const cluster = getBlogCluster(data.cluster);
    return {
      slug: entry.id,
      title: data.title,
      seoTitle: data.seoTitle ?? data.title,
      headline: data.title,
      dek: data.dek,
      description: data.description,
      datePublished: data.published,
      dateModified: data.updated,
      readingMinutes: entryReadingMinutes(entry),
      wordCount: entryWordCount(entry),
      category: cluster.name,
      tags: data.tags,
      keywords: data.keywords,
      author: { name: 'Vintage Maps Archive Editors', url: '/about/' },
      heroImage: data.hero.src,
      heroImageAlt: data.hero.alt,
      heroImageCaption: data.hero.caption,
      ogImage: data.og.src,
      ogImageAlt: data.og.alt,
      featuredMapIds: data.featuredMapIds,
      relatedCollectionSlugs: [cluster.collectionSlug],
    };
  });
  return [...guides, ...legacyPosts];
}
