/**
 * Editorial data for the William Smith blog article.
 *
 * All third-party data (Europeana, Wikidata/Wikipedia, Open Library) is fetched
 * once at development time by `scripts/fetch-william-smith.mjs` and committed
 * as static JSON in src/data/blog/. Nothing here calls an API at request time.
 */
import europeanaJson from '../data/blog/william-smith-europeana.json';
import wikidataJson from '../data/blog/william-smith-wikidata.json';
import bibliographyJson from '../data/blog/william-smith-bibliography.json';
import type {
  BibliographyData,
  BlogPostMeta,
  EuropeanaData,
  FaqItem,
  TocEntry,
  WikidataData,
} from '../types/blog';
import type { TimelineEntry } from './blog';

export const smithEuropeana = europeanaJson as unknown as EuropeanaData;
export const smithWikidata = wikidataJson as unknown as WikidataData;
export const smithBibliography = bibliographyJson as unknown as BibliographyData;

/** Public-domain hero assets bundled with the site (see public/blog/). */
export const smithAssets = {
  portrait: {
    src: '/blog/william-smith/portrait-reid.jpg',
    width: 771,
    height: 1038,
    alt: 'Painted portrait of Sir William Smith by Sir George Reid: an older, clean-shaven man with round spectacles, thinning hair and a dark coat, seated against a dark background',
    credit: 'Sir George Reid, before 1893 · Public domain · via Wikimedia Commons',
    source: 'https://commons.wikimedia.org/wiki/File:George_Reid_-_William_Smith_lexicographer.jpeg',
  },
  engraving: {
    src: '/blog/william-smith/portrait-graphic-1893.png',
    width: 623,
    height: 743,
    alt: 'Black-and-white engraved portrait of William Smith from The Graphic, 1893, showing him in spectacles and a dark coat',
    credit: 'The Graphic, October 14, 1893 · Public domain · via Wikimedia Commons',
    source: 'https://commons.wikimedia.org/wiki/File:Sir_William_Smith_lexicographer_1.PNG',
  },
  hero: {
    src: '/blog/william-smith/hero-peutinger.jpg',
    width: 1920,
    height: 600,
    alt: 'A wide segment of the Peutinger Table, an ancient Roman road map, in an eighteenth-century engraving showing seas, coastlines, rivers, towns and roads across the eastern Mediterranean and Asia Minor',
    credit: 'Nicolas Bergier, 1728 · Public domain · via Wikimedia Commons',
    source: 'https://commons.wikimedia.org/wiki/File:Table_de_peutinger_Segment_6_12887.jpg',
  },
  og: {
    src: '/blog/william-smith-og.jpg',
    width: 1200,
    height: 630,
  },
} as const;

export const smithPost: BlogPostMeta = {
  slug: 'william-smith',
  title: 'William Smith: The Lexicographer Who Put the Ancient World in Order',
  seoTitle: 'William Smith: The Lexicographer Who Put the Ancient World in Order',
  headline: 'William Smith: The Lexicographer Who Put the Ancient World in Order',
  dek: 'He never held a university chair, yet he organized the Greek and Roman world into dictionaries that Victorian schoolchildren, Oxford dons and modern classicists still consult. This is how a London schoolmaster turned the leading scholars of his age into a reference-work factory — and why his Dictionary of Greek and Roman Geography still repays a closer look.',
  description:
    'William Smith (1813–1893) edited the Dictionary of Greek and Roman Geography, Antiquities and Biography — classical dictionaries still cited today.',
  datePublished: '2026-12-23',
  dateModified: '2026-12-23',
  readingMinutes: 27,
  wordCount: 5861,
  category: 'Classical scholarship',
  tags: [
    'William Smith',
    'Classical dictionaries',
    'Dictionary of Greek and Roman Geography',
    '19th-century scholarship',
    'Ancient geography',
    'Classical reception',
  ],
  keywords: [
    'William Smith',
    'Dictionary of Greek and Roman Geography',
    'Dictionary of Greek and Roman Antiquities',
    'Dictionary of Greek and Roman Biography and Mythology',
    'A Dictionary of Christian Biography',
    'William Smith lexicographer',
    'classical dictionaries',
    'ancient geography',
    '19th-century classical scholarship',
    'history of classics',
  ],
  author: {
    name: 'Vintage Maps Archive Editors',
    url: '/about/',
  },
  heroImage: smithAssets.hero.src,
  heroImageAlt: smithAssets.hero.alt,
  heroImageCaption:
    'A segment of the Peutinger Table, the ancient Roman road map, in the engraving published in Nicolas Bergier’s Histoire des grands chemins de l’Empire romain (1728). Its compressed, schematic world of seas, roads and staging posts is the kind of ancient geography that Smith’s Dictionary of Greek and Roman Geography set out to explain. Public domain, via Wikimedia Commons.',
  ogImage: smithAssets.og.src,
  ogImageAlt:
    'William Smith: The Lexicographer Who Put the Ancient World in Order — Sir George Reid’s portrait beside a Peutinger Table map strip',
  featuredMapIds: [
    'antiqua-urbis-perfecta-imago-accuratissime-delineata-iux-f004f5',
    'plan-de-jerusalem-au-tems-de-jesus-christ-721da1',
    'geography-of-the-bible-87f555',
    'orbis-terrarum-antiquus-in-scholarum-usum-descriptus-b78112',
  ],
  relatedCollectionSlugs: [
    'ancient-geography',
    'atlases',
    '19th-century',
    'city-plans',
    'regional-maps',
  ],
};

