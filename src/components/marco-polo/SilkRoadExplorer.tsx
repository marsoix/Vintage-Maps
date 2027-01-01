import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  ALL_WIKI_SOURCES,
  MARCO_POLO_CITIES,
  type CityWaypoint,
  type WikiSource,
} from '../../data/marco-polo/cities';
import { LAND_RINGS, type LonLat } from '../../data/marco-polo/land';
import { REFERENCE_ROUTES, type ReferenceRoute } from '../../data/marco-polo/routes';

/**
 * Interactive route explorer:
 *  - plot the nine waypoints and the outbound / return legs on a lightweight SVG map
 *  - refresh coordinates and historical aliases from the Wikidata API (one batch call)
 *  - fetch English Wikipedia REST summaries for the modal dossier behind every place name
 *  - refresh historical corridor geometry from the AtlasPI historical-geography API
 *
 * Every request is made directly from the browser. The server-rendered table,
 * local land outlines and snapshot geometries keep the component useful even
 * if one of the public APIs is slow, rate-limited or unavailable.
 */

const WIKIDATA_ENDPOINT = 'https://www.wikidata.org/w/api.php';
const WIKIPEDIA_SUMMARY_BASE = 'https://en.wikipedia.org/api/rest_v1/page/summary/';
const ATLASPI_ROUTE_BASE = 'https://atlaspi.it/v1/routes/';

const MAP_WIDTH = 1000;
const MAP_HEIGHT = 560;
const MAP_PAD_X = 20;
const MAP_PAD_Y = 18;
const MAP_LON_MIN = -15;
const MAP_LON_MAX = 137;
const MAP_LAT_MIN = -12;
const MAP_LAT_MAX = 61;

const MAP_PARCHMENT = '#f3ead6';
const MAP_INK = '#2c261c';
const OUTBOUND_COLOR = '#a4511d';
const RETURN_COLOR = '#1f6157';
const REFERENCE_COLORS: Record<number, string> = {
  1: '#9a6d2e',
  18: '#37756e',
  36: '#805172',
};

const GRATICULE_LONS = [-10, 0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130];
const GRATICULE_LATS = [-10, 0, 10, 20, 30, 40, 50, 60];

interface WikidataInfo {
  coordinates?: [number, number];
  aliases: string[];
  label?: string;
  description?: string;
}

interface ResolvedCity extends CityWaypoint {
  coordinates: [number, number];
  aliases: string[];
}

interface WikiSummary {
  title: string;
  extract: string;
  description: string;
  thumbnail: { source: string; width: number; height: number } | null;
}

type WikiLoadState =
  | { status: 'loading' }
  | { status: 'ready'; summary: WikiSummary }
  | { status: 'error'; error: string };

interface WikipediaResponse {
  type?: string;
  title?: string;
  extract?: string;
  description?: string;
  thumbnail?: { source?: string; width?: number; height?: number };
}

interface WikidataResponse {
  error?: { info?: string };
  entities?: Record<
    string,
    {
      labels?: Record<string, { value?: string }>;
      descriptions?: Record<string, { value?: string }>;
      aliases?: Record<string, Array<{ value?: string }>>;
      claims?: Record<
        string,
        Array<{
          mainsnak?: {
            datavalue?: {
              value?: { latitude?: number; longitude?: number };
            };
          };
        }>
      >;
    }
  >;
}

interface AtlasRouteResponse {
  name_original?: string;
  route_type?: string;
  start_year?: number;
  end_year?: number;
  geometry_simplified?: { coordinates?: unknown };
  geometry?: { coordinates?: unknown };
}

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

function padNumber(value: number): string {
  return String(value).padStart(2, '0');
}

function formatCoordinates([lat, lon]: [number, number]): string {
  return `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? 'E' : 'W'}`;
}

function legLabel(leg: CityWaypoint['leg']): string {
  if (leg === 'both') return 'Outbound & return';
  if (leg === 'return') return 'Maritime return';
  return 'Outbound leg';
}

function legColor(leg: CityWaypoint['leg']): string {
  if (leg === 'return') return RETURN_COLOR;
  if (leg === 'both') return '#6b5626';
  return OUTBOUND_COLOR;
}

function project([lon, lat]: LonLat): [number, number] {
  const x = MAP_PAD_X + ((lon - MAP_LON_MIN) / (MAP_LON_MAX - MAP_LON_MIN)) * (MAP_WIDTH - MAP_PAD_X * 2);
  const y = MAP_PAD_Y + ((MAP_LAT_MAX - lat) / (MAP_LAT_MAX - MAP_LAT_MIN)) * (MAP_HEIGHT - MAP_PAD_Y * 2);
  return [x, y];
}

function roundPoint([x, y]: [number, number]): string {
  return `${x.toFixed(1)},${y.toFixed(1)}`;
}

function landPath(ring: LonLat[]): string {
  return `M${ring.map((point) => roundPoint(project(point))).join('L')}Z`;
}

function referencePath(coordinates: LonLat[]): string {
  return `M${coordinates.map((point) => roundPoint(project(point))).join('L')}`;
}

