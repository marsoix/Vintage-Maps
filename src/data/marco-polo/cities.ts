/**
 * Editorial waypoint data for the Marco Polo route page.
 *
 * Coordinates are stored as [latitude, longitude] and seeded from the linked
 * Wikidata entities listed on each waypoint. The client refreshes them (and the
 * historical aliases) live through the Wikidata API; these values keep the
 * server-rendered page and the SVG map useful before the request resolves.
 */

export interface WikiSource {
  /** English Wikipedia page title used with the REST summary endpoint. */
  title: string;
  label: string;
}

export interface CityWaypoint {
  id: string;
  number: number;
  historicalName: string;
  modernLocation: string;
  role: string;
  dates: string;
  coordinates: [number, number];
  wikipedia: WikiSource[];
  wikidataIds: string[];
  /** Editorial aliases shown immediately; Wikidata aliases are merged in live. */
  aliases: string[];
  /** Which leg of the journey this waypoint belongs to. */
  leg: 'outbound' | 'return' | 'both';
}

export const MARCO_POLO_CITIES: CityWaypoint[] = [
  {
    id: 'venice',
    number: 1,
    historicalName: 'Venice',
    modernLocation: 'Venice, Italy',
    role: 'Departure and return port; maritime republic',
    dates: '1271 / 1295',
    coordinates: [45.4397, 12.3319],
    wikipedia: [{ title: 'Venice', label: 'Venice' }],
    wikidataIds: ['Q641'],
    aliases: ['Venezia', 'La Serenissima'],
    leg: 'both',
  },
  {
    id: 'acre',
    number: 2,
    historicalName: 'Acre',
    modernLocation: 'Akko, Israel',
    role: 'Eastern Mediterranean gateway and Crusader port',
    dates: '1271',
    coordinates: [32.9261, 35.0839],
    wikipedia: [{ title: 'Acre, Israel', label: 'Acre' }],
    wikidataIds: ['Q126084'],
    aliases: ['Akko', 'Akka', 'Saint-Jean d’Acre'],
    leg: 'outbound',
  },
  {
    id: 'hormuz',
    number: 3,
    historicalName: 'Hormuz',
    modernLocation: 'Strait of Hormuz, Iran',
    role: 'Persian Gulf trade hub (abandoned sea route for overland)',
    dates: '1272',
    coordinates: [27.095, 56.4528],
    wikipedia: [{ title: 'Hormuz, Iran', label: 'Hormuz' }],
    wikidataIds: ['Q888643'],
    aliases: ['Ormus', 'New Hormuz'],
    leg: 'both',
  },
  {
    id: 'khorasan-pamir',
    number: 4,
    historicalName: 'Khorasan & Pamir',
    modernLocation: 'Northeastern Iran / Tajikistan',
    role: 'High-altitude mountain crossings ("Roof of the World")',
    dates: '1273',
    coordinates: [39.0019, 72.0],
    wikipedia: [
      { title: 'Khorasan', label: 'Khorasan' },
      { title: 'Pamir Mountains', label: 'Pamir Mountains' },
    ],
    wikidataIds: ['Q161750', 'Q2352322'],
    aliases: ['Khorasan', 'Khurasan', 'Pamir Mountains', 'The Pamirs'],
    leg: 'outbound',
  },
  {
    id: 'kashgar',
    number: 5,
    historicalName: 'Kashgar',
    modernLocation: 'Kashgar, China',
    role: 'Vital oasis junction dividing northern and southern Silk Roads',
    dates: '1273–1274',
    coordinates: [39.45, 75.9833],
    wikipedia: [{ title: 'Kashgar', label: 'Kashgar' }],
    wikidataIds: ['Q170521'],
    aliases: ['Kashi', 'Shule', 'Kashghar'],
    leg: 'outbound',
  },
  {
    id: 'shangdu',
    number: 6,
    historicalName: 'Shangdu (Xanadu)',
    modernLocation: 'Inner Mongolia, China',
    role: 'Summer capital of Kublai Khan',
    dates: '1275',
    coordinates: [42.358, 116.1852],
    wikipedia: [{ title: 'Shangdu', label: 'Shangdu' }],
    wikidataIds: ['Q471765'],
    aliases: ['Xanadu', 'Kaiping', 'Shang-tu'],
    leg: 'outbound',
  },
  {
    id: 'khanbaliq',
    number: 7,
    historicalName: 'Khanbaliq (Cambaluc)',
    modernLocation: 'Beijing, China',
    role: "Winter capital of the Yuan Dynasty; Polo's primary base",
    dates: '1275–1292',
    coordinates: [39.9333, 116.4],
    wikipedia: [{ title: 'Khanbaliq', label: 'Khanbaliq (Dadu)' }],
    wikidataIds: ['Q101186473', 'Q956'],
    aliases: ['Dadu', 'Cambaluc', 'Khanbalik', 'Beijing', 'Peking'],
    leg: 'both',
  },
  {
    id: 'zaytun',
    number: 8,
    historicalName: 'Zaytun',
    modernLocation: 'Quanzhou, China',
    role: 'Major medieval port for the maritime return voyage',
    dates: '1292',
    coordinates: [24.9139, 118.5858],
    wikipedia: [{ title: 'Quanzhou', label: 'Quanzhou' }],
    wikidataIds: ['Q68695'],
    aliases: ['Zaiton', 'Citong', 'Chinchew'],
    leg: 'return',
  },
  {
    id: 'sumatra',
    number: 9,
    historicalName: 'Sumatra',
    modernLocation: 'Sumatra, Indonesia',
    role: 'Five-month monsoon layover during the sea voyage home',
    dates: '1292–1293',
    coordinates: [-0.2989, 101.2708],
    wikipedia: [{ title: 'Sumatra', label: 'Sumatra' }],
    wikidataIds: ['Q3492'],
    aliases: ['Swarna Dwipa', 'Andalas'],
    leg: 'return',
  },
];

/** Unique Wikipedia summary titles, in reading order, for queueing prefetches. */
export const ALL_WIKI_SOURCES: WikiSource[] = Array.from(
  new Map(MARCO_POLO_CITIES.flatMap((city) => city.wikipedia).map((source) => [source.title, source])).values(),
);
