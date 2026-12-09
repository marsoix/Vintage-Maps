import type { APIRoute } from 'astro';
import { getCollections } from '../../../../lib/collections';
import { INDEX_SHARD_SIZE, toGalleryItems } from '../../../../lib/gallery-index';
import type { GalleryItem } from '../../../../types/map';

/** Compact, sharded index for each collection page. */
export function getStaticPaths() {
  const paths: Array<{
    params: { slug: string; page: string };
    props: { items: GalleryItem[] };
  }> = [];

  for (const collection of getCollections()) {
    const items = toGalleryItems(collection.items);
    for (let offset = 0, page = 1; offset < items.length; offset += INDEX_SHARD_SIZE, page += 1) {
      paths.push({
        params: { slug: collection.slug, page: String(page) },
        props: { items: items.slice(offset, offset + INDEX_SHARD_SIZE) },
      });
    }
  }

  return paths;
}

export const GET: APIRoute = ({ props }) => {
  const items = props.items as GalleryItem[];
  return new Response(JSON.stringify(items), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