/** Section navigation. `id` values must match the headings in the article page. */
export const smithToc: TocEntry[] = [
  { id: 'who-was-william-smith', label: 'Who was William Smith?' },
  {
    id: 'early-life',
    label: 'Early life: Enfield, Hackney and university',
    children: [
      { id: 'a-nonconformist-upbringing', label: 'A Nonconformist upbringing' },
      { id: 'law-classics-and-university-college', label: 'Law, classics and University College' },
    ],
  },
  {
    id: 'antiquities-1842',
    label: 'The Dictionary of Greek and Roman Antiquities',
    children: [
      { id: 'what-antiquities-covered', label: 'What the Antiquities covered' },
      { id: 'from-antiquities-to-biography', label: 'From Antiquities to Biography' },
    ],
  },
  {
    id: 'biography-mythology',
    label: 'Biography and Mythology: a who’s who of antiquity',
    children: [
      { id: 'thirty-five-contributors', label: 'Thirty-five contributors' },
      { id: 'what-the-dictionary-contains', label: 'What the dictionary contains' },
    ],
  },
  {
    id: 'geography-dictionary',
    label: 'The Dictionary of Greek and Roman Geography',
    children: [
      { id: 'two-volumes-1854-1857', label: 'Two volumes, 1854–1857' },
      { id: 'places-people-and-maps', label: 'Places, peoples and maps' },
      { id: 'maps-and-plans-in-the-geography', label: 'Maps and plans in the Geography' },
    ],
  },
  {
    id: 'bible-and-church',
    label: 'The Bible Dictionary and the Christian dictionaries',
    children: [
      { id: 'dictionary-of-the-bible', label: 'A Dictionary of the Bible' },
      { id: 'christian-antiquities', label: 'Dictionary of Christian Antiquities' },
      { id: 'christian-biography', label: 'Dictionary of Christian Biography' },
    ],
  },
  {
    id: 'atlas-and-schoolbooks',
    label: 'The Atlas, schoolbooks and the classroom',
    children: [
      { id: 'principia-and-school-dictionaries', label: 'Principia and the school dictionaries' },
      { id: 'atlas-ancient-geography', label: 'An Atlas of Ancient Geography' },
      { id: 'selling-scholarship', label: 'Selling scholarship to the Victorian public' },
    ],
  },
  { id: 'how-smith-worked', label: 'How Smith worked: editor as impresario' },
  {
    id: 'quarterly-review-and-honors',
    label: 'The Quarterly Review, honors and last years',
    children: [
      { id: 'editor-of-the-quarterly-review', label: 'Editor of the Quarterly Review' },
      { id: 'knighthood-and-death', label: 'Knighthood and death' },
    ],
  },
  {
    id: 'legacy',
    label: 'Smith’s legacy in classics and geography',
    children: [
      { id: 'the-new-smith', label: '“The new Smith”: the Oxford Classical Dictionary' },
      { id: 'public-domain-afterlife', label: 'Public-domain afterlife' },
      { id: 'limits-and-criticism', label: 'Limits and criticism' },
    ],
  },
  { id: 'books', label: 'Smith in print: books and editions' },
  { id: 'gallery', label: 'Gallery: Smith’s dictionaries in European collections' },
  { id: 'timeline', label: 'Timeline of William Smith’s life and works' },
  { id: 'faq', label: 'Frequently asked questions' },
  { id: 'sources', label: 'Sources and credits' },
];

