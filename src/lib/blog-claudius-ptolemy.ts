/**
 * Editorial data for the Claudius Ptolemy blog article.
 *
 * All third-party data (Europeana, Wikidata/Wikipedia, Open Library) is fetched
 * once at development time by `scripts/fetch-claudius-ptolemy.mjs` and committed
 * as static JSON in src/data/blog/. Nothing here calls an API at request time.
 */
import europeanaJson from '../data/blog/claudius-ptolemy-europeana.json';
import wikidataJson from '../data/blog/claudius-ptolemy-wikidata.json';
import bibliographyJson from '../data/blog/claudius-ptolemy-bibliography.json';
import type {
  BibliographyData,
  BlogPostMeta,
  EuropeanaData,
  FaqItem,
  TocEntry,
  WikidataData,
} from '../types/blog';
import type { TimelineEntry } from './blog';

export const ptolemyEuropeana = europeanaJson as unknown as EuropeanaData;
export const ptolemyWikidata = wikidataJson as unknown as WikidataData;
export const ptolemyBibliography = bibliographyJson as unknown as BibliographyData;

/** Public-domain hero assets bundled with the site (see public/blog/). */
export const ptolemyAssets = {
  portrait: {
    src: '/blog/claudius-ptolemy/portrait-de-bry.jpg',
    width: 1173,
    height: 1527,
    alt: 'Engraved portrait of Claudius Ptolemy from a sixteenth-century book frontispiece: a bearded man in a broad hat and heavy robe, holding a geometrical diagram',
    credit: 'Theodor de Bry, 1596 · Public domain · via Wikimedia Commons',
    source: 'https://commons.wikimedia.org/wiki/File:Ptolemy_16century.jpg',
  },
  hero: {
    src: '/blog/claudius-ptolemy/hero-ulm-1482.jpg',
    width: 1920,
    height: 600,
    alt: 'A wide detail of Ptolemy’s world map from the 1482 Ulm edition of the Cosmographia, showing Europe, Africa and Asia inside a curved latitude-longitude grid, with deep blue seas and a red equatorial band',
    credit: 'Ulm, 1482 · Public domain · via Wikimedia Commons',
    source: 'https://commons.wikimedia.org/wiki/File:1482_Ulm_Ptolemy_World_Map.jpg',
  },
  og: {
    src: '/blog/claudius-ptolemy-og.jpg',
    width: 1200,
    height: 630,
  },
} as const;

export const ptolemyPost: BlogPostMeta = {
  slug: 'claudius-ptolemy',
  title: 'Claudius Ptolemy: The Astronomer-Geographer Who Mapped the Known World',
  seoTitle: 'Claudius Ptolemy: The Astronomer-Geographer Who Mapped the Known World',
  headline: 'Claudius Ptolemy: The Astronomer-Geographer Who Mapped the Known World',
  dek: 'He catalogued the stars, gave the ancient world a grid of latitude and longitude, and wrote the book that taught Renaissance Europe how to draw a map. This is how a second-century scholar in Roman Egypt turned the heavens and the known earth into mathematics — and why his maps were still being re-engraved when Mercator set out to correct them.',
  description:
    'Claudius Ptolemy (c. 100–170) wrote the Almagest and Geography, giving the ancient world its stars, coordinates and maps.',
  datePublished: '2026-12-23',
  dateModified: '2026-12-23',
  readingMinutes: 28,
  wordCount: 6158,
  category: 'Ancient geography',
  tags: [
    'Claudius Ptolemy',
    'Ptolemy’s Geography',
    'Almagest',
    'Tetrabiblos',
    'Ancient astronomy',
    'History of cartography',
  ],
  keywords: [
    'Claudius Ptolemy',
    'Ptolemy',
    'Ptolemy’s Geography',
    'Almagest',
    'Tetrabiblos',
    'Ptolemy world map',
    'Ptolemaic system',
    'ancient astronomy',
    'history of cartography',
    'Alexandria',
  ],
  author: {
    name: 'Vintage Maps Archive Editors',
    url: '/about/',
  },
  heroImage: ptolemyAssets.hero.src,
  heroImageAlt: ptolemyAssets.hero.alt,
  heroImageCaption:
    'Ptolemy’s world map from the 1482 Ulm edition of the Cosmographia, printed by Lienhart Holle and edited by Nicolaus Germanus. The map translates the coordinates of the Geography into a curved grid encompassing Europe, Africa and Asia, with the Indian Ocean enclosed by a southern land bridge. Public domain, via Wikimedia Commons.',
  ogImage: ptolemyAssets.og.src,
  ogImageAlt:
    'Claudius Ptolemy: The Astronomer-Geographer Who Mapped the Known World — Theodor de Bry’s portrait beside a detail of the 1482 Ulm world map',
  featuredMapIds: [
    'orbis-terrarum-antiquus-in-scholarum-usum-descriptus-b78112',
    'geography-of-the-bible-87f555',
    'antiqua-urbis-perfecta-imago-accuratissime-delineata-iux-f004f5',
    'hispaniae-regnvm-material-cartografico-5d0f6e',
  ],
  relatedCollectionSlugs: [
    'ancient-geography',
    'world-maps',
    'atlases',
    '16th-century',
    'celestial-maps',
  ],
};

