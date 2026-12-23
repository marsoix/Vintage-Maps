/**
 * Editorial data for the Al-Idrisi blog article.
 *
 * All third-party data (Europeana, Wikidata/Wikipedia, Open Library) is fetched
 * once at development time by `scripts/fetch-al-idrisi.mjs` and committed
 * as static JSON in src/data/blog/. Nothing here calls an API at request time.
 */
import europeanaJson from '../data/blog/al-idrisi-europeana.json';
import wikidataJson from '../data/blog/al-idrisi-wikidata.json';
import bibliographyJson from '../data/blog/al-idrisi-bibliography.json';
import type {
  BibliographyData,
  BlogPostMeta,
  EuropeanaData,
  FaqItem,
  TocEntry,
  WikidataData,
} from '../types/blog';
import type { TimelineEntry } from './blog';

export const alIdrisiEuropeana = europeanaJson as unknown as EuropeanaData;
export const alIdrisiWikidata = wikidataJson as unknown as WikidataData;
export const alIdrisiBibliography = bibliographyJson as unknown as BibliographyData;

/** Public-domain assets bundled with the site (see public/blog/). */
export const alIdrisiAssets = {
  portrait: {
    src: '/blog/al-idrisi/portrait-sketch.png',
    width: 667,
    height: 817,
    alt: 'A later imaginary sketch of the geographer al-Idrisi as a bearded man in a turban and dark robe, facing slightly to the viewer’s left',
    credit: 'Later imaginary sketch · Public domain · via Wikimedia Commons',
    source: 'https://commons.wikimedia.org/wiki/File:Al-Idrisi,_Sayr_mulhimah_min_al-Sharq_wa-al-Gharb.png',
  },
  hero: {
    src: '/blog/al-idrisi/hero-tabula-rogeriana.jpg',
    width: 1920,
    height: 600,
    alt: 'A wide horizontal band of the Tabula Rogeriana, al-Idrisi’s 1154 world map, with yellow landmasses, dark blue seas, red mountain chains and transliterated place names, shown with north at the bottom',
    credit: 'Konrad Miller, 1928 · Public domain · via Wikimedia Commons',
    source: 'https://commons.wikimedia.org/wiki/File:TabulaRogeriana.jpg',
  },
  og: {
    src: '/blog/al-idrisi-og.jpg',
    width: 1200,
    height: 630,
  },
} as const;

export const alIdrisiPost: BlogPostMeta = {
  slug: 'al-idrisi',
  title: 'Al-Idrisi: The Geographer Who Drew the Known World for a Norman King',
  seoTitle: 'Al-Idrisi: The Geographer Who Drew the Known World for a Norman King',
  headline: 'Al-Idrisi: The Geographer Who Drew the Known World for a Norman King',
  dek: 'Born in Ceuta, educated in Córdoba and employed by a Norman king, al-Idrisi turned travelers’ reports, earlier maps and fifteen years of work into the Tabula Rogeriana — the most accurate world map of the Middle Ages — and a geography so detailed that his account of al-Andalus is still read by historians.',
  description:
    'Al-Idrisi (1100–1165) made the Tabula Rogeriana for Roger II of Sicily and wrote Nuzhat al-mushtaq, the Book of Roger, a medieval world geography.',
  datePublished: '2026-12-23',
  dateModified: '2026-12-23',
  readingMinutes: 26,
  wordCount: 5660,
  category: 'Cartographers in focus',
  tags: [
    'Al-Idrisi',
    'Tabula Rogeriana',
    'Nuzhat al-mushtaq',
    'Medieval cartography',
    'Norman Sicily',
    'Roger II',
  ],
  keywords: [
    'Al-Idrisi',
    'Muhammad al-Idrisi',
    'Tabula Rogeriana',
    'Book of Roger',
    'Nuzhat al-mushtaq',
    'Geographia nubiensis',
    'medieval world map',
    'Roger II of Sicily',
    'Arab geographers',
    'Kitab Rujar',
  ],
  author: {
    name: 'Vintage Maps Archive Editors',
    url: '/about/',
  },
  heroImage: alIdrisiAssets.hero.src,
  heroImageAlt: alIdrisiAssets.hero.alt,
  heroImageCaption:
    'The Tabula Rogeriana, al-Idrisi’s world map of 1154, in Konrad Miller’s 1928 facsimile and Latin transliteration (Weltkarte des Idrisi vom Jahr 1154). North is at the bottom, as in the original; the map was made for Roger II of Sicily. Public domain, via Wikimedia Commons.',
  ogImage: alIdrisiAssets.og.src,
  ogImageAlt:
    'Al-Idrisi: The Geographer Who Drew the Known World for a Norman King — a later sketch of al-Idrisi beside his Tabula Rogeriana',
  featuredMapIds: [
    'iberia-sive-hispania-vetus-in-tres-praecipuas-partes-nec-b81c87',
    'orbis-terrarum-antiquus-in-scholarum-usum-descriptus-b78112',
    'chart-of-the-world-on-mercators-projection-c91997',
    'paraquariae-provinciae-soc-jesu-cum-adiacentib-us-noviss-b96b25',
  ],
  relatedCollectionSlugs: ['world-maps', 'ancient-geography', 'atlases', 'nautical-charts', '16th-century'],
};