export const smithTimeline: TimelineEntry[] = [
  {
    year: '1813',
    title: 'Born in Enfield',
    body: 'William Smith is born on May 20 in Enfield, north of London, the eldest son of William Smith. His parents are Nonconformists, and his younger brother Philip Smith later wins his own entry in the Dictionary of National Biography.',
  },
  {
    year: '1820s',
    title: 'Madras House school and a solicitor’s office',
    body: 'He attends John Allen’s Madras House school in Hackney, where he is first intended for a theological career. Instead he is articled to a London solicitor and teaches himself Greek and Latin in his spare time.',
  },
  {
    year: '1830',
    title: 'Gray’s Inn and University College',
    body: 'Entered at Gray’s Inn on May 8, 1830, he soon abandons the law for a mastership at University College School. At University College he wins first prizes in Greek and Latin, and from Thomas Hewitt Key he absorbs the teaching principles that later shape his grammars and exercise books.',
  },
  {
    year: '1834',
    title: 'Marriage to Mary Crump',
    body: 'He marries Mary Crump, daughter of James Crump of Birmingham. The marriage gives him the settled domestic base from which he builds his editorial career.',
  },
  {
    year: '1842',
    title: 'A Dictionary of Greek and Roman Antiquities',
    body: 'Smith’s first dictionary is published in London by Taylor and Walton, with much of the text written by Smith himself. It covers law, religion, architecture, warfare and daily life, and its success establishes the model for all his later reference works.',
  },
  {
    year: '1844–1849',
    title: 'Dictionary of Greek and Roman Biography and Mythology',
    body: 'Three volumes appear over five years, running to more than 3,700 pages. Smith assembles thirty-five contributors besides himself, among them Henry Liddell, Benjamin Jowett, George Long, Augustus De Morgan and Leonhard Schmitz.',
  },
  {
    year: '1848',
    title: 'Second edition of the Antiquities',
    body: 'An improved and enlarged second edition of the Antiquities confirms the demand for serious classical reference in English and deepens Smith’s reputation as the leading editor of his generation.',
  },
  {
    year: '1850',
    title: 'First “smaller” school dictionaries',
    body: 'Smith begins issuing compact, affordable dictionaries for schools. The abridgements bring his scholarship into the classroom and create a steady market for later editions on both sides of the Atlantic.',
  },
  {
    year: '1853',
    title: 'The Principia series and the University of London',
    body: 'With the publisher John Murray he begins the Principia series of graded Latin and Greek textbooks, which becomes a fixture of Victorian language teaching. He also becomes classical examiner at the University of London, a post he holds until 1869.',
  },
  {
    year: '1854',
    title: 'Student’s Greece and Geography, volume I',
    body: 'He publishes his own Student’s Greece (A History of Greece, from the Earliest Times to the Roman Conquest) and the first volume of the Dictionary of Greek and Roman Geography. He also begins his annotated eight-volume edition of Gibbon, with the notes of Guizot and Milman, completed the next year.',
  },
  {
    year: '1855',
    title: 'A Latin–English Dictionary',
    body: 'Smith completes his Latin–English Dictionary, based on the work of Forcellini and Freund. At more than 1,200 pages it becomes a standard school and university dictionary and is reissued for some 35 years.',
  },
  {
    year: '1857',
    title: 'Geography completed',
    body: 'The second volume of the Dictionary of Greek and Roman Geography (Iabadius–Zymethus) finishes the two-volume work. Smith is elected to the general committee of the Royal Literary Fund.',
  },
  {
    year: '1860–1863',
    title: 'A Dictionary of the Bible',
    body: 'Three volumes appear between 1860 and 1863 (older reference works often date the set to 1860–65), combining antiquities, biography, geography and natural history. Contributors include J. B. Lightfoot, B. F. Westcott and Bishop Harold Browne.',
  },
  {
    year: '1867',
    title: 'Editor of the Quarterly Review',
    body: 'Smith becomes editor of the Quarterly Review, the long-running London literary and political quarterly, and directs it until his death. The appointment makes him a gatekeeper of Victorian intellectual opinion as well as a textbook publisher.',
  },
  {
    year: '1869',
    title: 'Royal Literary Fund and the Senate',
    body: 'On March 11 he becomes registrar of the Royal Literary Fund, and after retiring as classical examiner he joins the Senate of the University of London.',
  },
  {
    year: '1870',
    title: 'Honorary doctorate from Oxford',
    body: 'Oxford confers an honorary D.C.L. on Smith. He already holds honorary degrees from Glasgow and Leipzig, and a Dublin D.C.L. follows in 1890.',
  },
  {
    year: '1875',
    title: 'Christian Antiquities and the Atlas',
    body: 'The first volume of A Dictionary of Christian Antiquities, edited with Archdeacon Samuel Cheetham, appears; the second follows in 1880. In the same year Smith completes An Atlas of Ancient Geography, Biblical and Classical with Sir George Grove.',
  },
  {
    year: '1877–1887',
    title: 'A Dictionary of Christian Biography',
    body: 'Four volumes of A Dictionary of Christian Biography, Literature, Sects and Doctrines appear under Smith and Henry Wace, carrying the dictionary method into the writers, sects and controversies of the early Church.',
  },
  {
    year: '1890',
    title: 'Third edition of the Antiquities',
    body: 'A third edition of the Antiquities, revised and enlarged by William Wayte and George E. Marindin, is published by John Murray and roughly doubles the length of the original book. Smith receives an honorary D.C.L. from Dublin.',
  },
  {
    year: '1892',
    title: 'Knighted',
    body: 'Smith accepts a knighthood at the age of 79. According to his Dictionary of National Biography notice, he did so reluctantly, after a lifetime of service to classical learning and letters.',
  },
  {
    year: '1893',
    title: 'Death in London',
    body: 'Smith dies in London on October 7, 1893, and is buried in a family grave on the eastern side of Highgate Cemetery. A revised, much enlarged edition of the Antiquities had appeared in 1890, and The Graphic publishes an engraved portrait of him the following week.',
  },
  {
    year: '1949',
    title: '“The new Smith”: the Oxford Classical Dictionary',
    body: 'Oxford University Press publishes the first edition of the Oxford Classical Dictionary, immediately hailed as “the new Smith.” It becomes the standard one-volume classical reference in English.',
  },
  {
    year: '2005',
    title: 'The Geography reissued again',
    body: 'The Dictionary of Greek and Roman Geography is reissued once more, a sign that Smith’s two-volume gazetteer of the ancient world still finds readers more than a century after his death.',
  },
];