/** Section navigation. `id` values must match the headings in the article page. */
export const ptolemyToc: TocEntry[] = [
  {
    id: 'who-was-claudius-ptolemy',
    label: 'Who was Claudius Ptolemy?',
    children: [{ id: 'what-ptolemy-is-known-for', label: 'What Ptolemy is known for' }],
  },
  {
    id: 'life-in-alexandria',
    label: 'Life in Roman Alexandria',
    children: [
      { id: 'a-greek-scholar-in-roman-egypt', label: 'A Greek scholar in Roman Egypt' },
      { id: 'the-evidence-of-the-works', label: 'The evidence of the works' },
    ],
  },
  {
    id: 'almagest',
    label: 'The Almagest: astronomy as a mathematical system',
    children: [
      { id: 'architecture-of-the-heavens', label: 'The architecture of the heavens' },
      { id: 'star-catalogue-and-equant', label: 'The star catalogue and the equant' },
      { id: 'why-the-almagest-lasted', label: 'Why the Almagest lasted' },
    ],
  },
  {
    id: 'geography',
    label: 'The Geography: coordinates for the known world',
    children: [
      { id: 'books-one-to-eight', label: 'Books I–VIII' },
      { id: 'latitude-longitude-prime-meridian', label: 'Latitude, longitude and the prime meridian' },
      { id: 'three-projections', label: 'Three ways to flatten a sphere' },
      { id: 'what-the-maps-got-wrong', label: 'What the maps got wrong' },
    ],
  },
  {
    id: 'tetrabiblos',
    label: 'The Tetrabiblos: astrology as natural philosophy',
    children: [
      { id: 'astronomy-versus-astrology', label: 'Astronomy versus astrology' },
      { id: 'four-books-and-their-legacy', label: 'The four books and their legacy' },
    ],
  },
  {
    id: 'other-works',
    label: 'The Analemma, Handy Tables and other works',
    children: [
      { id: 'analemma-and-handy-tables', label: 'Analemma and Handy Tables' },
      { id: 'optics-harmonics-planetary-hypotheses', label: 'Optics, Harmonics and Planetary Hypotheses' },
    ],
  },
  {
    id: 'afterlife',
    label: 'From Alexandria to the Renaissance',
    children: [
      { id: 'arabic-and-latin-transmission', label: 'Arabic and Latin transmission' },
      { id: 'geography-returns-to-europe', label: 'The Geography returns to Europe' },
      { id: 'print-columbus-and-mercator', label: 'Print, Columbus and Mercator' },
    ],
  },
  {
    id: 'legacy',
    label: 'What Ptolemy got wrong — and why he still matters',
    children: [
      { id: 'errors-and-criticisms', label: 'Errors and criticisms' },
      { id: 'ptolemaic-legacy', label: 'The Ptolemaic legacy' },
    ],
  },
  { id: 'books', label: 'Ptolemy in print: books and editions' },
  { id: 'gallery', label: 'Gallery: Ptolemy in European collections' },
  { id: 'timeline', label: 'Timeline of Ptolemy’s life and works' },
  { id: 'faq', label: 'Frequently asked questions' },
  { id: 'sources', label: 'Sources and credits' },
];

