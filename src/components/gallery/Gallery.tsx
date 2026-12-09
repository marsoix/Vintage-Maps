import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import type { GalleryItem, GalleryUi } from '../../types/map';
import {
  EMPTY_FILTERS,
  filterMaps,
  getFilterOptions,
  hasActiveFilters,
  type MapFilters,
} from '../../lib/filter-maps';
import FilterSelect from './FilterSelect';
import MapCard from './MapCard';
import QuickView from './QuickView';
import { CloseIcon, SearchIcon } from './icons';

interface Props {
  /** Compact records rendered in the initial HTML payload. */
  initialItems: GalleryItem[];
  /** Total number of records in this gallery (may exceed initialItems). */
  total: number;
  /** JSON shards with the remaining compact records, loaded after hydration. */
  indexShards?: string[];
  ui: GalleryUi;
  siteUrl: string;
  itemsPerPage?: number;
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <button type="button" className="chip" onClick={onRemove} title={`Remove ${label}`}>
      {label}
      <CloseIcon className="h-3 w-3" />
    </button>
  );
}

export default function Gallery({
  initialItems,
  total,
  indexShards = [],
  ui,
  siteUrl,
  itemsPerPage = 24,
}: Props) {
  const [items, setItems] = useState<GalleryItem[]>(initialItems);
  const [indexStatus, setIndexStatus] = useState<'loading' | 'ready'>(
    indexShards.length > 0 ? 'loading' : 'ready',
  );
  const [filters, setFilters] = useState<MapFilters>(EMPTY_FILTERS);
  const [visibleCount, setVisibleCount] = useState(itemsPerPage);
  const [activeItem, setActiveItem] = useState<GalleryItem | null>(null);
  const deferredQuery = useDeferredValue(filters.query);
  const shardKey = indexShards.join('|');

  // The first page is already in the HTML. The rest of the compact index is
  // fetched in the background, shard by shard, so the browser never has to
  // parse the full archive before the gallery becomes interactive.
  useEffect(() => {
    if (!shardKey) return;
    const urls = shardKey.split('|');
    let cancelled = false;

    (async () => {
      for (const url of urls) {
        try {
          const response = await fetch(url, { headers: { Accept: 'application/json' } });
          if (!response.ok) continue;
          const chunk = (await response.json()) as GalleryItem[];
          if (cancelled) return;
          setItems((previous) => {
            const seen = new Set(previous.map((item) => item.id));
            const fresh = chunk.filter((item) => !seen.has(item.id));
            return fresh.length > 0 ? [...previous, ...fresh] : previous;
          });
        } catch {
          // Keep the records already loaded; the gallery still works.
        }
      }
      if (!cancelled) setIndexStatus('ready');
    })();

    return () => {
      cancelled = true;
    };
  }, [shardKey]);

  const options = useMemo(() => getFilterOptions(items), [items]);

  const filtered = useMemo(
    () =>
      filterMaps(items, {
        ...filters,
        query: deferredQuery,
      }),
    [items, deferredQuery, filters.tag, filters.decade, filters.country, filters.license],
  );

  // Deep links such as /?q=world or /?country=France populate the controls.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const next: Partial<MapFilters> = {};
    const query = params.get('q') ?? params.get('query');
    if (query) next.query = query;
    for (const key of ['tag', 'decade', 'country', 'license'] as const) {
      const value = params.get(key);
      if (value) next[key] = value;
    }
    if (Object.keys(next).length > 0) setFilters((previous) => ({ ...previous, ...next }));
  }, []);

  // A new filter always starts from the first page of results.
  useEffect(() => {
    setVisibleCount(itemsPerPage);
  }, [deferredQuery, filters.tag, filters.decade, filters.country, filters.license, itemsPerPage]);

  function updateFilter(key: keyof MapFilters, value: string) {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }

  function clearFilters() {
    setFilters(EMPTY_FILTERS);
  }

  const indexPending = indexStatus === 'loading';
  const countLabel =
    filtered.length === items.length
      ? `${items.length}${indexPending ? ` ${ui.of} ${total}` : ''} ${ui.works}`
      : `${filtered.length} ${ui.of} ${items.length} ${ui.works}`;

  const visibleItems = filtered.slice(0, visibleCount);

  const chips: Array<{ key: keyof MapFilters; label: string }> = [];
  if (filters.query) chips.push({ key: 'query', label: `“${filters.query}”` });
  if (filters.tag) chips.push({ key: 'tag', label: filters.tag });
  if (filters.decade) chips.push({ key: 'decade', label: filters.decade });
  if (filters.country) chips.push({ key: 'country', label: filters.country });
  if (filters.license) chips.push({ key: 'license', label: filters.license });

  return (
    <div>
      <section
        aria-label={ui.filtersLabel}
        className="border border-line bg-surface/55 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <p className="eyebrow">{ui.filtersLabel}</p>
          <p
            className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted"
            aria-live="polite"
          >
            {countLabel}
          </p>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-12">
          <label className="flex min-w-0 flex-col gap-1.5 md:col-span-2 lg:col-span-4">
            <span className="eyebrow">{ui.searchLabel}</span>
            <span className="relative block">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                className="field pl-9"
                placeholder={ui.searchPlaceholder}
                value={filters.query}
                onChange={(event) => updateFilter('query', event.target.value)}
              />
            </span>
          </label>

          <div className="lg:col-span-2">
            <FilterSelect
              label={ui.filterTag}
              value={filters.tag}
              allLabel={ui.allTags}
              options={options.tags}
              onChange={(value) => updateFilter('tag', value)}
            />
          </div>
          <div className="lg:col-span-2">
            <FilterSelect
              label={ui.filterDecade}
              value={filters.decade}
              allLabel={ui.allDecades}
              options={options.decades}
              onChange={(value) => updateFilter('decade', value)}
            />
          </div>
          <div className="lg:col-span-2">
            <FilterSelect
              label={ui.filterCountry}
              value={filters.country}
              allLabel={ui.allCountries}
              options={options.countries}
              onChange={(value) => updateFilter('country', value)}
            />
          </div>
          <div className="lg:col-span-2">
            <FilterSelect
              label={ui.filterLicense}
              value={filters.license}
              allLabel={ui.allLicenses}
              options={options.licenses}
              onChange={(value) => updateFilter('license', value)}
            />
          </div>
        </div>

        {chips.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
            <span className="eyebrow mr-1">{ui.activeFilters}</span>
            {chips.map((chip) => (
              <FilterChip
                key={chip.key}
                label={chip.label}
                onRemove={() => updateFilter(chip.key, '')}
              />
            ))}
            <button
              type="button"
              onClick={clearFilters}
              className="ml-auto font-mono text-[9px] uppercase tracking-[0.14em] text-muted underline underline-offset-4 transition-colors hover:text-accent"
            >
              {ui.clearFilters}
            </button>
          </div>
        )}

        {indexPending && (
          <p className="mt-4 border-t border-line pt-4 font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
            {ui.loadingIndex}
          </p>
        )}
      </section>

      {filtered.length === 0 ? (
        <div className="mt-8 border border-dashed border-line px-6 py-20 text-center">
          <p className="font-display text-2xl font-medium">{ui.noResultsTitle}</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">{ui.noResultsBody}</p>
          {hasActiveFilters(filters) && (
            <button type="button" className="btn mt-6" onClick={clearFilters}>
              {ui.clearFilters}
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="mt-8 columns-1 gap-5 sm:columns-2 lg:columns-3 xl:columns-4">
            {visibleItems.map((item) => (
              <MapCard
                key={item.id}
                item={item}
                ui={ui}
                siteUrl={siteUrl}
                onQuickView={setActiveItem}
              />
            ))}
          </div>

          {visibleCount < filtered.length && (
            <div className="mt-10 flex flex-col items-center gap-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                {Math.min(visibleCount, filtered.length)} {ui.of} {filtered.length}
              </p>
              <button
                type="button"
                className="btn"
                onClick={() => setVisibleCount((count) => count + itemsPerPage)}
              >
                {ui.loadMore}
              </button>
            </div>
          )}
        </>
      )}

      {activeItem && (
        <QuickView
          item={activeItem}
          ui={ui}
          siteUrl={siteUrl}
          onClose={() => setActiveItem(null)}
        />
      )}
    </div>
  );
}
