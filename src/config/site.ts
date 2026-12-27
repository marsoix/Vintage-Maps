import taxonomyData from '../data/taxonomy.json';

export interface NavItem {
  label: string;
  href: string;
}

export interface TagDefinition {
  name: string;
  slug: string;
  description: string;
}

/**
 * Canonical URL comes from `site` in astro.config.mjs at build time.
 * Set the SITE_URL environment variable for your host (or edit the
 * fallback in astro.config.mjs) and everything else follows.
 */
const siteUrl = (import.meta.env.SITE || 'https://vintagemaps.online').replace(/\/$/, '');

/**
 * Single source of truth for the site's identity, navigation and interface copy.
 * To reuse this project for another cultural-data niche, change this file and
 * replace src/data/items.json. Nothing else in the UI needs to change.
 */
export const SITE = {
  name: 'Vintage Maps Archive',
  shortName: 'Vintage Maps',
  tagline: 'Historical cartography from the age of exploration.',
  description:
    'A curated archive of vintage maps, atlases, nautical charts and city plans from open European cultural heritage collections. Browse by era, country, category and license.',
  url: siteUrl,
  locale: 'en_US',
  language: 'en',
  themeColor: '#2e5e54',
  ogImage: '/og-default.jpg',
  twitterHandle: '',
  pinterestVerification: '',
  itemsPerPage: 12,
  minItemsForCollection: 2,
  nav: [
    { label: 'Gallery', href: '/' },
    { label: 'Collections', href: '/collections/' },
    { label: 'Blog', href: '/blog/' },
    { label: 'About', href: '/about/' },
  ] as NavItem[],
  /** Main editorial copy, kept here so the homepage can be re-themed in one file. */
  copy: {
    heroEyebrow: 'Open cultural heritage · Est. 2026',
    headerKicker: 'Maps & Atlases',
    openHeritage: 'Open heritage',
    heroTitleBefore: 'The',
    heroTitleAccent: 'vintage',
    heroTitleAfter: 'map archive.',
    heroPrimaryCta: 'Browse the archive',
    heroSecondaryCta: 'Curated collections',
    popularLabel: 'Popular',
    allCollections: 'All collections',
    galleryEyebrow: 'The archive',
    galleryTitle: 'Browse every map',
    galleryIntro:
      'Search by title, institution or place. Combine category, era, country and license filters to narrow the archive.',
    collectionsEyebrow: 'Curated paths',
    collectionsTitle: 'Collections to wander',
    aboutEyebrow: 'About the archive',
    aboutTitle: 'A working archive of historical cartography.',
    readMore: 'Read more about the project',
    statWorks: 'Maps',
    statCountries: 'Countries',
    statYears: 'Years',
  },
  ui: {
    searchPlaceholder: 'Search title, institution or place…',
    searchLabel: 'Search the archive',
    filtersLabel: 'Refine the archive',
    filterTag: 'Category',
    filterDecade: 'Era',
    filterCountry: 'Country',
    filterLicense: 'License',
    allTags: 'All categories',
    allDecades: 'All eras',
    allCountries: 'All countries',
    allLicenses: 'All licenses',
    activeFilters: 'Active',
    clearFilters: 'Clear filters',
    works: 'maps',
    of: 'of',
    loadMore: 'Load more maps',
    loadingIndex: 'Loading the rest of the archive…',
    noResultsTitle: 'No maps match those filters',
    noResultsBody: 'Try a broader search or clear the filters to see the whole archive.',
    quickView: 'Quick view',
    save: 'Save',
    viewDetails: 'View full record',
    openSource: 'Open source record',
    relatedTitle: 'Related vintage maps',
    backToArchive: 'Back to the archive',
    close: 'Close',
    skipToContent: 'Skip to content',
  },
} as const;

/** Tag metadata lives in src/data/taxonomy.json so the extractor can share it. */
export const TAGS: TagDefinition[] = taxonomyData.tags.map(({ name, slug, description }) => ({
  name,
  slug,
  description,
}));

/** Curated intros for era collections. Unknown eras get an auto-generated intro. */
export const DECADE_BLURBS: Record<string, string> = {
  '15th Century':
    'Incunabula and reconstructed classical geography, printed just as Europeans began to redraw the known world.',
  '16th Century':
    'The age of discovery: expanding coastlines, new continents and the first printed atlases turned cartography into a European enterprise.',
  '17th Century':
    'The Dutch golden age of mapmaking, when engraved atlases, wall maps and sea charts became both tools and luxury objects.',
  '18th Century':
    'Enlightenment surveys, measured coastlines and imperial ambition produced maps of unprecedented precision and scope.',
  '19th Century':
    'Lithography, national surveys and railway networks made maps cheap, accurate and everywhere.',
  '1900s':
    'Early twentieth-century cartography, still shaped by military surveys and the great atlas houses.',
  '1910s':
    'Wartime mapping and aerial observation pushed terrain representation into a new technical era.',
  '1920s':
    'Interwar motoring, tourism and aviation created a boom in colourful route and road maps.',
  '1930s':
    'Modernist design met cartography in travel maps, pictorial plans and streamlined atlas covers.',
  '1940s':
    'Wartime intelligence, invasion maps and postwar reconstruction made the decade one of intense map production.',
  '1950s':
    'Mass tourism, motorways and new national atlases brought cartography into everyday life.',
  '1960s':
    'Specialist thematic maps, educational atlases and early computer plotting began to change the craft.',
  '1970s':
    'The last great age of the printed map: bold offset colour, metrication, new nations and the first Landsat and GPS-era tools.',
  '1980s':
    'Digital cartography arrives in the drawing office while glossy road atlases and city plans reach their widest audience.',
  '1990s':
    'Satellite navigation, desktop GIS and the first web maps begin to redraw how maps are made and used.',
  '2000s':
    'Web mapping, satellite imagery and open data turn the map from a printed sheet into a live, searchable layer.',
  '2010s':
    'Smartphones, open street data and interactive cartography put a map in every pocket — and keep vintage paper maps in demand.',
  'Early Maps':
    'Rare cartographic fragments from the earliest centuries of European print and manuscript culture.',
  Undated:
    'Maps whose date is not recorded in the source metadata, gathered here for further research.',
};

export const LICENSE_ORDER = [
  'CC0',
  'Public Domain',
  'CC BY',
  'CC BY-SA',
  'CC BY-NC',
  'Open License',
] as const;
