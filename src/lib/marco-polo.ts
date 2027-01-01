import { SITE } from '../config/site';
import type { BlogPostMeta } from '../types/blog';
import { absoluteUrl } from './seo';

export const MARCO_POLO_PAGE = {
  path: '/marco-polo-maps-silk-road-route/',
  title: 'Marco Polo Maps (1271–1295): Exploring the Silk Road Through Medieval Cartography',
  seoTitle: 'Marco Polo Maps & the Silk Road Route (1271–1295)',
  description:
    'How Marco Polo’s 24-year journey across Asia reshaped medieval mapmaking — explore his route on an interactive map and browse digitised atlases.',
  datePublished: '2027-01-01',
  dateModified: '2027-01-01',
  author: 'Vintage Maps Archive Editorial',
  section: 'History of cartography',
  readingMinutes: 5,
  hero: {
    src: '/blog/marco-polo/catalan-atlas-1375.jpg',
    width: 1920,
    height: 626,
    alt: 'The Catalan Atlas of 1375, attributed to Abraham Cresques, showing its illuminated parchment panels with portolan rhumb lines, ships, rulers and cities.',
  },
  ogImage: '/blog/marco-polo/marco-polo-og.jpg',
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt:
    'Detail from the 1375 Catalan Atlas showing camels, royal figures, walled cities and rhumb lines on an illuminated portolan chart.',
  keywords: [
    'Marco Polo maps',
    'Silk Road map',
    'medieval cartography',
    'Catalan Atlas',
    'Fra Mauro map',
    'Il Milione',
    'portolan charts',
    'historical atlas',
  ],
  tags: ['Marco Polo', 'Silk Road', 'Medieval maps', 'World maps', 'Atlases'],
} as const;

export const MARCO_POLO_TOC = [
  { id: 'how-marco-polo-changed-medieval-mapmaking', label: 'How Marco Polo changed medieval mapmaking' },
  { id: 'route-breakdown', label: 'Interactive route breakdown' },
  { id: 'overland-vs-maritime', label: 'Overland route vs. maritime return' },
  { id: 'faq', label: 'Frequently asked questions' },
];

export const MARCO_POLO_FAQ = [
  {
    question: 'Did Marco Polo actually draw maps himself?',
    answer:
      'No original maps drawn by Marco Polo are known to survive. Instead, he dictated his memories to writer Rustichello da Pisa while imprisoned in Genoa in 1298. Later cartographers—particularly in Majorca and Venice—mapped his geographic descriptions onto portolan charts and world atlases.',
  },
  {
    question: 'Why do vintage maps of Asia look stretched east-to-west?',
    answer:
      'Medieval European mapmakers lacked accurate longitudinal measurement tools (such as marine chronometers, invented centuries later). Because Polo described journeys in "days traveled," cartographers consistently overestimated the width of Asia, making it appear much closer to Europe by sea.',
  },
  {
    question: 'Where can I browse more digitized medieval atlases?',
    answer:
      'You can explore hundreds of open cultural heritage charts, world maps, and bound folios inside our Vintage Maps Collections and Historical Atlases Archive.',
  },
];

export const MARCO_POLO_CRUMBS = [
  { name: 'Collections', href: '/collections/' },
  { name: 'Atlases & Map Books', href: '/collections/atlases/' },
  { name: MARCO_POLO_PAGE.title, href: MARCO_POLO_PAGE.path },
];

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

