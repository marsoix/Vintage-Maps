import { useEffect, useMemo, useRef, useState } from 'react';

/**
 * Client-side gallery backed by the Europeana Search API.
 *
 * The query is deliberately grouped as `Marco Polo AND (map OR atlas)` so the
 * response stays focused on cartography and travel accounts instead of every
 * object that merely mentions Marco Polo (airports, hotels, fashion, films).
 * A public demo key is used when no build-time key is supplied; no backend,
 * proxy or SDK is involved.
 */

const EUROPEANA_ENDPOINT = 'https://api.europeana.eu/record/v2/search.json';
export const EUROPEANA_QUERY = 'Marco Polo AND (map OR atlas)';

interface EuropeanaGalleryProps {
  /** Build-time public key; falls back to Europeana's public demo key. */
  apiKey?: string;
  initialCount?: number;
  pageSize?: number;
}

interface RawEuropeanaItem {
  id?: string;
  title?: string[];
  dcTitleLangAware?: Record<string, string[] | undefined>;
  dcDescription?: string[];
  dcDescriptionLangAware?: Record<string, string[] | undefined>;
  dataProvider?: string[];
  provider?: string[];
  edmPreview?: string[];
  edmIsShownBy?: string[];
  year?: string[];
  dcDate?: string[];
  edmTimespanLabel?: Array<Record<string, string[] | string>>;
  type?: string;
  rights?: string[];
}

interface GalleryRecord {
  id: string;
  title: string;
  institution: string;
  dateLabel: string;
  typeLabel: string;
  image: string;
  description: string;
  rightsLabel: string;
}

interface EuropeanaResponse {
  success?: boolean;
  error?: string;
  totalResults?: number;
  items?: RawEuropeanaItem[];
}

const LOADING_CARDS = 6;

function decodeEntities(value: string): string {
  const named: Record<string, string> = {
    amp: '&',
    quot: '"',
    apos: "'",
    lt: '<',
    gt: '>',
    nbsp: ' ',
  };
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&([a-z]+);/gi, (match, name: string) => named[name.toLowerCase()] ?? match);
}