/** Section navigation. `id` values must match the headings in the article page. */
export const alIdrisiToc: TocEntry[] = [
  {
    id: 'who-was-al-idrisi',
    label: 'Who was Al-Idrisi?',
    children: [{ id: 'what-al-idrisi-is-known-for', label: 'What Al-Idrisi is known for' }],
  },
  { id: 'early-life', label: 'Early life: Ceuta, Córdoba and the Almoravid world' },
  {
    id: 'palermo-and-roger-ii',
    label: 'Palermo and the court of Roger II',
    children: [{ id: 'commissioning-the-book', label: 'The commission: fifteen years of work' }],
  },
  {
    id: 'tabula-rogeriana',
    label: 'The Tabula Rogeriana: the world map of 1154',
    children: [
      { id: 'how-the-map-is-organized', label: 'How the map is organized' },
      { id: 'north-at-the-bottom', label: 'Why north is at the bottom' },
      { id: 'what-the-map-got-right', label: 'What the map got right and wrong' },
    ],
  },
  {
    id: 'book-of-roger',
    label: 'Nuzhat al-mushtāq: the Book of Roger',
    children: [
      { id: 'the-seven-climes', label: 'The seven climes' },
      { id: 'a-geography-of-everyday-life', label: 'A geography of everyday life' },
    ],
  },
  { id: 'geographia-nubiensis', label: 'From “Nubian geographer” to Geographia nubiensis' },
  { id: 'hispania-and-al-andalus', label: 'Al-Idrisi’s Hispania and al-Andalus' },
  {
    id: 'africa-and-beyond',
    label: 'Africa, Syria and the wider world',
    children: [
      { id: 'the-indian-ocean', label: 'The Indian Ocean and the east' },
      { id: 'beyond-the-mediterranean', label: 'Beyond the Mediterranean' },
    ],
  },
  {
    id: 'how-al-idrisi-worked',
    label: 'How al-Idrisi worked: geography at court',
    children: [{ id: 'sources-and-informants', label: 'Sources, informants and maps' }],
  },
  {
    id: 'legacy',
    label: 'Al-Idrisi’s legacy',
    children: [
      { id: 'ptolemy-and-the-arab-tradition', label: 'Ptolemy and the Arabic geographical tradition' },
      { id: 'early-modern-afterlife', label: 'Print, translation and the early modern afterlife' },
      { id: 'modern-scholarship', label: 'Al-Idrisi in modern scholarship' },
    ],
  },
  { id: 'books', label: 'Al-Idrisi in print: books and editions' },
  { id: 'gallery', label: 'Gallery: Al-Idrisi in European collections' },
  { id: 'timeline', label: 'Timeline of Al-Idrisi’s life and works' },
  { id: 'faq', label: 'Frequently asked questions' },
  { id: 'sources', label: 'Sources and credits' },
];