export const smithFaq: FaqItem[] = [
  {
    id: 'faq-who-was-william-smith',
    question: 'Who was William Smith?',
    answer:
      'Sir William Smith (1813–1893) was an English lexicographer, classical scholar and editor, best known for the Dictionary of Greek and Roman Antiquities (1842), the Dictionary of Greek and Roman Biography and Mythology (1844–49) and the Dictionary of Greek and Roman Geography (1854–57). He also produced school dictionaries, the Principia language series, Bible and church-history dictionaries, and edited the Quarterly Review from 1867 until his death.',
  },
  {
    id: 'faq-geography-dictionary',
    question: 'What is the Dictionary of Greek and Roman Geography?',
    answer:
      'It is a two-volume gazetteer of the ancient world edited by William Smith, with the first volume published in 1854 and the second in 1857. It describes countries, regions, towns, cities and physical features named in Greek and Latin literature and the Bible, combining detailed articles with woodcut maps and plans. In his preface Smith wrote that it was “designed mainly to illustrate the Greek and Roman writers, and to enable a diligent student to read them in the most profitable manner.”',
  },
  {
    id: 'faq-did-smith-write-himself',
    question: 'Did William Smith write the dictionaries himself?',
    answer:
      'He wrote much of the first Antiquities himself, but the later dictionaries were collaborative. The Biography and Mythology lists thirty-five contributors besides Smith, including Henry Liddell, Benjamin Jowett, George Long, Augustus De Morgan and Leonhard Schmitz, and the Geography and later works drew on similar teams of scholars. Smith’s gift lay in planning, commissioning, editing and marketing as much as in writing.',
  },
  {
    id: 'faq-geography-maps',
    question: 'Why do maps matter in Smith’s classical dictionaries?',
    answer:
      'Smith and his publishers understood that readers needed to see what they were reading about. The Dictionary of Greek and Roman Geography included maps and city plans — the British Library’s digitized copy preserves plans of the Pnyx at Athens, Actium, Carthage, Constantinople and other sites — and in 1875 Smith completed an Atlas of Ancient Geography, Biblical and Classical with George Grove. These maps turned literary references into places a student could find.',
  },
  {
    id: 'faq-legacy',
    question: 'What is William Smith’s legacy in classical studies?',
    answer:
      'Smith’s dictionaries became the standard English-language reference works of the later nineteenth century and were revised, abridged and translated for decades. The first Oxford Classical Dictionary (1949) was hailed as “the new Smith”, and his works remain in the public domain and online. Modern scholars note their limits — they predate discoveries such as the decipherment of Linear B and are shaped by nineteenth-century assumptions — but they remain a record of how the Victorian world organized classical knowledge.',
  },
];