export const ptolemyTimeline: TimelineEntry[] = [
  {
    year: 'c. 100',
    title: 'Born in Roman Egypt',
    body: 'Claudius Ptolemy is born, probably in Ptolemais Hermiou in the Thebaid (Upper Egypt), according to a tradition reported by later Byzantine writers. Almost nothing else about his family or education is recorded; his working life is tied to Alexandria.',
  },
  {
    year: 'c. 127',
    title: 'Earliest dated astronomical observation',
    body: 'The Almagest preserves an observation from 127 CE, the earliest date securely associated with Ptolemy. Further observations through the 130s and early 140s provide the empirical backbone of his astronomical work.',
  },
  {
    year: 'c. 140–150',
    title: 'The Almagest',
    body: 'Ptolemy completes the thirteen books of the Mathēmatikē Syntaxis, later known by its Arabic title as the Almagest. It sets out a geometrical, geocentric astronomy with epicycles, eccentrics and the equant, and includes a catalogue of 1,022 stars.',
  },
  {
    year: 'c. 147',
    title: 'The Canobic Inscription',
    body: 'A summary of astronomical parameters is set up at Canopus in the name of Ptolemy and survives in a manuscript copy. It reflects his work on planetary models and the physical dimensions of the heavens.',
  },
  {
    year: 'c. 150',
    title: 'The Geography',
    body: 'Ptolemy completes the eight books of the Geography, listing roughly 8,000 places by latitude and longitude and describing how to project the known world onto a flat map. The work is revised in later copies.',
  },
  {
    year: 'c. 150–160',
    title: 'Tetrabiblos and the shorter treatises',
    body: 'The four books of the Tetrabiblos, or Quadripartitum, attempt to give astrology a reasoned natural-philosophical basis. The Analemma, Handy Tables, Planetary Hypotheses, Optics and Harmonics belong to roughly the same period.',
  },
  {
    year: 'c. 170',
    title: 'Death in Alexandria',
    body: 'Ptolemy dies, according to later tradition, in Alexandria around 170 CE. None of his works gives a reliable autobiography, and no contemporary likeness or tomb is known.',
  },
  {
    year: '9th century',
    title: 'Translation into Arabic',
    body: 'Scholars in Baghdad and elsewhere in the Islamic world translate and comment on the Almagest, Geography, Tetrabiblos and Optics. The Arabic title al-Majisti gives the Almagest its familiar name in Latin Europe.',
  },
  {
    year: '1175',
    title: 'The Almagest reaches Latin Europe',
    body: 'Gerard of Cremona translates the Almagest into Latin from Arabic in Toledo, making Ptolemy’s astronomy directly available to university scholars in the West.',
  },
  {
    year: '1406–1409',
    title: 'The Geography translated into Latin',
    body: 'Jacopo d’Angelo translates Ptolemy’s Geography into Latin in Florence. The Greek text had been almost unknown in the Latin West for centuries; the translation sparks a cartographic revolution.',
  },
  {
    year: '1477–1478',
    title: 'First printed maps',
    body: 'The Geography is printed with engraved maps in Bologna (1477) and Rome (1478). Ptolemy’s coordinate tables become the basis of the first printed atlases.',
  },
  {
    year: '1482',
    title: 'Ulm and Rome editions',
    body: 'Two landmark editions appear in 1482: Nicolaus Germanus’s woodcut Cosmographia printed at Ulm, and Arnoldus Buckinck’s copper-engraved Geography printed at Rome. Their maps circulate across Europe.',
  },
  {
    year: '1543',
    title: 'Copernicus and the heliocentric challenge',
    body: 'Nicolaus Copernicus publishes De revolutionibus, placing the Sun at the center of the planetary system. He still uses much of Ptolemy’s mathematical apparatus, but the geocentric framework begins its long retreat.',
  },
  {
    year: '1562',
    title: 'Commandino restores the Analemma',
    body: 'Federico Commandino publishes his restoration and commentary on Ptolemy’s Analemma in Rome, recovering the geometrical method behind sundials and the projection of celestial circles.',
  },
  {
    year: '1578',
    title: 'Mercator re-engraves Ptolemy',
    body: 'Gerardus Mercator publishes a new edition of Ptolemy’s Geography in Cologne, with maps re-engraved for the sixteenth century. He keeps Ptolemy’s ancient authority while measuring it against modern discoveries.',
  },
  {
    year: '1854–1857',
    title: 'Ptolemy in Smith’s classical dictionary',
    body: 'William Smith’s Dictionary of Greek and Roman Geography appears in two volumes, organizing the ancient world alphabetically and relying on Ptolemaic place names, regions and coordinates throughout.',
  },
  {
    year: '1984–2000',
    title: 'Modern translations',
    body: 'G. J. Toomer’s English Almagest appears in 1984 (reissued 1998), and J. L. Berggren and Alexander Jones publish their annotated translation of the Geography’s theoretical chapters in 2000. Ptolemy becomes newly accessible to English-speaking readers.',
  },
];