/** Catmull-Rom spline converted to cubic Béziers for smooth route lines. */
function smoothPath(points: Array<[number, number]>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M${roundPoint(points[0])}`;
  let path = `M${roundPoint(points[0])}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[Math.max(0, index - 1)];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[Math.min(points.length - 1, index + 2)];
    const c1: [number, number] = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: [number, number] = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    path += ` C${roundPoint(c1)} ${roundPoint(c2)} ${roundPoint(p2)}`;
  }
  return path;
}

function parseCoordinates(value: unknown): Array<[number, number]> | null {
  if (!Array.isArray(value)) return null;
  const clean = value
    .filter((entry): entry is [unknown, unknown] => Array.isArray(entry) && entry.length >= 2)
    .map(([lon, lat]) => [Number(lon), Number(lat)] as [number, number])
    .filter(([lon, lat]) => Number.isFinite(lon) && Number.isFinite(lat));
  return clean.length >= 2 ? clean : null;
}

interface MarkerPosition {
  city: ResolvedCity;
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
}

const MARKER_RADIUS = 12.5;
const MARKER_MIN_DISTANCE = MARKER_RADIUS * 2 + 4;

/**
 * Nudge markers apart when two waypoints land within a few pixels of each other
 * (Shangdu/Khanbaliq and Khorasan/Kashgar), keeping the true coordinate as the
 * anchor so a short leader line still shows where the place actually sits.
 */
function layoutMarkers(cities: ResolvedCity[], selectedId: string): MarkerPosition[] {
  const ordered = [...cities].sort((a, b) => Number(a.id === selectedId) - Number(b.id === selectedId));
  const placed: MarkerPosition[] = [];

  for (const city of ordered) {
    const [anchorX, anchorY] = project([city.coordinates[1], city.coordinates[0]]);
    let x = anchorX;
    let y = anchorY;

    for (let pass = 0; pass < 8; pass += 1) {
      let adjusted = false;
      for (const other of placed) {
        let dx = x - other.x;
        let dy = y - other.y;
        let distance = Math.hypot(dx, dy);
        if (distance >= MARKER_MIN_DISTANCE) continue;
        if (distance < 0.01) {
          dx = 0;
          dy = -1;
          distance = 1;
        }
        const push = MARKER_MIN_DISTANCE - distance;
        x += (dx / distance) * push;
        y += (dy / distance) * push;
        adjusted = true;
      }
      if (!adjusted) break;
    }

    placed.push({ city, x, y, anchorX, anchorY });
  }

  return placed;
}

function resolveCity(city: CityWaypoint, wikidata: Record<string, WikidataInfo>): ResolvedCity {
  let coordinates: [number, number] = city.coordinates;
  let foundCoordinates = false;
  const aliases: string[] = [];
  const seen = new Set<string>();

  const addAlias = (value: string | undefined) => {
    const cleaned = (value ?? '').replace(/\s+/g, ' ').trim();
    if (!cleaned) return;
    const key = cleaned.toLocaleLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    aliases.push(cleaned);
  };

  city.aliases.forEach(addAlias);

  for (const qid of city.wikidataIds) {
    const info = wikidata[qid];
    if (!info) continue;
    info.aliases.forEach(addAlias);
    if (!foundCoordinates && info.coordinates) {
      coordinates = info.coordinates;
      foundCoordinates = true;
    }
  }

  return { ...city, coordinates, aliases };
}

async function fetchWikiSummary(title: string): Promise<WikiSummary> {
  const url = `${WIKIPEDIA_SUMMARY_BASE}${encodeURIComponent(title.replace(/ /g, '_'))}`;
  let lastError = 'Summary unavailable';

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(url, { headers: { Accept: 'application/json' } });
      if (response.status === 429) {
        lastError = 'The summary service is busy. Please try again.';
        if (attempt < 2) {
          await sleep(1300 * (attempt + 1));
          continue;
        }
        break;
      }
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const payload = (await response.json()) as WikipediaResponse;
      if (payload.type === 'disambiguation') {
        throw new Error('This place name points to several possible entries.');
      }
      const extract = typeof payload.extract === 'string' ? payload.extract.trim() : '';
      if (!extract) throw new Error('No summary text was returned.');

      const thumbnailSource = payload.thumbnail?.source ? String(payload.thumbnail.source).split('?')[0] : '';
      return {
        title: payload.title || title,
        extract,
        description: payload.description || '',
        thumbnail: thumbnailSource
          ? {
              source: thumbnailSource,
              width: Number(payload.thumbnail?.width) || 320,
              height: Number(payload.thumbnail?.height) || 240,
            }
          : null,
      };
    } catch (error) {
      lastError = error instanceof Error ? error.message : 'Summary unavailable';
      if (lastError.startsWith('This place name') || lastError.startsWith('No summary')) break;
      if (/^HTTP 4/.test(lastError)) break;
      if (attempt < 2) await sleep(650 * (attempt + 1));
    }
  }

  throw new Error(lastError);
}

interface LayerToggleProps {
  active: boolean;
  onClick: () => void;
  label: string;
  swatch: CSSProperties;
}