/** Sources and further reading notes for the article's Sources section. */
export const smithSources: Array<{ label: string; href: string; note: string; external?: boolean }> = [
  {
    label: 'Europeana: William Smith',
    href: 'https://www.europeana.eu/en/collections/person/168187-william-smith',
    note: 'The Europeana person collection for William Smith (agent entity 168187), with records from the Austrian National Library, the National Library of Spain, the British Library and other institutions.',
    external: true,
  },
  {
    label: 'Europeana Search API',
    href: 'https://api.europeana.eu/',
    note: 'Source of the 23 cached records behind the gallery: 13 linked to the person entity and 10 selected from targeted searches for Smith’s dictionaries, including the British Library map plates from the Dictionary of Greek and Roman Geography.',
    external: true,
  },
  {
    label: 'Wikidata Q559411',
    href: 'https://www.wikidata.org/wiki/Q559411',
    note: 'Structured biography: dates and places of birth and death, citizenship, occupations, education, languages and portrait files.',
    external: true,
  },
  {
    label: 'Wikipedia: William Smith (lexicographer)',
    href: 'https://en.wikipedia.org/wiki/William_Smith_(lexicographer)',
    note: 'Outline of Smith’s life, the sequence of his dictionaries, schoolbooks and honors (CC BY-SA 4.0).',
    external: true,
  },
  {
    label: 'Wikipedia: Dictionary of Greek and Roman Geography',
    href: 'https://en.wikipedia.org/wiki/Dictionary_of_Greek_and_Roman_Geography',
    note: 'Publication history of the two-volume geography, Smith’s preface and details of its later editions and facsimiles (CC BY-SA 4.0).',
    external: true,
  },
  {
    label: 'Wikipedia: Dictionary of Greek and Roman Biography and Mythology',
    href: 'https://en.wikipedia.org/wiki/Dictionary_of_Greek_and_Roman_Biography_and_Mythology',
    note: 'The three volumes, the thirty-five contributors, the scope of the biographies and modern assessments of the work (CC BY-SA 4.0).',
    external: true,
  },
  {
    label: 'Wikipedia: A Dictionary of Greek and Roman Antiquities',
    href: 'https://en.wikipedia.org/wiki/A_Dictionary_of_Greek_and_Roman_Antiquities',
    note: 'Editions from 1842 to 1890, coverage and the later abridgements and revisions (CC BY-SA 4.0).',
    external: true,
  },
  {
    label: 'Dictionary of National Biography: Smith, William (1813–1893)',
    href: 'https://en.wikisource.org/wiki/Dictionary_of_National_Biography,_1885-1900/Smith,_William_(1813-1893)',
    note: 'Edgar Cardew Marchant’s 1898 memoir, the fullest contemporary account of Smith’s education, publications, offices, marriage and death (public domain).',
    external: true,
  },
  {
    label: '1911 Encyclopædia Britannica: Smith, Sir William',
    href: 'https://en.wikisource.org/wiki/1911_Encyclop%C3%A6dia_Britannica/Smith,_Sir_William',
    note: 'A concise summary of Smith’s career and the ecclesiastical dictionaries, written soon after his death (public domain).',
    external: true,
  },
  {
    label: 'Open Library: William Smith',
    href: 'https://openlibrary.org/authors/OL840316A/William_Smith',
    note: 'Works, editions and cover images for Smith’s own books and modern studies used in the reading list.',
    external: true,
  },
  {
    label: 'Wikimedia Commons',
    href: 'https://commons.wikimedia.org/wiki/Category:William_Smith_(lexicographer)',
    note: 'Portraits of Smith, including Sir George Reid’s painting and the 1893 engraving from The Graphic.',
    external: true,
  },
];
