/**
 * Editorial data for the blog.
 *
 * All third-party data (Europeana, Wikidata/Wikipedia, Open Library) is fetched
 * once at development time by `scripts/fetch-mercator.mjs` and committed as
 * static JSON in src/data/blog/. Nothing here calls an API at request time.
 * Editorial data for the William Smith essay lives in blog-william-smith.ts.
 */
import europeanaJson from '../data/blog/mercator-europeana.json';
import wikidataJson from '../data/blog/mercator-wikidata.json';
import bibliographyJson from '../data/blog/mercator-bibliography.json';
import type {
  BibliographyData,
  BlogPostMeta,
  EuropeanaData,
  FaqItem,
  TocEntry,
  WikidataData,
} from '../types/blog';

export const mercatorEuropeana = europeanaJson as unknown as EuropeanaData;
export const mercatorWikidata = wikidataJson as unknown as WikidataData;
export const mercatorBibliography = bibliographyJson as unknown as BibliographyData;

/** Public-domain hero assets bundled with the site (see public/blog/). */
export const mercatorAssets = {
  portrait: {
    src: '/blog/mercator/portrait-hogenberg.jpg',
    width: 640,
    height: 847,
    alt: 'Frans Hogenberg’s 1574 engraved portrait of Gerardus Mercator, bearded and holding a pair of dividers over a globe',
    credit: 'Frans Hogenberg, 1574 · Public domain · via Wikimedia Commons',
    source: 'https://commons.wikimedia.org/wiki/File:Gerardus_Mercator2.jpg',
  },
  worldMap: {
    src: '/blog/mercator/world-map-1569.jpg',
    width: 1920,
    height: 502,
    alt: 'Mercator’s 1569 world map, Nova et Aucta Orbis Terrae Descriptio, showing the continents inside an ornate border with the latitude scale widening toward the poles',
    credit: 'University Library Basel · Public domain · via Wikimedia Commons',
    source: 'https://commons.wikimedia.org/wiki/File:UBBasel_Map_1569_Kartenslg_AA_3-5.tif',
  },
  og: {
    src: '/blog/mercator-og.jpg',
    width: 1200,
    height: 630,
  },
} as const;

export const mercatorPost: BlogPostMeta = {
  slug: 'gerardus-mercator',
  title: 'Gerardus Mercator: The Mapmaker Who Gave the Sea Its Map',
  seoTitle: 'Gerardus Mercator: The Mapmaker Who Gave the Sea Its Map',
  headline: 'Gerardus Mercator: The Mapmaker Who Gave the Sea Its Map',
  dek: 'He never crossed an ocean, yet his 1569 world map gave sailors straight-line compass courses — and gave the rest of us the projection behind Google Maps. This is how a Flemish scholar who rarely left home reshaped the way the world is drawn.',
  description:
    'Gerardus Mercator (1512–1594) drew the 1569 world map behind the Mercator projection, built Europe’s finest globes and helped give the atlas its name.',
  datePublished: '2026-12-23',
  dateModified: '2026-12-23',
  readingMinutes: 24,
  wordCount: 5295,
  category: 'Cartographers in focus',
  tags: [
    'Gerardus Mercator',
    'Mercator projection',
    'Atlases',
    'Globes',
    '16th-century cartography',
    'Nautical charts',
  ],
  keywords: [
    'Gerardus Mercator',
    'Mercator projection',
    'Mercator 1569 world map',
    'Mercator atlas',
    'Gerardus Mercator biography',
    'history of cartography',
    '16th-century cartographers',
    'who invented the Mercator projection',
    'Atlas Minor',
    'Jodocus Hondius',
  ],
  author: {
    name: 'Vintage Maps Archive Editors',
    url: '/about/',
  },
  heroImage: mercatorAssets.worldMap.src,
  heroImageAlt: mercatorAssets.worldMap.alt,
  heroImageCaption:
    'Mercator’s 1569 world map, Nova et Aucta Orbis Terrae Descriptio — “A new and more complete representation of the terrestrial globe, properly adapted for use in navigation.” The “three strip” copy held by the University Library Basel. Public domain, via Wikimedia Commons.',
  ogImage: mercatorAssets.og.src,
  ogImageAlt:
    'Gerardus Mercator: The Mapmaker Who Gave the Sea Its Map — Frans Hogenberg’s portrait beside the 1569 world map',
  featuredMapIds: [
    'hispaniae-regnvm-material-cartografico-5d0f6e',
    'een-gedeelte-van-de-kust-van-gunea-tot-c-bona-esperance--788880',
    'erdkarte-in-mercators-projection-zugleich-als-karte-v-au-a97d62',
    'chart-of-the-world-on-mercators-projection-c91997',
  ],
  relatedCollectionSlugs: [
    'world-maps',
    'atlases',
    'nautical-charts',
    '16th-century',
    '17th-century',
    'ancient-geography',
  ],
};