function LayerToggle({ active, onClick, label, swatch }: LayerToggleProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex items-center gap-2 border px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] transition-colors ${
        active
          ? 'border-line-strong bg-surface text-ink'
          : 'border-line bg-transparent text-muted opacity-60 hover:opacity-100'
      }`}
    >
      <span className="h-[3px] w-5 shrink-0" style={swatch} aria-hidden="true" />
      <span className={active ? '' : 'line-through'}>{label}</span>
    </button>
  );
}

export default function SilkRoadExplorer() {
  const [wikidata, setWikidata] = useState<Record<string, WikidataInfo>>({});
  const [wikidataStatus, setWikidataStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [referenceRoutes, setReferenceRoutes] = useState<ReferenceRoute[]>(REFERENCE_ROUTES);
  const [atlasStatus, setAtlasStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [selectedId, setSelectedId] = useState(MARCO_POLO_CITIES[0].id);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [showOutbound, setShowOutbound] = useState(true);
  const [showReturn, setShowReturn] = useState(true);
  const [showReference, setShowReference] = useState(true);

  const [wikiState, setWikiState] = useState<Record<string, WikiLoadState>>({});
  const [wikiCityId, setWikiCityId] = useState<string | null>(null);
  const wikiCache = useRef(new Map<string, WikiSummary>());
  const wikiChain = useRef<Promise<void>>(Promise.resolve());
  const wikiTriggerRef = useRef<HTMLElement | null>(null);
  const wikiCloseRef = useRef<HTMLButtonElement>(null);

  /* ---------------------------------------------------------------- */
  /* Wikidata: one batched wbgetentities request for every waypoint   */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    const controller = new AbortController();
    const ids = Array.from(new Set(MARCO_POLO_CITIES.flatMap((city) => city.wikidataIds)));
    const params = new URLSearchParams({
      action: 'wbgetentities',
      ids: ids.join('|'),
      props: 'claims|aliases|labels|descriptions',
      languages: 'en',
      format: 'json',
      origin: '*',
    });

    (async () => {
      try {
        const response = await fetch(`${WIKIDATA_ENDPOINT}?${params.toString()}`, {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = (await response.json()) as WikidataResponse;
        if (payload.error) throw new Error(payload.error.info || 'Gazetteer request was rejected');

        const next: Record<string, WikidataInfo> = {};
        for (const [qid, entity] of Object.entries(payload.entities ?? {})) {
          if (!entity || qid.startsWith('-')) continue;
          const coordinateValue = entity.claims?.P625?.[0]?.mainsnak?.datavalue?.value;
          const latitude = Number(coordinateValue?.latitude);
          const longitude = Number(coordinateValue?.longitude);
          next[qid] = {
            coordinates:
              Number.isFinite(latitude) && Number.isFinite(longitude) ? [latitude, longitude] : undefined,
            aliases: (entity.aliases?.en ?? [])
              .map((entry) => entry.value?.trim())
              .filter((entry): entry is string => Boolean(entry)),
            label: entity.labels?.en?.value,
            description: entity.descriptions?.en?.value,
          };
        }

        setWikidata(next);
        setWikidataStatus('ready');
      } catch (error) {
        if (controller.signal.aborted) return;
        console.warn('Wikidata gazetteer could not be loaded:', error);
        setWikidataStatus('error');
      }
    })();

    return () => controller.abort();
  }, []);

  /* ---------------------------------------------------------------- */
  /* AtlasPI: live historical corridor geometry (with local snapshot) */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    (async () => {
      const settled = await Promise.allSettled(
        REFERENCE_ROUTES.map(async (seed): Promise<ReferenceRoute> => {
          const response = await fetch(`${ATLASPI_ROUTE_BASE}${seed.id}`, {
            signal: controller.signal,
            headers: { Accept: 'application/json' },
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const payload = (await response.json()) as AtlasRouteResponse;
          const coordinates =
            parseCoordinates(payload.geometry_simplified?.coordinates) ??
            parseCoordinates(payload.geometry?.coordinates);
          if (!coordinates) throw new Error('Route geometry missing');

          return {
            ...seed,
            name: typeof payload.name_original === 'string' && payload.name_original ? payload.name_original : seed.name,
            routeType: typeof payload.route_type === 'string' && payload.route_type ? payload.route_type : seed.routeType,
            startYear: Number.isFinite(Number(payload.start_year)) ? Number(payload.start_year) : seed.startYear,
            endYear: Number.isFinite(Number(payload.end_year)) ? Number(payload.end_year) : seed.endYear,
            coordinates,
          };
        }),
      );

      if (cancelled) return;

      let liveCount = 0;
      const next = REFERENCE_ROUTES.map((seed, index) => {
        const result = settled[index];
        if (result.status === 'fulfilled') {
          liveCount += 1;
          return result.value;
        }
        return seed;
      });

      setReferenceRoutes(next);
      setAtlasStatus(liveCount > 0 ? 'ready' : 'error');
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  const resolvedCities = useMemo(
    () => MARCO_POLO_CITIES.map((city) => resolveCity(city, wikidata)),
    [wikidata],
  );

  const selectedCity = resolvedCities.find((city) => city.id === selectedId) ?? resolvedCities[0];
  const activeWikiCity = wikiCityId ? resolvedCities.find((city) => city.id === wikiCityId) ?? null : null;

  /* ---------------------------------------------------------------- */
  /* Wikipedia REST summaries: serial queue, cache, retry on 429      */
  /* ---------------------------------------------------------------- */
  const loadWiki = useCallback((title: string): Promise<WikiSummary | null> => {
    const cached = wikiCache.current.get(title);
    if (cached) return Promise.resolve(cached);

    const task = wikiChain.current.then(async () => {
      const ready = wikiCache.current.get(title);
      if (ready) return ready;

      setWikiState((previous) => ({ ...previous, [title]: { status: 'loading' } }));
      try {
        // Space requests out so the public summary endpoint does not rate-limit the page.
        await sleep(300);
        const summary = await fetchWikiSummary(title);
        wikiCache.current.set(title, summary);
        setWikiState((previous) => ({ ...previous, [title]: { status: 'ready', summary } }));
        return summary;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Summary unavailable';
        setWikiState((previous) => ({ ...previous, [title]: { status: 'error', error: message } }));
        return null;
      }
    });

    wikiChain.current = task.then(
      () => undefined,
      () => undefined,
    );
    return task;
  }, []);

  // Warm the summaries gently in the background after hydration so a modal opens instantly.
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      for (const source of ALL_WIKI_SOURCES) {
        if (!wikiCache.current.has(source.title)) void loadWiki(source.title);
      }
    }, 700);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [loadWiki]);

  // Lock scroll and manage focus while the city dossier is open.
  useEffect(() => {
    if (!wikiCityId) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    wikiCloseRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setWikiCityId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      wikiTriggerRef.current?.focus();
    };
  }, [wikiCityId]);

  function openWiki(city: ResolvedCity, trigger: HTMLElement | null) {
    wikiTriggerRef.current = trigger;
    setWikiCityId(city.id);
    for (const source of city.wikipedia) void loadWiki(source.title);
  }

  function cycleWaypoint() {
    const index = resolvedCities.findIndex((city) => city.id === selectedId);
    const next = resolvedCities[(index + 1) % resolvedCities.length];
    setSelectedId(next.id);
  }

  /** Convert a waypoint's [latitude, longitude] pair into the map's [lon, lat] order. */
  const toLonLat = (city: ResolvedCity): [number, number] => [city.coordinates[1], city.coordinates[0]];

  const outboundGeo = useMemo(
    () => resolvedCities.slice(0, 7).map((city) => [city.coordinates[1], city.coordinates[0]] as [number, number]),
    [resolvedCities],
  );

  const returnGeo = useMemo<Array<[number, number]>>(() => {
    const khanbaliq = resolvedCities[6];
    const zaytun = resolvedCities[7];
    const sumatra = resolvedCities[8];
    const hormuz = resolvedCities[2];
    const venice = resolvedCities[0];
    if (!khanbaliq || !zaytun || !sumatra || !hormuz || !venice) return [];
    return [
      toLonLat(khanbaliq),
      toLonLat(zaytun),
      toLonLat(sumatra),
      [92.5, 4.8],
      [82, 5.5],
      [66, 13],
      [58, 24],
      toLonLat(hormuz),
      [47, 38],
      [38.2, 40.5],
      [28.5, 41.2],
      toLonLat(venice),
    ];
  }, [resolvedCities]);

  const outboundD = smoothPath(outboundGeo.map(project));
  const returnD = smoothPath(returnGeo.map(project));
  const labelCity = resolvedCities.find((city) => city.id === (hoveredId ?? selectedId)) ?? selectedCity;
  const markerPositions = useMemo(() => layoutMarkers(resolvedCities, selectedId), [resolvedCities, selectedId]);

  const labelPoint = project([labelCity.coordinates[1], labelCity.coordinates[0]]);
  const labelWidth = Math.max(86, labelCity.historicalName.length * 6.9 + 26);
  const labelOnLeft = labelPoint[0] > MAP_WIDTH - 210;
  const labelX = labelOnLeft ? labelPoint[0] - labelWidth - 17 : labelPoint[0] + 17;
  const labelY = Math.min(Math.max(labelPoint[1] - 34, 8), MAP_HEIGHT - 36);

  const referenceSwatch: CSSProperties = {
    background: 'linear-gradient(90deg, #9a6d2e 0 34%, #37756e 34% 67%, #805172 67% 100%)',
  };

  const gaStatusLabel = (status: 'loading' | 'ready' | 'error', readyLabel: string) => {
    if (status === 'ready') return readyLabel;
    if (status === 'error') return 'snapshot';
    return 'syncing…';
  };

  return (
    <div className="not-prose" data-route-explorer data-gazetteer-status={wikidataStatus} data-corridors-status={atlasStatus}>
      {/* ============================== WAYPOINT TABLE ============================== */}
      <div className="paper-note overflow-hidden">
        <div className="overflow-x-auto" role="region" aria-label="Scrollable route waypoint table" tabIndex={0}>
          <table className="w-full min-w-[820px] border-collapse text-left text-sm leading-relaxed">
            <caption className="sr-only">
              Marco Polo’s Silk Road waypoints: historical names, modern locations, roles on the route and approximate dates
            </caption>
            <thead>
              <tr className="border-b border-line-strong bg-surface/70">
                <th scope="col" className="w-[21%] px-5 py-3.5 font-mono text-[9px] font-medium tracking-[0.08em] text-muted">
                  Historical Name (Polo's Account)
                </th>
                <th scope="col" className="w-[22%] px-4 py-3.5 font-mono text-[9px] font-medium tracking-[0.08em] text-muted">
                  Modern Location
                </th>
                <th scope="col" className="w-[41%] px-4 py-3.5 font-mono text-[9px] font-medium tracking-[0.08em] text-muted">
                  Role on the Silk Road &amp; Maritime Route
                </th>
                <th scope="col" className="w-[16%] px-4 py-3.5 pr-5 font-mono text-[9px] font-medium tracking-[0.08em] text-muted">
                  Key Dates (Approx.)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {resolvedCities.map((city) => {
                const isSelected = city.id === selectedId;
                return (
                  <tr
                    key={city.id}
                    className={`align-top transition-colors ${isSelected ? 'bg-accent/5' : 'hover:bg-surface/50'}`}
                    onMouseEnter={() => setSelectedId(city.id)}
                  >
                    <th scope="row" className="px-5 py-4 align-top font-normal">
                      <button
                        type="button"
                        onClick={(event) => openWiki(city, event.currentTarget)}
                        className="group text-left"
                        aria-label={`Open encyclopedia summary for ${city.historicalName}`}
                        aria-haspopup="dialog"
                      >
                        <span className="flex items-start gap-2">
                          <span className="pt-0.5 font-mono text-[10px] tabular-nums text-ochre" aria-hidden="true">
                            {padNumber(city.number)}
                          </span>
                          <span className="font-display text-base font-medium leading-snug tracking-tight text-ink underline decoration-line-strong decoration-dotted underline-offset-4 transition-colors group-hover:text-accent group-hover:decoration-accent">
                            {city.historicalName}
                          </span>
                        </span>
                        <span className="mt-1 flex items-center gap-1.5 pl-[1.6rem] font-mono text-[9px] uppercase tracking-[0.12em] text-muted transition-colors group-hover:text-accent">
                          Read summary
                          <span aria-hidden="true">→</span>
                        </span>
                      </button>
                    </th>
                    <td className="px-4 py-4 align-top">
                      <span className="font-medium text-ink">{city.modernLocation}</span>
                      <span className="mt-1 block font-mono text-[10px] tabular-nums text-muted">
                        {formatCoordinates(city.coordinates)}
                      </span>
                      {city.aliases.length > 0 && (
                        <span className="mt-1.5 block text-[11px] leading-snug text-muted">
                          Also known as {city.aliases.slice(0, 3).join(' · ')}
                          {city.aliases.length > 3 ? ` +${city.aliases.length - 3}` : ''}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4 align-top text-muted">{city.role}</td>
                    <td className="whitespace-nowrap px-4 py-4 pr-5 align-top font-mono text-[11px] tabular-nums text-ink">
                      {city.dates}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-relaxed text-muted">
        <span>Select any place name to open its encyclopedia summary.</span>
        <span className="text-muted/70" aria-hidden="true">
          ·
        </span>
        <span>Coordinates and historical aliases refresh live from the linked-data gazetteer; the map below uses the same data.</span>
      </p>

      {/* ============================== MAP + DETAILS ============================== */}
      <div className="paper-note mt-7 overflow-hidden">
        <div className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">Interactive route map · 1271–1295</p>
            <h3 className="mt-2 font-display text-2xl font-medium tracking-tight text-ink sm:text-[1.75rem]">
              Trace the journey from Venice to Khanbaliq — and the sea road home
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Numbered markers follow the waypoint table. Hover or focus a marker for its place label, then select it to
              read the details; toggle the route layers to compare the itinerary with historic trade corridors.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 lg:justify-end" role="group" aria-label="Map layers">
            <LayerToggle
              active={showOutbound}
              onClick={() => setShowOutbound((value) => !value)}
              label="Outbound 1271–75"
              swatch={{ background: OUTBOUND_COLOR }}
            />
            <LayerToggle
              active={showReturn}
              onClick={() => setShowReturn((value) => !value)}
              label="Return 1292–95"
              swatch={{ background: RETURN_COLOR }}
            />
            <LayerToggle
              active={showReference}
              onClick={() => setShowReference((value) => !value)}
              label="Historic corridors"
              swatch={referenceSwatch}
            />
          </div>
        </div>

        <div className="border-t border-line p-4 sm:p-6">
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.62fr)_minmax(17rem,0.78fr)]">
            <div className="min-w-0">
              <div className="overflow-x-auto border border-line bg-[#f3ead6] shadow-[0_18px_40px_-34px_rgba(47,36,20,0.65)]">
                <svg
                  viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
                  className="block h-auto w-full min-w-[640px]"
                  role="img"
                  aria-labelledby="silk-map-title silk-map-description"
                >
                  <title id="silk-map-title">Map of Marco Polo’s route across Asia, 1271–1295</title>
                  <desc id="silk-map-description">
                    A parchment-style map stretching from Venice and Acre across Persia, the Pamirs, Kashgar and northern
                    China to Khanbaliq, with the return leg from Zaytun through Sumatra and across the Indian Ocean.
                  </desc>

                  <defs>
                    <linearGradient id="map-sea" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#f7f0df" />
                      <stop offset="55%" stopColor={MAP_PARCHMENT} />
                      <stop offset="100%" stopColor="#eadfc6" />
                    </linearGradient>
                  </defs>

                  <rect x="0" y="0" width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#map-sea)" />

                  {/* Portolan-style graticule */}
                  <g aria-hidden="true">
                    {GRATICULE_LONS.map((lon) => {
                      const [x] = project([lon, 0]);
                      return (
                        <line
                          key={`lon-${lon}`}
                          x1={x}
                          y1={MAP_PAD_Y}
                          x2={x}
                          y2={MAP_HEIGHT - MAP_PAD_Y}
                          stroke="#8f7950"
                          strokeOpacity="0.16"
                          strokeWidth="0.8"
                          strokeDasharray="2 6"
                        />
                      );
                    })}
                    {GRATICULE_LATS.map((lat) => {
                      const [, y] = project([0, lat]);
                      return (
                        <line
                          key={`lat-${lat}`}
                          x1={MAP_PAD_X}
                          y1={y}
                          x2={MAP_WIDTH - MAP_PAD_X}
                          y2={y}
                          stroke={lat === 0 ? '#7d653d' : '#8f7950'}
                          strokeOpacity={lat === 0 ? '0.3' : '0.16'}
                          strokeWidth={lat === 0 ? '1' : '0.8'}
                          strokeDasharray={lat === 0 ? undefined : '2 6'}
                        />
                      );
                    })}
                  </g>

                  {/* Land outlines (Natural Earth 1:110m, simplified) */}
                  <g aria-hidden="true" fill="#dcd0b2" stroke="#ad9b79" strokeWidth="0.9" strokeLinejoin="round">
                    {LAND_RINGS.map((ring, index) => (
                      <path key={`land-${index}`} d={landPath(ring)} />
                    ))}
                  </g>

                  {/* Historical corridors refreshed from AtlasPI */}
                  {showReference && (
                    <g aria-hidden="true" fill="none" strokeLinejoin="round" strokeLinecap="round">
                      {referenceRoutes.map((route) => (
                        <path
                          key={`corridor-${route.id}`}
                          d={referencePath(route.coordinates)}
                          stroke={REFERENCE_COLORS[route.id] ?? '#7e6a45'}
                          strokeOpacity="0.62"
                          strokeWidth="1.8"
                          strokeDasharray={route.routeType === 'SEA' ? '2 4' : '7 4'}
                        />
                      ))}
                    </g>
                  )}

                  {/* Marco Polo's outbound and return legs */}
                  {showOutbound && (
                    <g fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d={outboundD} stroke="#f8f1e2" strokeOpacity="0.9" strokeWidth="7.5" />
                      <path d={outboundD} stroke={OUTBOUND_COLOR} strokeWidth="3.2" />
                    </g>
                  )}
                  {showReturn && (
                    <g fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d={returnD} stroke="#f8f1e2" strokeOpacity="0.9" strokeWidth="7.5" />
                      <path d={returnD} stroke={RETURN_COLOR} strokeWidth="3" strokeDasharray="9 5" />
                    </g>
                  )}

                  {/* Parchment title cartouche */}
                  <g aria-hidden="true">
                    <rect x="24" y="20" width="208" height="45" fill="#f8f2e3" fillOpacity="0.93" stroke="#b8a685" strokeWidth="1" />
                    <rect x="28" y="24" width="200" height="37" fill="none" stroke="#cdbc9e" strokeWidth="0.7" />
                    <text x="36" y="38" fill="#8b6937" fontFamily="ui-monospace, Consolas, monospace" fontSize="8.5" letterSpacing="1.9">
                      THE ITINERARY · 1271–1295
                    </text>
                    <text x="36" y="55" fill={MAP_INK} fontFamily="Georgia, 'Times New Roman', serif" fontSize="16.5" fontStyle="italic">
                      Venice to Khanbaliq
                    </text>
                  </g>

                  {/* Compass */}
                  <g transform="translate(954 58)" aria-hidden="true">
                    <circle r="19" fill="#f8f2e3" fillOpacity="0.85" stroke="#b8a685" strokeWidth="0.9" />
                    <path d="M0 -15 L3.2 0 L0 15 L-3.2 0 Z" fill="#8b6937" />
                    <path d="M-15 0 L0 -3 L15 0 L0 3 Z" fill="#c3ad84" />
                    <text x="0" y="-23" textAnchor="middle" fill={MAP_INK} fontFamily="Georgia, 'Times New Roman', serif" fontSize="11" fontWeight="700">
                      N
                    </text>
                  </g>

                  {/* Interactive waypoint markers */}
                  {markerPositions.map(({ city, x, y, anchorX, anchorY }) => {
                    const isSelected = city.id === selectedId;
                    const isHovered = city.id === hoveredId;
                    const radius = isSelected ? 14.5 : isHovered ? 14 : MARKER_RADIUS;
                    const color = legColor(city.leg);
                    const displaced = Math.hypot(x - anchorX, y - anchorY) > 1;
                    return (
                      <g
                        key={city.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`Waypoint ${city.number}: ${city.historicalName}, ${city.modernLocation}, ${city.dates}. Show details.`}
                        aria-pressed={isSelected}
                        onClick={() => setSelectedId(city.id)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            setSelectedId(city.id);
                          }
                        }}
                        onMouseEnter={() => setHoveredId(city.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        onFocus={() => setHoveredId(city.id)}
                        onBlur={() => setHoveredId(null)}
                        className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2e5e54]"
                        style={{ cursor: 'pointer' }}
                      >
                        <title>
                          {`${city.number}. ${city.historicalName} — ${city.modernLocation} (${city.dates})`}
                        </title>
                        {displaced && (
                          <line
                            x1={anchorX}
                            y1={anchorY}
                            x2={x}
                            y2={y}
                            stroke={color}
                            strokeWidth="1.3"
                            strokeDasharray="2 2.5"
                            strokeLinecap="round"
                            aria-hidden="true"
                          />
                        )}
                        {!displaced && (
                          <circle cx={anchorX} cy={anchorY} r="1.6" fill={color} opacity="0.75" aria-hidden="true" />
                        )}
                        {isSelected && (
                          <circle cx={x} cy={y} r="21" fill="none" stroke="#2e5e54" strokeOpacity="0.42" strokeWidth="1.4" strokeDasharray="3 3" />
                        )}
                        <circle
                          cx={x}
                          cy={y}
                          r={radius}
                          fill={isSelected ? '#2e5e54' : '#fbf6ea'}
                          stroke={isSelected ? '#2e5e54' : color}
                          strokeWidth={isSelected ? 2.4 : 1.9}
                        />
                        <text
                          x={x}
                          y={y}
                          dy="0.36em"
                          textAnchor="middle"
                          fill={isSelected ? '#fbf6ea' : color}
                          fontFamily="ui-monospace, Consolas, monospace"
                          fontSize="11.5"
                          fontWeight="700"
                          pointerEvents="none"
                        >
                          {city.number}
                        </text>
                      </g>
                    );
                  })}

                  {/* Hovered or selected marker label */}
                  <g pointerEvents="none" aria-hidden="true">
                    <rect
                      x={labelX}
                      y={labelY}
                      width={labelWidth}
                      height="27"
                      rx="2"
                      fill="#fffaf0"
                      stroke="#b9a786"
                      strokeWidth="1"
                    />
                    <text
                      x={labelX + 11}
                      y={labelY + 18}
                      fill={MAP_INK}
                      fontFamily="Georgia, 'Times New Roman', serif"
                      fontSize="13"
                      fontWeight="600"
                    >
                      {labelCity.historicalName}
                    </text>
                  </g>
                </svg>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 font-mono text-[9px] uppercase leading-relaxed tracking-[0.12em] text-muted">
                <span>Approximate routes · select a numbered marker</span>
                <span className="flex flex-wrap items-center gap-x-4 gap-y-1" aria-live="polite">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        wikidataStatus === 'ready'
                          ? 'bg-accent'
                          : wikidataStatus === 'error'
                            ? 'bg-ochre'
                            : 'animate-pulse bg-muted'
                      }`}
                      aria-hidden="true"
                    />
                    Gazetteer {gaStatusLabel(wikidataStatus, 'live')}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        atlasStatus === 'ready'
                          ? 'bg-accent'
                          : atlasStatus === 'error'
                            ? 'bg-ochre'
                            : 'animate-pulse bg-muted'
                      }`}
                      aria-hidden="true"
                    />
                    Corridors {gaStatusLabel(atlasStatus, 'live')}
                  </span>
                </span>
              </div>
            </div>

            {/* Selected waypoint dossier */}
            <aside className="flex min-w-0 flex-col border border-line bg-surface/60 p-5 sm:p-6" aria-live="polite">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ochre">
                  Waypoint {padNumber(selectedCity.number)} / {padNumber(resolvedCities.length)}
                </p>
                <span className="border border-line px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                  {legLabel(selectedCity.leg)}
                </span>
              </div>
              <h4 className="mt-3 font-display text-[1.7rem] font-medium leading-tight tracking-tight text-ink">
                {selectedCity.historicalName}
              </h4>
              <p className="mt-1 text-sm text-muted">{selectedCity.modernLocation}</p>

              <dl className="mt-4 space-y-3.5 border-t border-line pt-4 text-sm">
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">Role on the route</dt>
                  <dd className="mt-1 leading-relaxed text-ink">{selectedCity.role}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">Dates (approx.)</dt>
                  <dd className="mt-1 font-mono text-[12px] tabular-nums text-ink">{selectedCity.dates}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">Coordinates</dt>
                  <dd className="mt-1 font-mono text-[12px] tabular-nums leading-relaxed text-ink">
                    {formatCoordinates(selectedCity.coordinates)}
                    <span className="block text-[10px] text-muted">
                      {selectedCity.coordinates[0].toFixed(4)}, {selectedCity.coordinates[1].toFixed(4)}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">Historical aliases</dt>
                  <dd className="mt-1.5 flex flex-wrap gap-1.5">
                    {selectedCity.aliases.slice(0, 6).map((alias) => (
                      <span
                        key={alias}
                        className="border border-line bg-surface px-1.5 py-0.5 font-mono text-[9px] uppercase leading-snug tracking-[0.08em] text-muted"
                      >
                        {alias}
                      </span>
                    ))}
                    {selectedCity.aliases.length > 6 && (
                      <span className="px-1 py-0.5 font-mono text-[9px] text-muted">+{selectedCity.aliases.length - 6}</span>
                    )}
                  </dd>
                </div>
              </dl>

              <div className="mt-auto flex flex-wrap gap-2 pt-5">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={(event) => openWiki(selectedCity, event.currentTarget)}
                  aria-haspopup="dialog"
                >
                  Read encyclopedia summary
                </button>
                <button type="button" className="btn" onClick={cycleWaypoint}>
                  Next waypoint →
                </button>
              </div>
            </aside>
          </div>
        </div>
      </div>

      {/* ============================== CITY DOSSIER MODAL ============================== */}
      {activeWikiCity && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm sm:p-6"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setWikiCityId(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="city-dialog-title"
            className="paper-note relative max-h-[90vh] w-full max-w-2xl overflow-y-auto bg-surface"
          >
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-surface/95 px-5 py-4 backdrop-blur-sm sm:px-7">
              <div className="min-w-0">
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-ochre">
                  Encyclopedia summary · Waypoint {padNumber(activeWikiCity.number)}
                </p>
                <h3 id="city-dialog-title" className="mt-1 font-display text-2xl font-medium leading-tight tracking-tight text-ink">
                  {activeWikiCity.historicalName}
                </h3>
              </div>
              <button
                ref={wikiCloseRef}
                type="button"
                onClick={() => setWikiCityId(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center border border-line text-muted transition-colors hover:border-accent hover:text-accent"
                aria-label="Close encyclopedia summary"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <div className="px-5 py-5 sm:px-7 sm:py-6">
              <p className="text-sm leading-relaxed text-muted">
                <span className="font-medium text-ink">{activeWikiCity.modernLocation}</span>
                <span className="mx-2 text-muted/60" aria-hidden="true">
                  ·
                </span>
                {activeWikiCity.role}
              </p>

              <div className="mt-5 space-y-5">
                {activeWikiCity.wikipedia.map((source: WikiSource) => {
                  const state = wikiState[source.title];
                  if (!state || state.status === 'loading') {
                    return (
                      <div key={source.title} className="border-t border-line pt-4" aria-live="polite">
                        <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
                          Loading summary · {source.label}
                        </p>
                        <div className="mt-3 space-y-2.5" aria-hidden="true">
                          <div className="h-3.5 w-full animate-pulse bg-line" />
                          <div className="h-3.5 w-11/12 animate-pulse bg-line" />
                          <div className="h-3.5 w-4/5 animate-pulse bg-line" />
                        </div>
                      </div>
                    );
                  }

                  if (state.status === 'error') {
                    return (
                      <div key={source.title} className="border-t border-line pt-4">
                        <p className="font-display text-lg font-medium tracking-tight text-ink">{source.label}</p>
                        <p className="mt-1.5 text-sm leading-relaxed text-muted">
                          The summary could not be loaded right now ({state.error}). Please try again.
                        </p>
                        <button type="button" className="btn mt-3" onClick={() => void loadWiki(source.title)}>
                          Retry summary
                        </button>
                      </div>
                    );
                  }

                  const summary = state.summary;
                  return (
                    <section key={source.title} className="border-t border-line pt-4 first:border-t-0 first:pt-0">
                      <div className="grid gap-4 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:items-start">
                        {summary.thumbnail && (
                          <img
                            src={summary.thumbnail.source}
                            alt={`Illustration for ${summary.title}`}
                            width={summary.thumbnail.width}
                            height={summary.thumbnail.height}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-auto w-full border border-line bg-paper-deep object-cover sm:max-h-44"
                          />
                        )}
                        <div className={summary.thumbnail ? '' : 'sm:col-span-2'}>
                          {activeWikiCity.wikipedia.length > 1 && (
                            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">{source.label}</p>
                          )}
                          <h4 className="font-display text-xl font-medium leading-snug tracking-tight text-ink">
                            {summary.title}
                          </h4>
                          {summary.description && (
                            <p className="mt-1 font-mono text-[10px] uppercase leading-relaxed tracking-[0.1em] text-ochre">
                              {summary.description}
                            </p>
                          )}
                          <p className="mt-2.5 text-[15px] leading-relaxed text-ink/85">{summary.extract}</p>
                        </div>
                      </div>
                    </section>
                  );
                })}
              </div>

              <div className="mt-6 border-t border-line pt-4">
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">Coordinates</dt>
                    <dd className="mt-1 font-mono text-[12px] tabular-nums text-ink">
                      {formatCoordinates(activeWikiCity.coordinates)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">Linked-data record</dt>
                    <dd className="mt-1 font-mono text-[12px] text-ink">{activeWikiCity.wikidataIds.join(' · ')}</dd>
                  </div>
                </dl>
                <div className="mt-3">
                  <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">Historical aliases</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">
                    {activeWikiCity.aliases.slice(0, 12).join(' · ')}
                    {activeWikiCity.aliases.length > 12 ? ` · +${activeWikiCity.aliases.length - 12} more` : ''}
                  </p>
                </div>
                <p className="mt-4 text-xs leading-relaxed text-muted">
                  Summaries are quoted from open encyclopedic sources under CC BY-SA. Coordinates and aliases refresh live
                  from the linked-data gazetteer.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
