import rawItems from '../data/items.json';
import { DECADE_BLURBS, LICENSE_ORDER, TAGS, type TagDefinition } from '../config/site';
import type { MapRecord } from '../types/map';
import { formatYearRange } from './format';
import { eraSortValue } from './era';

export { eraSortValue } from './era';

/** All maps in the archive. Replace src/data/items.json to change the niche. */
export const maps: MapRecord[] = (rawItems as MapRecord[]).filter((item) => item?.id && item?.title);

const mapIndex = new Map(maps.map((item) => [item.id, item]));

export function getMapById(id: string): MapRecord | undefined {
  return mapIndex.get(id);
}

export type TagWithCount = TagDefinition & { count: number };

export function getTagsInUse(): TagWithCount[] {
  return TAGS.map((tag) => ({
    ...tag,
    count: maps.filter((item) => item.tags.includes(tag.name)).length,
  })).filter((tag) => tag.count > 0);
}

export function getDecadesInUse(): string[] {
  return [...new Set(maps.map((item) => item.decade))].sort((a, b) => eraSortValue(a) - eraSortValue(b));
}

export function getCountriesInUse(): string[] {
  return [...new Set(maps.map((item) => item.country))].sort((a, b) => a.localeCompare(b));
}

export function getLicensesInUse(): string[] {
  const labels = [...new Set(maps.map((item) => item.rights.label))];
  return labels.sort((a, b) => {
    const ai = LICENSE_ORDER.indexOf(a as (typeof LICENSE_ORDER)[number]);
    const bi = LICENSE_ORDER.indexOf(b as (typeof LICENSE_ORDER)[number]);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi) || a.localeCompare(b);
  });
}

export function getProvidersInUse(): string[] {
  return [...new Set(maps.map((item) => item.provider))].sort((a, b) => a.localeCompare(b));
}

export function getArchiveStats() {
  const years = maps.map((item) => item.year);
  return {
    total: maps.length,
    countries: getCountriesInUse().length,
    eras: getDecadesInUse().length,
    categories: getTagsInUse().length,
    providers: getProvidersInUse().length,
    yearRange: formatYearRange(years),
  };
}

export function decadeBlurb(era: string): string {
  return DECADE_BLURBS[era] ?? `A selection of historical maps from the ${era}.`;
}

/** Same-country, same-era and shared-tag neighbours for internal linking. */
export function getRelatedMaps(item: MapRecord, limit = 6): MapRecord[] {
  return maps
    .filter((candidate) => candidate.id !== item.id)
    .map((candidate) => {
      const sharedTags = candidate.tags.filter((tag) => item.tags.includes(tag)).length;
      const score =
        sharedTags * 4 +
        (candidate.country === item.country ? 2 : 0) +
        (candidate.decade === item.decade ? 1 : 0) +
        (candidate.provider === item.provider ? 1 : 0);
      const yearDistance = Math.abs((candidate.year ?? 9999) - (item.year ?? 9999));
      return { candidate, score, yearDistance };
    })
    .filter(({ score }) => score > 0)
    .sort(
      (a, b) =>
        b.score - a.score || a.yearDistance - b.yearDistance || a.candidate.title.localeCompare(b.candidate.title),
    )
    .slice(0, limit)
    .map(({ candidate }) => candidate);
}