export const blogTopics = [
  { label: 'World maps', href: '/collections/world-maps/' },
  { label: 'Railway & route maps', href: '/collections/railway-route-maps/' },
  { label: 'Military maps', href: '/collections/military-maps/' },
  { label: 'Atlases', href: '/collections/atlases/' },
  { label: '1970s maps', href: '/collections/1970s/' },
  { label: 'Nautical charts', href: '/collections/nautical-charts/' },
  { label: '19th century', href: '/collections/19th-century/' },
  { label: 'City plans', href: '/collections/city-plans/' },
  { label: 'Ancient geography', href: '/collections/ancient-geography/' },
];

/** Section navigation. `id` values must match the headings in the article page. */
export const mercatorToc: TocEntry[] = [
  { id: 'who-was-gerardus-mercator', label: 'Who was Gerardus Mercator?' },
  { id: 'early-life', label: 'Early life: from Rupelmonde to Leuven' },
  {
    id: 'globes',
    label: 'Globes and instruments of the Leuven workshops',
    children: [
      { id: 'terrestrial-globe', label: 'The terrestrial globe of 1541' },
      { id: 'celestial-globe', label: 'The celestial globe of 1551' },
    ],
  },
  { id: 'heresy-arrest', label: 'The heresy arrest of 1544' },
  { id: 'duisburg', label: 'Duisburg: a new start' },
  {
    id: 'mercator-projection',
    label: 'The 1569 world map and the Mercator projection',
    children: [
      { id: 'what-the-projection-does', label: 'What the projection does' },
      { id: 'why-navigators-needed-it', label: 'Why navigators needed it' },
      { id: 'what-was-wrong', label: 'What Mercator got right and wrong' },
      { id: 'size-distortion', label: 'Why the projection distorts size' },
    ],
  },
  { id: 'atlas-1595', label: 'The Atlas of 1595 and the birth of a word' },
  { id: 'atlas-minor', label: 'Hondius, Janssonius and the Atlas Minor' },
  {
    id: 'legacy',
    label: 'Mercator’s legacy in the modern world',
    children: [
      { id: 'nautical-legacy', label: 'Nautical charts and navigation' },
      { id: 'web-mercator', label: 'Web Mercator and online maps' },
      { id: 'greenland-problem', label: 'The Greenland problem' },
    ],
  },
  { id: 'books', label: 'Mercator in print: books and editions' },
  { id: 'gallery', label: 'Gallery: Mercator in European collections' },
  { id: 'timeline', label: 'Timeline of Mercator’s life' },
  { id: 'faq', label: 'Frequently asked questions' },
  { id: 'sources', label: 'Sources and credits' },
];

export interface TimelineEntry {
  year: string;
  title: string;
  body: string;
}

