export interface MapRights {
  /** Official license URL. */
  url: string;
  /** Human-readable label, e.g. "Public Domain", "CC0" or "CC BY 4.0". */
  label: string;
}

/** Full archive record: used on the static detail pages and in JSON-LD. */
export interface MapRecord {
  /** Clean, URL-safe identifier used by /map/[id]/. */
  id: string;
  title: string;
  description: string;
  year: number | null;
  /** Human-readable era bucket, e.g. "1920s", "19th Century" or "Undated". */
  decade: string;
  country: string;
  /** Contributing institution or museum (Europeana dataProvider). */
  provider: string;
  thumbnail: string;
  fullImage: string;
  sourceUrl: string;
  rights: MapRights;
  tags: string[];
}

/**
 * Compact record shipped to the browser for the gallery.
 * Only the fields needed to render a card, filter the archive and open the
 * quick view are included, so a 3,000-map index stays small.
 */
export interface GalleryItem {
  id: string;
  title: string;
  year: number | null;
  decade: string;
  country: string;
  provider: string;
  tags: string[];
  thumbnail: string;
  license: string;
}

/** Interface copy consumed by the client-side gallery island. */
export interface GalleryUi {
  searchPlaceholder: string;
  searchLabel: string;
  filtersLabel: string;
  filterTag: string;
  filterDecade: string;
  filterCountry: string;
  filterLicense: string;
  allTags: string;
  allDecades: string;
  allCountries: string;
  allLicenses: string;
  activeFilters: string;
  clearFilters: string;
  works: string;
  of: string;
  loadMore: string;
  loadingIndex: string;
  noResultsTitle: string;
  noResultsBody: string;
  quickView: string;
  save: string;
  viewDetails: string;
  openSource: string;
  close: string;
}
