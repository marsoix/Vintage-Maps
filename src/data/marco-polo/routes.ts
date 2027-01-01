import type { LonLat } from './land';

/**
 * Historical trade corridors drawn beneath the Marco Polo itinerary.
 *
 * The coordinates are an offline snapshot of the simplified geometries served
 * by the AtlasPI historical-geography API (routes 1, 18 and 36). The browser
 * refreshes them on load, so the map still renders if the API is slow or down.
 */
export interface ReferenceRoute {
  id: number;
  name: string;
  routeType: string;
  startYear: number;
  endYear: number;
  coordinates: LonLat[];
}

export const REFERENCE_ROUTES: ReferenceRoute[] = [
  {
    id: 1,
    name: 'Silk Road',
    routeType: 'CARAVAN',
    startYear: -130,
    endYear: 1453,
    coordinates: [
      [108.95, 34.27],
      [87.62, 43.83],
      [75.99, 39.47],
      [72.58, 40.52],
      [64.42, 39.77],
      [59.6, 36.3],
      [51.42, 35.69],
      [40.68, 39.93],
      [36.3, 36.2],
      [28.98, 41.01],
    ],
  },
  {
    id: 18,
    name: 'Maritime Silk Road',
    routeType: 'SEA',
    startYear: 100,
    endYear: 1500,
    coordinates: [
      [121.47, 31.22],
      [118.78, 32.06],
      [119.3, 26.08],
      [118.11, 24.48],
      [110.38, 20.02],
      [109.2, 12.24],
      [107.2, 10],
      [103.85, 1.29],
      [98.3, 7.88],
      [96.16, 16.8],
      [92.35, 23.13],
      [88.36, 22.57],
      [80.2, 13.08],
      [79.85, 6.93],
      [76.22, 9.94],
      [72.83, 18.96],
      [69.66, 22.82],
      [56.27, 26.57],
      [50.79, 12.45],
      [32.58, 29.97],
      [31.25, 30.04],
    ],
  },
  {
    id: 36,
    name: 'Quanzhou–Aden Song-Yuan Ceramic Route',
    routeType: 'SEA',
    startYear: 960,
    endYear: 1368,
    coordinates: [
      [118.68, 24.87],
      [114.16, 22.29],
      [106.7, 10.77],
      [103.85, 1.29],
      [98.68, 3.85],
      [79.85, 6.93],
      [75.78, 11.26],
      [45.03, 12.78],
    ],
  },
];

export const ATLASPI_ROUTE_IDS = REFERENCE_ROUTES.map((route) => route.id);