function cleanText(value: unknown): string {
  if (value == null) return '';
  return decodeEntities(String(value))
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function firstString(...values: Array<string[] | string | undefined>): string {
  for (const value of values) {
    if (typeof value === 'string') {
      const candidate = cleanText(value);
      if (candidate) return candidate;
      continue;
    }
    const candidate = value?.map(cleanText).find(Boolean);
    if (candidate) return candidate;
  }
  return '';
}

function upgradeToHttps(url: string): string {
  return url.replace(/^http:\/\//i, 'https://');
}

interface BlScan {
  volume: string;
  scan: string;
}

const BL_MAP_TITLE = /^map from\s*["“]?\s*\[?the book of ser marco polo/i;

function extractBlScan(item: RawEuropeanaItem): BlScan | null {
  const text = firstString(
    item.dcDescriptionLangAware?.en,
    item.dcDescriptionLangAware?.def,
    item.dcDescription,
    Object.values(item.dcDescriptionLangAware ?? {}).find((entry) => Array.isArray(entry)),
  );
  const match = text.match(/scan\s+(\d+)\s+from\s+volume\s+(\d+)/i);
  return match ? { scan: match[1], volume: match[2] } : null;
}

function pickTitle(item: RawEuropeanaItem, dateLabel: string, scan: BlScan | null): string {
  const raw = firstString(
    item.dcTitleLangAware?.en,
    item.dcTitleLangAware?.def,
    item.title,
    Object.values(item.dcTitleLangAware ?? {}).find((entry) => Array.isArray(entry)),
  );
  const title = raw.replace(/^\[(.*)\]$/, '$1').trim();
  if (!title) return 'Untitled archive record';

  if (BL_MAP_TITLE.test(title)) {
    const base = dateLabel
      ? `Map sheet from The Book of Ser Marco Polo (${dateLabel})`
      : 'Map sheet from The Book of Ser Marco Polo';
    return scan ? `${base} · vol. ${scan.volume}, scan ${scan.scan}` : base;
  }
  if (/abraham cresques/i.test(title) && /atlas catalan/i.test(title)) {
    return 'Catalan Atlas (Abraham Cresques, 1375)';
  }
  if (/^marco polo venetiano/i.test(title)) {
    return 'Marco Polo Veneticano: Delle Maraviglie del Mondo';
  }
  return title.length > 120 ? `${title.slice(0, 117).trimEnd()}…` : title;
}

function pickDate(item: RawEuropeanaItem): string {
  const direct = firstString(item.year);
  if (direct) return direct.slice(0, 24);
  const fromDate = firstString(item.dcDate).match(/\b(1[0-9]{3}|20[0-2][0-9])\b/);
  if (fromDate) return fromDate[1];
  const timespan = item.edmTimespanLabel?.map((entry) => firstString(entry.def)).find(Boolean);
  return timespan ? timespan.slice(0, 24) : '';
}

function pickDescription(item: RawEuropeanaItem): string {
  const raw = firstString(
    item.dcDescriptionLangAware?.en,
    item.dcDescriptionLangAware?.def,
    item.dcDescription,
    Object.values(item.dcDescriptionLangAware ?? {}).find((entry) => Array.isArray(entry)),
  );
  if (!raw) return '';
  return raw.length > 340 ? `${raw.slice(0, 337).trimEnd()}…` : raw;
}

function typeLabel(type?: string): string {
  const key = (type ?? '').toUpperCase();
  if (key === 'IMAGE') return 'Digitised image';
  if (key === 'TEXT') return 'Digitised text';
  if (key === 'SOUND') return 'Audio record';
  if (key === 'VIDEO') return 'Moving image';
  return 'Archive record';
}

function rightsLabel(url?: string): string {
  const value = (url ?? '').toLowerCase();
  if (!value) return 'See record';
  if (value.includes('publicdomain/zero')) return 'CC0';
  if (value.includes('publicdomain/mark')) return 'Public domain';
  if (value.includes('/by-nc-sa/')) return 'CC BY-NC-SA';
  if (value.includes('/by-nc/')) return 'CC BY-NC';
  if (value.includes('/by-sa/')) return 'CC BY-SA';
  if (value.includes('/by/')) return 'CC BY';
  if (value.includes('noc-nc')) return 'No known copyright (non-commercial)';
  if (value.includes('noc-oklr')) return 'No known copyright (other restrictions)';
  if (value.includes('rightsstatements.org')) return 'Rights statement';
  if (value.includes('/inc/')) return 'In copyright';
  return 'See record';
}

const EXCLUDED_TITLES = /corso del reno|^building other$|^other$|^the pioneers\./i;
const RELEVANT_TEXT =
  /marco polo|marco pauli|il milione|cresques|catalan|book of ser marco polo|voyages|journeys|asia|oriente|orient|orbis|regionibus|imagines mundi|sanuto|map from|plan de p[ée]kin|mappa|carta|atlas/i;

function normaliseItem(item: RawEuropeanaItem, index: number): GalleryRecord | null {
  const rawType = (item.type ?? '').toUpperCase();
  if (rawType === 'VIDEO' || rawType === 'SOUND') return null;

  const image = upgradeToHttps(firstString(item.edmPreview, item.edmIsShownBy));
  if (!image) return null;

  const dateLabel = pickDate(item);
  const blScan = extractBlScan(item);
  const title = pickTitle(item, dateLabel, blScan);
  const description = blScan
    ? `Digitised plate from H. Yule’s 1875 edition of The Book of Ser Marco Polo (volume ${blScan.volume}, scan ${blScan.scan}).`
    : pickDescription(item);
  const haystack = `${title} ${description} ${cleanText(item.dcTitleLangAware?.def)}`;
  if (EXCLUDED_TITLES.test(title) || !RELEVANT_TEXT.test(haystack)) return null;

  const institution = firstString(item.dataProvider, item.provider) || 'Open cultural heritage collection';
  return {
    id: cleanText(item.id) || `record-${index}`,
    title,
    institution,
    dateLabel,
    typeLabel: typeLabel(rawType),
    image,
    description,
    rightsLabel: rightsLabel(item.rights?.[0]),
  };
}

function SkeletonCard() {
  return (
    <div className="paper-note overflow-hidden" aria-hidden="true">
      <div className="aspect-[4/3] animate-pulse border-b border-line bg-paper-deep" />
      <div className="space-y-3 p-4">
        <div className="h-2.5 w-20 animate-pulse bg-line" />
        <div className="h-4 w-11/12 animate-pulse bg-line" />
        <div className="h-4 w-7/12 animate-pulse bg-line" />
        <div className="h-2.5 w-1/2 animate-pulse bg-line" />
      </div>
    </div>
  );
}

function GalleryImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-paper-deep px-6 text-center text-muted ${className ?? ''}`}
        role="img"
        aria-label={`${alt} — image preview unavailable`}
      >
        <svg viewBox="0 0 24 24" className="h-7 w-7 opacity-60" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <path d="M4 5h16v14H4z" strokeLinejoin="round" />
          <path d="m4 16 5-5 4 4 3-3 4 4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="font-mono text-[9px] uppercase tracking-[0.14em]">Image preview unavailable</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={640}
      height={480}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`h-full w-full object-contain ${className ?? ''}`}
    />
  );
}

export default function ArchiveGallery({
  apiKey = 'api2demo',
  initialCount = 12,
  pageSize = 6,
}: EuropeanaGalleryProps) {
  const [records, setRecords] = useState<GalleryRecord[]>([]);
  const [totalResults, setTotalResults] = useState(0);
  const [visibleCount, setVisibleCount] = useState(initialCount);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retryToken, setRetryToken] = useState(0);
  const [activeRecord, setActiveRecord] = useState<GalleryRecord | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      wskey: apiKey,
      query: EUROPEANA_QUERY,
      rows: '60',
      media: 'true',
      profile: 'standard',
    });

    setStatus('loading');

    (async () => {
      try {
        const response = await fetch(`${EUROPEANA_ENDPOINT}?${params.toString()}`, {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        if (!response.ok) throw new Error(`Archive request failed with HTTP ${response.status}`);
        const payload = (await response.json()) as EuropeanaResponse;
        if (payload.success === false || payload.error) {
          throw new Error(payload.error || 'Archive request was rejected');
        }

        const seen = new Set<string>();
        const next: GalleryRecord[] = [];
        for (const [index, item] of (payload.items ?? []).entries()) {
          const record = normaliseItem(item, index);
          if (!record || seen.has(record.id)) continue;
          seen.add(record.id);
          next.push(record);
        }

        setRecords(next);
        setTotalResults(Number(payload.totalResults) || next.length);
        setVisibleCount(initialCount);
        setStatus('ready');
      } catch (error) {
        if (controller.signal.aborted) return;
        console.warn('Europeana gallery could not be loaded:', error);
        setStatus('error');
      }
    })();

    return () => controller.abort();
  }, [apiKey, initialCount, retryToken]);

  const visibleRecords = useMemo(() => records.slice(0, visibleCount), [records, visibleCount]);

  useEffect(() => {
    if (!activeRecord) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveRecord(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      lastTriggerRef.current?.focus();
    };
  }, [activeRecord]);

  function openRecord(record: GalleryRecord, trigger: HTMLButtonElement | null) {
    lastTriggerRef.current = trigger;
    setActiveRecord(record);
  }

  return (
    <div className="not-prose mt-8" data-gallery="open-archive" data-status={status}>
      <div className="flex flex-wrap items-end justify-between gap-4 border-y border-line py-4">
        <div className="max-w-2xl">
          <p className="eyebrow">Live archive gallery</p>
          <h3 className="mt-2 font-display text-2xl font-medium tracking-tight text-ink sm:text-[1.75rem]">
            Maps, atlases &amp; manuscripts of Marco Polo’s world
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Digitised cartography and travel accounts from contributing libraries, loaded directly in your browser.
            Select any record to inspect it in place.
          </p>
        </div>
        <p className="font-mono text-[10px] uppercase leading-relaxed tracking-[0.14em] text-muted" aria-live="polite">
          {status === 'loading' && 'Loading archive records…'}
          {status === 'ready' && (
            <>
              <span className="text-ink">{records.length}</span> records
              {totalResults > records.length ? ` · ${totalResults} matches` : ' · live'}
            </>
          )}
          {status === 'error' && <span className="text-ochre">Gallery unavailable</span>}
        </p>
      </div>

      {status === 'loading' && (
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading archive gallery">
          {Array.from({ length: LOADING_CARDS }, (_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      )}

      {status === 'error' && (
        <div className="paper-note mt-7 flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-xl font-medium tracking-tight text-ink">The archive gallery could not be loaded.</p>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">
              The open archive service may be temporarily busy. Try again to fetch the latest records.
            </p>
          </div>
          <button type="button" className="btn btn-primary shrink-0" onClick={() => setRetryToken((value) => value + 1)}>
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && records.length === 0 && (
        <div className="paper-note mt-7 p-6">
          <p className="font-display text-xl font-medium tracking-tight text-ink">No illustrated records arrived for this query.</p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Try again shortly; the archive index is updated continuously by its contributing institutions.
          </p>
        </div>
      )}

      {status === 'ready' && records.length > 0 && (
        <>
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleRecords.map((record) => (
              <article
                key={record.id}
                className="paper-note group flex min-w-0 flex-col overflow-hidden"
                data-record-id={record.id}
              >
                <div className="relative aspect-[4/3] overflow-hidden border-b border-line bg-paper-deep">
                  <GalleryImage
                    src={record.image}
                    alt={`${record.title} — ${record.institution}`}
                    className="transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                  />
                  {record.dateLabel && (
                    <span className="absolute left-3 top-3 border border-line bg-surface/95 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                      {record.dateLabel}
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-ochre">{record.typeLabel}</p>
                  <h4 className="mt-1.5 font-display text-[1.08rem] font-medium leading-snug tracking-tight text-ink">
                    {record.title}
                  </h4>
                  <p className="mt-2.5 flex items-start gap-2 text-[13px] leading-snug text-muted">
                    <svg viewBox="0 0 24 24" className="mt-0.5 h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                      <path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span>{record.institution}</span>
                  </p>
                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3.5">
                    <span className="font-mono text-[9px] uppercase leading-snug tracking-[0.12em] text-muted">
                      {record.rightsLabel}
                    </span>
                    <button
                      type="button"
                      onClick={(event) => openRecord(record, event.currentTarget)}
                      className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-accent transition-colors hover:text-ink"
                      aria-label={`Inspect ${record.title}`}
                    >
                      Inspect →
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
            <p className="text-xs leading-relaxed text-muted">
              Showing {visibleRecords.length} of {records.length} illustrated records. Images and rights statements remain
              with their contributing institutions.
            </p>
            {visibleRecords.length < records.length && (
              <button type="button" className="btn" onClick={() => setVisibleCount((value) => value + pageSize)}>
                Load more records
              </button>
            )}
          </div>
        </>
      )}

      {activeRecord && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm sm:p-6"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setActiveRecord(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="record-dialog-title"
            className="paper-note relative grid max-h-[90vh] w-full max-w-4xl overflow-y-auto bg-surface md:grid-cols-[1.15fr_0.85fr]"
          >
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setActiveRecord(null)}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center border border-line bg-surface/95 text-muted transition-colors hover:border-accent hover:text-accent"
              aria-label="Close record details"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
              </svg>
            </button>

            <div className="flex min-h-[16rem] items-center justify-center border-b border-line bg-paper-deep p-4 sm:p-6 md:border-b-0 md:border-r">
              <GalleryImage
                src={activeRecord.image}
                alt={`${activeRecord.title} — ${activeRecord.institution}`}
                className="max-h-[52vh] w-auto max-w-full object-contain shadow-[0_18px_40px_-26px_rgba(0,0,0,0.65)] md:max-h-[70vh]"
              />
            </div>

            <div className="flex flex-col p-5 sm:p-7">
              <p className="pr-10 font-mono text-[9px] uppercase tracking-[0.14em] text-ochre">
                {activeRecord.typeLabel}
                {activeRecord.dateLabel ? ` · ${activeRecord.dateLabel}` : ''}
              </p>
              <h4 id="record-dialog-title" className="mt-2 font-display text-2xl font-medium leading-tight tracking-tight text-ink">
                {activeRecord.title}
              </h4>
              <dl className="mt-5 space-y-3 border-t border-line pt-4 text-sm">
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">Contributing institution</dt>
                  <dd className="mt-1 leading-snug text-ink">{activeRecord.institution}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">Rights statement</dt>
                  <dd className="mt-1 leading-snug text-ink">{activeRecord.rightsLabel}</dd>
                </div>
                {activeRecord.description && (
                  <div>
                    <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">Catalogue note</dt>
                    <dd className="mt-1 leading-relaxed text-muted">{activeRecord.description}</dd>
                  </div>
                )}
              </dl>
              <div className="mt-auto pt-6">
                <button type="button" className="btn w-full" onClick={() => setActiveRecord(null)}>
                  Close record
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
