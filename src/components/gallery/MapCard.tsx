import type { GalleryItem, GalleryUi } from '../../types/map';
import { absoluteMediaUrl, pinterestPinUrl, mapPageUrl } from '../../lib/share';
import MapImage from './MapImage';
import { ArrowUpRightIcon, PinIcon } from './icons';

interface Props {
  item: GalleryItem;
  ui: GalleryUi;
  siteUrl: string;
  onQuickView: (item: GalleryItem) => void;
}

export default function MapCard({ item, ui, siteUrl, onQuickView }: Props) {
  const pageUrl = mapPageUrl(siteUrl, item.id);
  const mediaUrl = absoluteMediaUrl(siteUrl, item.thumbnail);
  const description = `${item.title}${item.year ? ` (${item.year})` : ''} · Vintage map from ${item.country}`;
  const pinUrl = pinterestPinUrl({ pageUrl, mediaUrl, description });
  const detailHref = `/map/${item.id}/`;
  const alt = `${item.title}${item.year ? `, ${item.year}` : ''}${item.country ? `, ${item.country}` : ''} — vintage map`;

  return (
    <figure className="map-frame group mb-5 break-inside-avoid p-2.5">
      <div className="relative overflow-hidden bg-paper-deep">
        <button
          type="button"
          className="block w-full cursor-zoom-in text-left"
          onClick={() => onQuickView(item)}
          aria-label={`${ui.quickView}: ${item.title}`}
        >
          <MapImage
            src={item.thumbnail}
            alt={alt}
            className="h-auto w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.025]"
            data-pin-media={mediaUrl}
            data-pin-description={description}
            data-pin-url={pageUrl}
          />
          <span className="pointer-events-none absolute inset-x-0 bottom-0 flex translate-y-2 items-center justify-between bg-gradient-to-t from-black/65 to-transparent px-3 pb-2.5 pt-10 font-mono text-[9px] uppercase tracking-[0.16em] text-white opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <span>{ui.quickView}</span>
            <span aria-hidden="true">+</span>
          </span>
        </button>

        <a
          href={pinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center border border-white/40 bg-paper/90 text-ink backdrop-blur-sm transition-colors hover:border-accent hover:bg-accent hover:text-accent-ink"
          aria-label={`${ui.save} "${item.title}" on Pinterest`}
          data-pin-do="buttonPin"
          data-pin-media={mediaUrl}
          data-pin-description={description}
          data-pin-url={pageUrl}
        >
          <PinIcon className="h-3.5 w-3.5" />
        </a>
      </div>

      <figcaption className="px-1 pb-1 pt-3">
        <div className="flex items-start justify-between gap-3">
          <a
            href={detailHref}
            className="font-display text-[17px] font-medium leading-snug transition-colors hover:text-accent"
          >
            {item.title}
          </a>
          <a
            href={detailHref}
            className="mt-0.5 shrink-0 text-muted transition-colors hover:text-accent"
            aria-label={`${ui.viewDetails}: ${item.title}`}
          >
            <ArrowUpRightIcon className="h-3.5 w-3.5" />
          </a>
        </div>
        <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
          {item.year ?? 'Undated'} · {item.country}
        </p>
        <p className="mt-1 line-clamp-1 text-xs text-muted">{item.provider}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {item.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="chip">
              {tag}
            </span>
          ))}
        </div>
      </figcaption>
    </figure>
  );
}
