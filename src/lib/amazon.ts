import type { MapRecord } from '../types/map';
import type { CollectionSummary } from './collections';

/**
 * Amazon Associates monetization helpers.
 *
 * Queries are intentionally short and built from the archive's clean
 * country/category metadata instead of long, foreign-language map titles:
 * Amazon search returns useful wall-art and book results for short queries.
 */
export const AMAZON_ASSOCIATE_TAG = 'lizardbros-20';

const AMAZON_SEARCH_ENDPOINT = 'https://www.amazon.com/s';

/**
 * Short, human search phrases for every archive category. Keeping these
 * editorial (rather than derived from titles) avoids empty result pages.
 */
const CATEGORY_THEMES: Record<string, string> = {
  'World Maps & Planispheres': 'world map',
  'Regional & Country Maps': 'country map',
  'City Plans & Views': 'city map',
  'Nautical Charts': 'nautical chart',
  'Atlases & Map Books': 'atlas map',
  'Topographic Surveys': 'topographic map',
  'Celestial & Cosmological': 'celestial map',
  'Railway & Route Maps': 'railway map',
  'Military & Campaign Maps': 'military map',
  'Travel & Exploration': 'travel map',
  'Decorative Cartography': 'decorative map',
  'Estate & Cadastral Maps': 'cadastral map',
  'Ancient & Classical Geography': 'ancient map',
};

/** Strip punctuation, diacritics and stray spacing from a search phrase. */
function toSearchPhrase(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Build a US Amazon search URL with the Associates tag and encoded query. */
export function amazonSearchUrl(query: string): string {
  return `${AMAZON_SEARCH_ENDPOINT}?k=${encodeURIComponent(query)}&tag=${AMAZON_ASSOCIATE_TAG}`;
}

/**
 * Short theme for a map. Prefer a specific category (city plans, nautical
 * charts, celestial maps…), then the clean country field, and only fall back
 * to the broad "country map" bucket. Never uses the map title, which is often
 * long and non-English.
 */
export function mapAmazonTheme(item: MapRecord): string {
  const categories = item.tags
    .map((tag) => CATEGORY_THEMES[tag])
    .filter((theme): theme is string => Boolean(theme));

  const specific = categories.find((theme) => theme !== 'country map');
  if (specific) return specific;

  const country = toSearchPhrase(item.country);
  if (country && country.toLowerCase() !== 'unknown') return country;

  return categories[0] ?? 'cartography';
}

export interface AmazonOffer {
  title: string;
  subtitle: string;
  query: string;
  href: string;
}

/** The three editorial purchase cards shown on every map detail page. */
export function mapAmazonOffers(item: MapRecord): AmazonOffer[] {
  const theme = mapAmazonTheme(item);
  const offers = [
    {
      title: 'Archival Wall Print',
      subtitle: 'Poster & canvas wall art',
      query: `${theme} vintage map wall art poster`,
    },
    {
      title: 'Gallery Frames & Mats',
      subtitle: 'Frames & archival mounting',
      query: 'vintage gallery picture frame mat 24x36',
    },
    {
      title: 'Historical Atlases',
      subtitle: 'Cartography books & gifts',
      query: `${theme} historical map atlas book`,
    },
  ];

  return offers.map((offer) => ({ ...offer, href: amazonSearchUrl(offer.query) }));
}

/** Slightly more editorial wording for collection callouts. */
const COLLECTION_THEME_OVERRIDES: Record<string, string> = {
  'Atlases & Map Books': 'atlas',
};

/** Short theme for a collection: its category, or its era for era collections. */
export function collectionAmazonTheme(collection: CollectionSummary): string {
  if (collection.kind === 'tag' && collection.tag) {
    return (
      COLLECTION_THEME_OVERRIDES[collection.tag.name] ??
      CATEGORY_THEMES[collection.tag.name] ??
      toSearchPhrase(collection.tag.name).toLowerCase()
    );
  }

  return toSearchPhrase(collection.title).toLowerCase();
}

export interface CollectionAmazonOffer {
  theme: string;
  href: string;
}

/** Contextual wall-art search for the collection callout. */
export function collectionAmazonOffer(collection: CollectionSummary): CollectionAmazonOffer {
  const theme = collectionAmazonTheme(collection);
  return {
    theme,
    href: amazonSearchUrl(`${theme} vintage map wall art poster`),
  };
}
