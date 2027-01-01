/** Shared types for the cached editorial data that powers the blog. */

export interface CountEntry {
  name: string;
  count: number;
}

export interface EuropeanaRights {
  url: string;
  label: string;
}

/** Normalised Europeana record linked to the Mercator agent entity. */
export interface EuropeanaRecord {
  id: string;
  title: string;
  description: string;
  year: number | null;
  /** Source media type reported by Europeana: "IMAGE" or "TEXT". */
  type: string;
  institution: string;
  aggregator: string;
  country: string;
  rights: EuropeanaRights;
  credit: string;
  preview: string;
  fullImage: string;
  sourceUrl: string;
  europeanaUrl: string;
  /** Volume number parsed from British Library map plates, when present. */
  volume?: number | null;
}

/** Editorially curated highlight with a short title and caption. */
export interface EuropeanaHighlight extends EuropeanaRecord {
  group: string;
  kind: string;
  displayTitle: string;
  dateLabel: string;
  caption: string;
}

export interface EuropeanaData {
  meta: {
    source: string;
    entity: string;
    edmAgent: string;
    query: string;
    totalResults: number;
    entityResults?: number;
    entityFetched?: number;
    titleSearchTotals?: Record<string, number>;
    fetched: number;
    highlights?: number;
    generatedAt: string;
    note: string;
    rightsNote: string;
  };
  stats: {
    byType: CountEntry[];
    byInstitution: CountEntry[];
    byCountry: CountEntry[];
    byRights: CountEntry[];
  };
  groups: string[];
  highlights: EuropeanaHighlight[];
  all: EuropeanaRecord[];
}

export interface WikidataEntityRef {
  name: string;
  wikidata: string;
  description: string;
}

export interface WikidataDate {
  iso: string;
  display: string;
  calendar: string;
  precision: number;
}

export interface CommonsImage {
  file: string;
  page: string;
  original: string;
  thumb: string;
}

export interface WikidataPerson {
  name: string;
  description: string;
  aliases: string[];
  birth: WikidataDate | null;
  death: WikidataDate | null;
  birthPlace: WikidataEntityRef | null;
  deathPlace: WikidataEntityRef | null;
  birthPlaces?: WikidataEntityRef[];
  deathPlaces?: WikidataEntityRef[];
  citizenship: WikidataEntityRef[];
  occupations: WikidataEntityRef[];
  fields: WikidataEntityRef[];
  notableWorks: WikidataEntityRef[];
  educatedAt: WikidataEntityRef[];
  employers: WikidataEntityRef[];
  spouses: WikidataEntityRef[];
  children: WikidataEntityRef[];
  languages: WikidataEntityRef[];
  workLocations: WikidataEntityRef[];
  awards?: WikidataEntityRef[];
  commonsImages: CommonsImage[];
}

export interface WikidataData {
  meta: {
    source: string;
    qid: string;
    generatedAt: string;
    note: string;
  };
  person: WikidataPerson;
  wikipedia: {
    title: string;
    description: string;
    extract: string;
    url: string;
    thumbnail: { url: string; width: number; height: number } | null;
    originalImage: { url: string; width: number; height: number } | null;
    revision: string;
    timestamp: string;
  } | null;
  sameAs: string[];
  sitelinks: Record<string, { title: string; url: string }>;
  historicalContext?: {
    period: string;
    summary: string;
    relatedEvents: string[];
  };
}

export interface BibliographyEntry {
  kind: 'recommended' | 'historical';
  workKey: string;
  editionKey: string | null;
  title: string;
  authors: string[];
  year: number | null;
  editionYear: number | null;
  publisher: string | null;
  place: string | null;
  isbn13: string | null;
  category: string;
  note: string;
  openLibraryTitle: string | null;
  openLibraryWorkFirstPublish: string | null;
  openLibraryEditionPublish: string | null;
  coverId: number | null;
  coverUrl: string | null;
  coverLargeUrl: string | null;
  olUrl: string;
  workUrl: string;
}

export interface BibliographyData {
  meta: {
    source: string;
    authorKey: string;
    generatedAt: string;
    note: string;
  };
  recommended: BibliographyEntry[];
  historical: BibliographyEntry[];
}

export interface FaqItem {
  id: string;
  question: string;
  /** Plain-text answer, used both on the page and in FAQPage JSON-LD. */
  answer: string;
}

export interface TocEntry {
  id: string;
  label: string;
  children?: Array<{ id: string; label: string }>;
}

export interface BlogPostMeta {
  slug: string;
  /** Canonical path when the guide lives outside `/blog/<slug>/` (e.g. a standalone route). */
  path?: string;
  /** Short title used in cards and navigation. */
  title: string;
  /** SEO / Open Graph title, without the site suffix. */
  seoTitle: string;
  /** On-page H1. */
  headline: string;
  /** Short standfirst under the H1. */
  dek: string;
  /** Meta description and card summary. */
  description: string;
  datePublished: string;
  dateModified: string;
  readingMinutes: number;
  wordCount: number;
  category: string;
  tags: string[];
  keywords: string[];
  author: {
    name: string;
    url: string;
  };
  heroImage: string;
  heroImageAlt: string;
  heroImageCaption: string;
  ogImage: string;
  ogImageAlt: string;
  featuredMapIds: string[];
  relatedCollectionSlugs: string[];
}