/** Article JSON-LD for the Marco Polo maps guide. */
export function marcoPoloArticleJsonLd(canonical: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${canonical}#article`,
    url: canonical,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    headline: MARCO_POLO_PAGE.title,
    description: MARCO_POLO_PAGE.description,
    image: [
      {
        '@type': 'ImageObject',
        url: absoluteUrl(MARCO_POLO_PAGE.ogImage),
        width: MARCO_POLO_PAGE.ogImageWidth,
        height: MARCO_POLO_PAGE.ogImageHeight,
        caption: MARCO_POLO_PAGE.ogImageAlt,
      },
      {
        '@type': 'ImageObject',
        url: absoluteUrl(MARCO_POLO_PAGE.hero.src),
        width: MARCO_POLO_PAGE.hero.width,
        height: MARCO_POLO_PAGE.hero.height,
        caption: 'The Catalan Atlas (1375), attributed to Abraham Cresques and workshop, Bibliothèque nationale de France, Paris. Public domain.',
      },
    ],
    datePublished: MARCO_POLO_PAGE.datePublished,
    dateModified: MARCO_POLO_PAGE.dateModified,
    inLanguage: 'en',
    wordCount: 640,
    timeRequired: `PT${MARCO_POLO_PAGE.readingMinutes}M`,
    articleSection: MARCO_POLO_PAGE.section,
    genre: 'History of cartography',
    keywords: MARCO_POLO_PAGE.keywords.join(', '),
    author: {
      '@type': 'Organization',
      name: MARCO_POLO_PAGE.author,
      url: SITE.url,
    },
    publisher: organizationRef(),
    isAccessibleForFree: true,
    isPartOf: {
      '@type': 'WebSite',
      '@id': `${SITE.url}/#website`,
      name: SITE.name,
      url: SITE.url,
    },
    about: [
      { '@type': 'Thing', name: 'Marco Polo' },
      { '@type': 'Thing', name: 'Silk Road' },
      { '@type': 'Thing', name: 'Medieval cartography' },
      { '@type': 'Thing', name: 'Catalan Atlas' },
      { '@type': 'Thing', name: 'Fra Mauro map' },
    ],
    mentions: [
      { '@type': 'CreativeWork', name: 'Il Milione (The Travels of Marco Polo)' },
      { '@type': 'Person', name: 'Kublai Khan' },
      { '@type': 'Person', name: 'Abraham Cresques' },
      { '@type': 'Person', name: 'Rustichello da Pisa' },
      { '@type': 'Person', name: 'Christopher Columbus' },
    ],
  };
}

/** Card copy for the standalone guide's entry in the /blog/ index listing. */
export const MARCO_POLO_INDEX_CARD = {
  href: MARCO_POLO_PAGE.path,
  title: MARCO_POLO_PAGE.title,
  excerpt: MARCO_POLO_PAGE.description,
  category: 'Interactive route guide',
  published: MARCO_POLO_PAGE.datePublished,
  modified: MARCO_POLO_PAGE.dateModified,
  readingMinutes: MARCO_POLO_PAGE.readingMinutes,
  thumbnail: MARCO_POLO_PAGE.ogImage,
  thumbnailWidth: MARCO_POLO_PAGE.ogImageWidth,
  thumbnailHeight: MARCO_POLO_PAGE.ogImageHeight,
  thumbnailAlt: MARCO_POLO_PAGE.ogImageAlt,
  tags: ['Marco Polo', 'Silk Road'],
} as const;

/** Blog-listing metadata for the standalone guide, used by the /blog/ JSON-LD. */
export function marcoPoloIndexJsonLdPost(): BlogPostMeta {
  return {
    slug: 'marco-polo-maps-silk-road-route',
    path: MARCO_POLO_PAGE.path,
    title: MARCO_POLO_PAGE.title,
    seoTitle: MARCO_POLO_PAGE.seoTitle,
    headline: MARCO_POLO_PAGE.title,
    dek: MARCO_POLO_PAGE.description,
    description: MARCO_POLO_PAGE.description,
    datePublished: MARCO_POLO_PAGE.datePublished,
    dateModified: MARCO_POLO_PAGE.dateModified,
    readingMinutes: MARCO_POLO_PAGE.readingMinutes,
    wordCount: 640,
    category: MARCO_POLO_INDEX_CARD.category,
    tags: [...MARCO_POLO_PAGE.tags],
    keywords: [...MARCO_POLO_PAGE.keywords],
    author: { name: MARCO_POLO_PAGE.author, url: '/about/' },
    heroImage: MARCO_POLO_PAGE.hero.src,
    heroImageAlt: MARCO_POLO_PAGE.hero.alt,
    heroImageCaption:
      'The Catalan Atlas (1375), attributed to Abraham Cresques and workshop, Bibliothèque nationale de France, Paris. Public domain.',
    ogImage: MARCO_POLO_PAGE.ogImage,
    ogImageAlt: MARCO_POLO_PAGE.ogImageAlt,
    featuredMapIds: [],
    relatedCollectionSlugs: ['atlases'],
  };
}

/** FAQPage JSON-LD; the same questions and answers are rendered on the page. */
export function marcoPoloFaqJsonLd(canonical: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${canonical}#faq`,
    url: `${canonical}#faq`,
    mainEntity: MARCO_POLO_FAQ.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}