export const mercatorTimeline: TimelineEntry[] = [
  {
    year: '1512',
    title: 'Born in Rupelmonde',
    body: 'Gerard (Geert) Kremer is born on March 5 in Rupelmonde, Flanders, in the Habsburg Netherlands, the seventh child of the shoemaker Hubert Kremer and his wife Emerance. He spends his first years partly in Gangelt, in the Duchy of Jülich.',
  },
  {
    year: '1526',
    title: 'School at ’s-Hertogenbosch',
    body: 'After his father’s death, his uncle Gisbert, a priest, becomes his guardian and sends him to the Brethren of the Common Life school at ’s-Hertogenbosch. He studies Latin, rhetoric, the Bible and the geography of Ptolemy, and Latinizes his name to Gerardus Mercator — “merchant.”',
  },
  {
    year: '1530',
    title: 'University of Leuven',
    body: 'Matriculates at the University of Leuven and graduates as Magister in 1532. Among his fellow students are the anatomist Andreas Vesalius and the future cardinal Antoine Perrenot de Granvelle.',
  },
  {
    year: '1534',
    title: 'Back to Leuven, and to geography',
    body: 'After two years in Antwerp, he returns to Leuven to study geography, astronomy and mathematics under Gemma Frisius, and learns to make globes and scientific instruments.',
  },
  {
    year: '1536',
    title: 'Marriage and the first globes',
    body: 'Marries Barbara Schellekens in September. He engraves the lettering and cartouches for the Gemma Frisius globes, with his own name appearing in public for the first time.',
  },
  {
    year: '1537–1540',
    title: 'First maps and a calligraphy manual',
    body: 'Publishes a map of the Holy Land (1537), the world map Orbis Imago (1538), a map of Flanders (1540) and Literarum Latinarum (1540), his manual on the italic hand that he uses on his maps, globes and instruments.',
  },
  {
    year: '1541',
    title: 'Terrestrial globe',
    body: 'Completes his own 42 cm terrestrial globe in Leuven, dedicated to Nicolas Perrenot de Granvelle, Emperor Charles V’s chief adviser.',
  },
  {
    year: '1544',
    title: 'Arrest for heresy',
    body: 'His name appears on the Leuven Inquisition’s list of 52 suspected Lutherans. Arrested in February and held in Rupelmonde castle, he is released about seven months later, in September, for lack of evidence.',
  },
  {
    year: '1551',
    title: 'Celestial globe',
    body: 'Publishes the companion celestial globe, dated April 1551 in Leuven and dedicated to George of Austria, Prince-Bishop of Liège. It is built from the latest star catalogs of the age; Mercator’s annotated copy of Copernicus’s De revolutionibus survives at the University of Glasgow.',
  },
  {
    year: '1552',
    title: 'Move to Duisburg',
    body: 'At about 40, he leaves Catholic Leuven for Duisburg in the more tolerant Duchy of Cleves. Duke Wilhelm appoints him court cosmographer; he later teaches mathematics and cosmography at the town’s Akademisches Gymnasium.',
  },
  {
    year: '1554',
    title: 'Wall map of Europe',
    body: 'Publishes Europae descriptio after more than twelve years of collecting and comparing data, dedicated to Antoine Perrenot de Granvelle. A second edition follows in 1572.',
  },
  {
    year: '1564',
    title: 'British Isles map and the survey of Lorraine',
    body: 'Publishes an improved map of the British Isles and, with his son Bartholomew, surveys Lorraine for its duke, René of Lorraine. No Lorraine map is published in his lifetime, but it later enters his Atlas.',
  },
  {
    year: '1569',
    title: 'Chronologia and the 1569 world map',
    body: 'Publishes his 400-page world chronology, Chronologia, and — on eighteen copper plates — the world map Nova et Aucta Orbis Terrae Descriptio ad Usum Navigantium Emendate Accommodata, the first printed map to use the Mercator projection.',
  },
  {
    year: '1578',
    title: 'Edition of Ptolemy',
    body: 'His edition of Ptolemy’s Geographia, with 28 newly engraved maps, is printed in Cologne by Gottfried von Kempen; a second edition with revised text follows in 1584.',
  },
  {
    year: '1585',
    title: 'Tabulae Geographicae',
    body: 'Issues a collection of 51 modern maps of France, the Low Countries and Germany, the first volume of the modern maps that form the core of his Atlas.',
  },
  {
    year: '1589',
    title: 'Second map collection and a new marriage',
    body: 'After the deaths of his wife Barbara (1586) and his eldest son Arnold (1587), he marries the wealthy widow Gertrude Vierlings and publishes 22 maps of Italy, Slavonia and Greece.',
  },
  {
    year: '1590',
    title: 'A stroke, and work continued',
    body: 'A stroke leaves him partly incapacitated. With the help of his family he keeps working on maps and on his treatise on the creation of the world.',
  },
  {
    year: '1594',
    title: 'Death in Duisburg',
    body: 'Dies on December 2 in Duisburg, aged 82, and is buried in the church of St. Salvator. The maps for his great Atlas are dated 1594.',
  },
  {
    year: '1595',
    title: 'The Atlas is published',
    body: 'His son Rumold publishes Atlas sive Cosmographicae Meditationes de Fabrica Mundi et Fabricati Figura, with more than a hundred maps and his father’s text on the creation. A second edition, with text reset but no new maps, appears in 1602.',
  },
  {
    year: '1599',
    title: 'Edward Wright explains the mathematics',
    body: 'English mathematician Edward Wright publishes Certaine Errors in Navigation, giving the first clear numerical explanation of how the Mercator projection stretches latitude. The projection spreads slowly through European chart making.',
  },
  {
    year: '1604–1607',
    title: 'Hondius buys the plates',
    body: 'Jodocus Hondius acquires Mercator’s copper plates in 1604 and expands the Atlas with new maps, including Spain and Portugal. His compact Atlas Minor appears in 1607 and goes through editions in several languages.',
  },
  {
    year: '2005',
    title: 'Web Mercator goes mainstream',
    body: 'Google Maps launches with a variant of the Mercator projection, now standardized as Web Mercator (EPSG:3857). Online maps from OpenStreetMap, Mapbox and other services follow, putting Mercator’s geometry on billions of screens.',
  },
];