export const alIdrisiTimeline: TimelineEntry[] = [
  {
    year: 'c. 1100',
    title: 'Born in Ceuta',
    body: 'Abu Abdullah Muhammad al-Idrisi is born in Ceuta, on the North African coast opposite Gibraltar, into a family that claimed descent from the Idrisid sharifs. Some later sources date his birth to 1110; the city was then under Almoravid rule.',
  },
  {
    year: 'c. 1120s',
    title: 'Education in Córdoba and years of travel',
    body: 'Al-Idrisi is educated in Córdoba, the great cultural capital of al-Andalus, where he studies Arabic letters, theology, geography and the sciences. He travels through North Africa and the Mediterranean world, gathering the firsthand knowledge of places and routes that later distinguishes his geography.',
  },
  {
    year: 'c. 1138',
    title: 'Roger II invites him to Palermo',
    body: 'Roger II, the Norman king of Sicily, invites al-Idrisi to his court at Palermo and commissions a geographical survey of the known world. The king’s court brings together Arabic, Greek, Latin and Jewish scholars, and al-Idrisi is set to work collecting reports from travellers and merchants.',
  },
  {
    year: '1138–1154',
    title: 'Fifteen years of compilation',
    body: 'Al-Idrisi and his team interview travellers, consult earlier geographies such as Ptolemy’s, and compare written itineraries with the reports of men who have sailed and traded across the Mediterranean, Africa and Asia. The result is a world map and a companion geographical text.',
  },
  {
    year: '1154',
    title: 'The Tabula Rogeriana is completed',
    body: 'The great world map, known to Europeans as the Tabula Rogeriana, is finished in 1154 and presented to Roger II. Contemporary accounts describe a planisphere engraved on silver as well as the manuscript maps and text that survive. Roger II dies on February 26, 1154, and is succeeded by William I.',
  },
  {
    year: '1154',
    title: 'The Book of Roger',
    body: 'The geography that accompanies the map, Kitāb Nuzhat al-muštāq fī ikhtirāq al-āfāq — “The Entertainment of the Yearning One in the Penetration of the Horizons” — is completed for Roger II. It is often called Kitāb Rujar, the Book of Roger, and organizes the known world into seven climes.',
  },
  {
    year: 'c. 1160',
    title: 'A shorter geography for William I',
    body: 'Al-Idrisi compiles Uns al-muhaj wa-rawḍ al-furaj (“The Comfort of Souls and the Meadow of Refreshment”), an abridged geography for Roger’s successor, William I. It summarizes the larger work and includes a smaller world map.',
  },
  {
    year: 'c. 1165',
    title: 'Death in Sicily',
    body: 'Al-Idrisi dies in Sicily, probably around 1165; some sources give 1166. His writings continue to be copied, quoted and admired by Arabic geographers and historians for centuries.',
  },
  {
    year: '1592',
    title: 'The Arabic editio princeps',
    body: 'The Nuzhat al-muštāq is printed in Arabic in Rome at the Typographia Medicea, more than four centuries after its composition. The edition makes al-Idrisi’s full text available to European Orientalists for the first time.',
  },
  {
    year: '1619',
    title: 'Geographia nubiensis',
    body: 'Gabriel Sionita and Joannes Hesronita publish a Latin translation in Paris as Geographia nubiensis. The title fixes al-Idrisi in European memory as the “Nubian geographer,” even though he was born in Ceuta and worked in Sicily.',
  },
  {
    year: '1796–1799',
    title: 'African and Spanish editions',
    body: 'Johann Melchior Hartmann publishes Edrisii Africa in Göttingen in 1796, and José Antonio Conde publishes a Spanish translation of the description of Spain in Madrid in 1799. The two editions open different regions of the Book of Roger to European readers.',
  },
  {
    year: '1836–1840',
    title: 'Jaubert’s French translation',
    body: 'P. Amédée Jaubert publishes Géographie d’Édrisi in two volumes in Paris. For more than a century it is the version through which most European and American readers encounter al-Idrisi’s geography.',
  },
  {
    year: '1866',
    title: 'Dozy and de Goeje’s critical edition',
    body: 'Reinhart Dozy and Michael Jan de Goeje publish Description de l’Afrique et de l’Espagne in Leiden, with the Arabic text and French translation. Their critical handling of the African and Spanish chapters makes al-Idrisi a working source for modern medievalists.',
  },
  {
    year: '1928',
    title: 'Konrad Miller’s Charta Rogeriana',
    body: 'Konrad Miller publishes a facsimile and Latin transliteration of the world map as Charta Rogeriana — Weltkarte des Idrisi vom Jahr 1154. His reconstruction, with north at the bottom, becomes the most widely reproduced image of al-Idrisi’s map.',
  },
];