export const ptolemyFaq: FaqItem[] = [
  {
    id: 'faq-who-was-claudius-ptolemy',
    question: 'Who was Claudius Ptolemy?',
    answer:
      'Claudius Ptolemy (c. 100–c. 170 CE) was a Greco-Roman astronomer, geographer and mathematician who worked in Alexandria under the Roman Empire. He wrote the Almagest, the most influential astronomical textbook of antiquity; the Geography, which organized the known world by latitude and longitude; the Tetrabiblos on astrology; and shorter works on optics, music, sundials and planetary models. Almost nothing is known of his life outside his books.',
  },
  {
    id: 'faq-what-is-the-almagest',
    question: 'What is the Almagest?',
    answer:
      'The Almagest is Ptolemy’s thirteen-book treatise on mathematical astronomy, completed around 150 CE and originally titled Mathēmatikē Syntaxis. It presents a geocentric model of the heavens built from deferents, epicycles, eccentrics and the equant, explains how to predict planetary positions, and includes a catalogue of 1,022 stars. Its Arabic title, al-Majisti, became the Almagest in Latin.',
  },
  {
    id: 'faq-what-is-ptolemys-geography',
    question: 'What is Ptolemy’s Geography?',
    answer:
      'The Geography is an eight-book treatise on mapmaking and the known world, completed around 150 CE. Books II–VII list roughly 8,000 places by latitude and longitude; Book I discusses the projection of a spherical world onto a flat map, and Book VIII describes regional maps. No maps by Ptolemy survive, but the coordinates allowed Byzantine and Renaissance scholars to reconstruct them, and the Latin translation of 1406–09 helped inspire the age of exploration.',
  },
  {
    id: 'faq-was-ptolemy-egyptian',
    question: 'Was Ptolemy Egyptian or Greek?',
    answer:
      'Ptolemy was a Greek-speaking subject of the Roman Empire who lived in Egypt. Later sources say he was born in Ptolemais Hermiou in Upper Egypt, and his name “Claudius” suggests Roman citizenship, perhaps granted to an ancestor. His language, education and intellectual world were Greek, while his home was the Roman province of Egypt. The familiar bearded portrait is a sixteenth-century invention, not a likeness from life.',
  },
  {
    id: 'faq-why-is-ptolemy-controversial',
    question: 'Why is Ptolemy controversial?',
    answer:
      'Ptolemy’s models dominated astronomy for more than a millennium, but some of his observations do not match what his instruments could have measured, and several appear to be adapted from earlier sources. Robert R. Newton’s 1977 book The Crime of Claudius Ptolemy called this fraud; most modern historians reject that sweeping verdict and treat the problems as a mixture of error, rounding and ancient conventions of proof. His geocentric cosmology and astrological Tetrabiblos are also superseded, even though his mathematical and geographical methods remain foundational.',
  },
  {
    id: 'faq-ptolemy-mercator-smith',
    question: 'How did Ptolemy influence Mercator and William Smith?',
    answer:
      'Gerardus Mercator worked within the Ptolemaic tradition of coordinates and projections and published a new edition of Ptolemy’s Geography in 1578 with maps re-engraved for his own century. Three centuries later, William Smith’s Dictionary of Greek and Roman Geography (1854–57) relied on Ptolemaic place names and descriptions to organize the ancient world for Victorian readers.',
  },
];