export const mercatorFaq: FaqItem[] = [
  {
    id: 'faq-what-is',
    question: 'What is the Mercator projection in simple terms?',
    answer:
      'The Mercator projection is a way of drawing the globe on a flat surface in which meridians are evenly spaced vertical lines and parallels are horizontal lines that grow further apart toward the poles. Its defining property is that every rhumb line — a course of constant compass bearing — appears as a straight line, which made it indispensable for navigation. The cost is severe distortion: landmasses near the poles are shown much larger than they really are.',
  },
  {
    id: 'faq-why-invented',
    question: 'Why did Gerardus Mercator create the Mercator projection?',
    answer:
      'Mercator created it for sailors. On ordinary flat charts, a ship holding a constant compass bearing followed a curved line, so navigators could not simply draw a straight line between two ports and steer that bearing. In his 1569 world map, Mercator stretched the latitude scale toward the poles in exactly the way needed to make rhumb lines straight. He published the result as a large wall map engraved on eighteen copper plates, and he never wrote down the mathematical method behind it.',
  },
  {
    id: 'faq-first-atlas',
    question: 'Did Gerardus Mercator invent the first atlas?',
    answer:
      'Mercator did not invent the map collection, and he did not use the word “atlas” to mean one. Abraham Ortelius had published his collection Theatrum Orbis Terrarum in 1570. When Mercator’s Atlas appeared in 1595, the year after his death, the title referred to a cosmographical treatise on the creation of the universe, named for the legendary King Atlas of Mauretania rather than the Titan. Readers and later publishers applied the word to the maps, and because the Mercator–Hondius atlas was so successful, “atlas” became the standard term for a book of maps.',
  },
  {
    id: 'faq-still-used',
    question: 'Is the Mercator projection still used today?',
    answer:
      'Yes. It remains the standard projection for nautical charts, where straight-line bearings still matter, and Web Mercator, a variant of the projection, powers the tile maps at Google Maps, OpenStreetMap, Mapbox and many other online services. At street and regional scales its distortion is negligible. For general world maps, however, its exaggerated polar areas make it a poor choice, and many publishers use equal-area or compromise projections instead.',
  },
  {
    id: 'faq-greenland',
    question: 'Why does Greenland look as big as Africa on a Mercator map?',
    answer:
      'On a Mercator map the scale increases with distance from the equator in both directions, so areas are magnified by roughly the square of the linear scale. Near 60 degrees north the linear scale is doubled, and near 80 degrees it is almost six times larger. Greenland’s real area is about 2.2 million square kilometers, while Africa’s is about 30.4 million — roughly 14 times larger — yet on a Mercator world map they appear similar in size. Antarctica is enlarged even more, and the poles themselves cannot be shown.',
  },
];

export interface BookShelfNote {
  label: string;
  note: string;
}

/** Short editorial notes for the further-reading list in the article's Sources section. */
export const mercatorSources: Array<{ label: string; href: string; note: string; external?: boolean }> = [
  {
    label: 'Europeana',
    href: 'https://www.europeana.eu/en/collections/person/166673-gerardus-mercator',
    note: '183 catalog records linked to the Mercator agent entity, including globes, atlases and maps, with each item’s institution and rights statement.',
    external: true,
  },
  {
    label: 'Wikidata Q6353',
    href: 'https://www.wikidata.org/wiki/Q6353',
    note: 'Structured biography: dates and places of birth and death, occupations, fields of work, notable works, family and authority links.',
    external: true,
  },
  {
    label: 'Wikipedia: Gerardus Mercator',
    href: 'https://en.wikipedia.org/wiki/Gerardus_Mercator',
    note: 'Biographical narrative and details of the Leuven and Duisburg years, the 1544 arrest, and the globes and instruments (CC BY-SA 4.0).',
    external: true,
  },
  {
    label: 'Wikipedia: Mercator 1569 world map',
    href: 'https://en.wikipedia.org/wiki/Mercator_1569_world_map',
    note: 'The map’s title, legends, eighteen sheets, surviving copies and the explanation of the projection printed on the map itself (CC BY-SA 4.0).',
    external: true,
  },
  {
    label: 'Wikipedia: Mercator projection',
    href: 'https://en.wikipedia.org/wiki/Mercator_projection',
    note: 'Mathematical properties, scale factors, size distortion, Web Mercator and the ongoing criticism of the projection for world maps (CC BY-SA 4.0).',
    external: true,
  },
  {
    label: 'Open Library: Gerardus Mercator',
    href: 'https://openlibrary.org/authors/OL144434A/Gerardus_Mercator',
    note: 'Works, editions and cover images for Mercator’s own publications and books about him, from the Open Library catalog.',
    external: true,
  },
  {
    label: 'Wikimedia Commons',
    href: 'https://commons.wikimedia.org/wiki/Category:Gerardus_Mercator',
    note: 'Portraits, globes, maps and other public-domain or freely licensed images related to Mercator.',
    external: true,
  },
];
