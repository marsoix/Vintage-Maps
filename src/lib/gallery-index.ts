import type { GalleryItem, MapRecord } from '../types/map';

/**
 * Size of each JSON shard served from /data/archive-index/ and
 * /data/collections/[slug]/. Keeping shards small lets the browser render the
 * first page immediately and stream the rest of the index afterwards.
 */
export const INDEX_SHARD_SIZE = 250;

/** How many compact records are embedded in the initial HTML payload. */
export const INITIAL_GALLERY_ITEMS = 24;

/** Strip a full archive record down to the fields the gallery actually uses. */
export function toGalleryItem(item: MapRecord): GalleryItem {
  return {
    id: item.id,
    title: item.title,
    year: item.year,
    decade: item.decade,
    country: item.country,
    provider: item.provider,
    tags: item.tags,
    thumbnail: item.thumbnail,
    license: item.rights.label,
  };
}

export function toGalleryItems(items: MapRecord[]): GalleryItem[] {
  return items.map(toGalleryItem);
}

export function shardCount(total: number): number {
  return Math.max(1, Math.ceil(total / INDEX_SHARD_SIZE));
}

export function archiveIndexShardPaths(total: number): string[] {
  return Array.from({ length: shardCount(total) }, (_, index) => `/data/archive-index/${index + 1}.json`);
}

export function collectionIndexShardPaths(slug: string, total: number): string[] {
  return Array.from(
    { length: shardCount(total) },
    (_, index) => `/data/collections/${slug}/${index + 1}.json`,
  );
}
