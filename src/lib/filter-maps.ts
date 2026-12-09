import type { GalleryItem } from '../types/map';
import { eraSortValue } from './era';

export interface MapFilters {
  query: string;
  tag: string;
  decade: string;
  country: string;
  license: string;
}

export const EMPTY_FILTERS: MapFilters = {
  query: '',
  tag: '',
  decade: '',
  country: '',
  license: '',
};

export interface FilterOption {
  value: string;
  count: number;
}

export interface FilterOptions {
  tags: FilterOption[];
  decades: FilterOption[];
  countries: FilterOption[];
  licenses: FilterOption[];
}

function fold(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function countValues(values: string[]): FilterOption[] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()].map(([value, count]) => ({ value, count }));
}

export function getFilterOptions(items: GalleryItem[]): FilterOptions {
  return {
    tags: countValues(items.flatMap((item) => item.tags)).sort((a, b) => a.value.localeCompare(b.value)),
    decades: countValues(items.map((item) => item.decade)).sort(
      (a, b) => eraSortValue(a.value) - eraSortValue(b.value),
    ),
    countries: countValues(items.map((item) => item.country)).sort((a, b) => a.value.localeCompare(b.value)),
    licenses: countValues(items.map((item) => item.license)).sort(
      (a, b) => b.count - a.count || a.value.localeCompare(b.value),
    ),
  };
}

export function filterMaps(items: GalleryItem[], filters: MapFilters): GalleryItem[] {
  const tokens = fold(filters.query.trim()).split(/\s+/).filter(Boolean);

  return items.filter((item) => {
    if (filters.tag && !item.tags.includes(filters.tag)) return false;
    if (filters.decade && item.decade !== filters.decade) return false;
    if (filters.country && item.country !== filters.country) return false;
    if (filters.license && item.license !== filters.license) return false;

    if (tokens.length > 0) {
      const haystack = fold(
        [
          item.title,
          item.provider,
          item.country,
          item.decade,
          item.year ? String(item.year) : '',
          item.license,
          ...item.tags,
        ].join(' '),
      );
      if (!tokens.every((token) => haystack.includes(token))) return false;
    }

    return true;
  });
}

export function hasActiveFilters(filters: MapFilters): boolean {
  return Object.values(filters).some(Boolean);
}