/** Sources and further reading notes for the article's Sources section. */
export const ptolemySources: Array<{ label: string; href: string; note: string; external?: boolean }> = [
  {
    label: 'Europeana: Claudius Ptolemy',
    href: 'https://www.europeana.eu/en/collections/person/166873-ptolemy',
    note: 'The Europeana person collection for Claudius Ptolemy (agent entity 166873), with maps and editions from the Herzog August Library, Baden State Library, Bavarian State Library, Virtual Library of Bibliographical Heritage and other institutions.',
    external: true,
  },
  {
    label: 'Europeana Search API',
    href: 'https://api.europeana.eu/',
    note: 'Source of the cached records behind the gallery: the person entity returns 487 records, from which 22 maps and editions were retained and 18 are highlighted.',
    external: true,
  },
  {
    label: 'Wikidata Q34943',
    href: 'https://www.wikidata.org/wiki/Q34943',
    note: 'Structured biography: dates, places, citizenship, occupations, fields, languages, notable works and cross-references to Gerardus Mercator (Q6353) and William Smith (Q559411).',
    external: true,
  },
  {
    label: 'Wikipedia: Ptolemy',
    href: 'https://en.wikipedia.org/wiki/Ptolemy',
    note: 'Overview of Ptolemy’s life, the canon of his works and his reception in Byzantine, Islamic and Western science (CC BY-SA 4.0).',
    external: true,
  },
  {
    label: 'Wikipedia: Geography (Ptolemy)',
    href: 'https://en.wikipedia.org/wiki/Geography_(Ptolemy)',
    note: 'Structure, sources, coordinate system, projections and transmission of the eight-book Geography (CC BY-SA 4.0).',
    external: true,
  },
  {
    label: 'Wikipedia: Almagest',
    href: 'https://en.wikipedia.org/wiki/Almagest',
    note: 'The thirteen books, the Ptolemaic system, the star catalogue and the work’s influence on later astronomy (CC BY-SA 4.0).',
    external: true,
  },
  {
    label: 'Wikipedia: Tetrabiblos',
    href: 'https://en.wikipedia.org/wiki/Tetrabiblos',
    note: 'The four books of Ptolemy’s astrology, their argument and their long reception (CC BY-SA 4.0).',
    external: true,
  },
  {
    label: 'Open Library: Ptolemy',
    href: 'https://openlibrary.org/authors/OL45265A/Ptolemy',
    note: 'Works, editions and cover images used in the reading list, from early printed editions to modern translations and scholarship.',
    external: true,
  },
  {
    label: 'Wikimedia Commons: Ptolemy',
    href: 'https://commons.wikimedia.org/wiki/Category:Ptolemy',
    note: 'Portraits and maps associated with Ptolemy, including Theodor de Bry’s 1596 portrait and the 1482 Ulm world map.',
    external: true,
  },
];