export const alIdrisiFaq: FaqItem[] = [
  {
    id: 'faq-who-was-al-idrisi',
    question: 'Who was Al-Idrisi?',
    answer:
      'Abu Abdullah Muhammad al-Idrisi al-Qurtubi al-Hasani as-Sabti (c. 1100–1165/66) was an Arab geographer, cartographer and scholar born in Ceuta and educated in Córdoba. He entered the service of Roger II, the Norman king of Sicily, at Palermo, where he produced the Tabula Rogeriana world map (1154) and the geographical compendium Kitāb Nuzhat al-muštāq, known as the Book of Roger.',
  },
  {
    id: 'faq-tabula-rogeriana',
    question: 'What is the Tabula Rogeriana?',
    answer:
      'The Tabula Rogeriana is al-Idrisi’s world map of 1154, made for Roger II of Sicily. It shows the known world across Asia, Europe and Africa, with south at the top and north at the bottom. It is usually counted the most accurate and detailed world map of the Middle Ages, and it survives through manuscript copies and Konrad Miller’s 1928 facsimile and Latin transliteration, the Charta Rogeriana.',
  },
  {
    id: 'faq-book-of-roger',
    question: 'What is the Book of Roger (Nuzhat al-mushtaq)?',
    answer:
      'Kitāb Nuzhat al-muštāq fī ikhtirāq al-āfāq — “The Entertainment of the Yearning One in the Penetration of the Horizons” — is the geographical text accompanying the Tabula Rogeriana. Written around 1138–1154, it divides the known world into seven climes and seventy regional sections, describing towns, rivers, mountains, peoples, trade, monuments and local curiosities. It is often called Kitāb Rujar, the Book of Roger, in honour of its patron.',
  },
  {
    id: 'faq-nubian-geographer',
    question: 'Why is Al-Idrisi called the “Nubian geographer”?',
    answer:
      'The nickname comes from the Latin title of the 1619 Paris translation, Geographia nubiensis, published by Gabriel Sionita and Joannes Hesronita. European readers assumed the author was a Nubian, and “the Nubian geographer” stuck for centuries. Al-Idrisi was in fact born in Ceuta, educated in Córdoba and worked at the Norman court in Palermo.',
  },
  {
    id: 'faq-did-al-idrisi-copy-ptolemy',
    question: 'Did Al-Idrisi simply copy Ptolemy?',
    answer:
      'No. Al-Idrisi inherited Ptolemy’s division of the world into seven climes and his framework of coordinates, but he did not reproduce the ancient map unchanged. Most famously, where Ptolemy closed the Indian Ocean with a southern land bridge, al-Idrisi showed it as an open sea connected to the Atlantic, and he filled his account with reports from travellers, merchants and pilgrims of his own time.',
  },
  {
    id: 'faq-see-tabula-rogeriana',
    question: 'Where can I see the Tabula Rogeriana today?',
    answer:
      'No copy of the silver planisphere described by medieval chroniclers survives. The map is known from manuscript copies of the Book of Roger and from later reconstructions, above all Konrad Miller’s 1928 facsimile and Latin transliteration, the Charta Rogeriana. Digital versions and early printed editions are held by institutions such as the Bavarian State Library and the Austrian National Library, and highlights are gathered in the gallery above.',
  },
];

/** Sources and further reading notes for the article's Sources section. */
export const alIdrisiSources: Array<{ label: string; href: string; note: string; external?: boolean }> = [
  {
    label: 'Europeana: Al-Idrisi',
    href: 'https://www.europeana.eu/en/collections/person/167421-abu-abdullah-muhammad-al-idrisi-al-qurtubi-al-hasani-as-sabti',
    note: 'The Europeana person collection for Al-Idrisi (agent entity 167421), with records from the Bavarian State Library, the Austrian National Library, the Bodleian Libraries, the National Library of Spain and other institutions.',
    external: true,
  },
  {
    label: 'Europeana Search API',
    href: 'https://api.europeana.eu/',
    note: 'Source of the 32 cached records behind the gallery: the 1928 Charta Rogeriana, prints and editions of the Nuzhat al-muštāq, the 1619 Geographia nubiensis, and editions of the Hispania, Africa and Syria chapters.',
    external: true,
  },
  {
    label: 'Wikidata Q173441',
    href: 'https://www.wikidata.org/wiki/Q173441',
    note: 'Structured biography: dates and places of birth and death, occupations, fields of work, notable works, languages and authority links.',
    external: true,
  },
  {
    label: 'Wikipedia: Muhammad al-Idrisi',
    href: 'https://en.wikipedia.org/wiki/Muhammad_al-Idrisi',
    note: 'Outline of al-Idrisi’s life, his education, his service to Roger II and the principal works (CC BY-SA 4.0).',
    external: true,
  },
  {
    label: 'Wikipedia: Tabula Rogeriana',
    href: 'https://en.wikipedia.org/wiki/Tabula_Rogeriana',
    note: 'Description of the 1154 world map, its orientation, its seventy regional sections and its relation to the Book of Roger (CC BY-SA 4.0).',
    external: true,
  },
  {
    label: 'Wikipedia: Roger II of Sicily',
    href: 'https://en.wikipedia.org/wiki/Roger_II_of_Sicily',
    note: 'Background on the Norman king who commissioned the geography and on the multilingual court at Palermo (CC BY-SA 4.0).',
    external: true,
  },
  {
    label: 'Open Library: al-Idrisi',
    href: 'https://openlibrary.org/authors/OL149346A/al-Idrisi',
    note: 'Works, editions and cover images for al-Idrisi’s own writings and modern studies used in the reading list.',
    external: true,
  },
  {
    label: 'Wikimedia Commons: Tabula Rogeriana',
    href: 'https://commons.wikimedia.org/wiki/Category:Tabula_Rogeriana',
    note: 'Public-domain images of the world map, including Konrad Miller’s 1928 facsimile and related reproductions.',
    external: true,
  },
  {
    label: 'Wikimedia Commons: Al-Idrisi',
    href: 'https://commons.wikimedia.org/wiki/Category:Al-Idrisi',
    note: 'Later portraits and sketches of al-Idrisi, including the imaginary sketch reproduced above.',
    external: true,
  },
];
