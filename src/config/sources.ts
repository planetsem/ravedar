/**
 * Where RAVEDAR gets its raves from. The app downloads them itself, no server needed.
 *
 * 1. The RAVEDAR feed (main source)
 *    A GitHub Action (.github/workflows/scrape-raves.yml) reads the agenda pages in
 *    scraper/sources.json every 4 hours and publishes raves.json on the `data` branch.
 *    Add or remove sites in scraper/sources.json.
 *
 * 2. Ticketmaster (optional, official API, free key)
 *    Get a key at https://developer.ticketmaster.com and put it in:
 *    - locally: `.env` → EXPO_PUBLIC_TICKETMASTER_KEY=...
 *    - GitHub build: Settings → Secrets and variables → Actions → EXPO_PUBLIC_TICKETMASTER_KEY
 *
 * 3. Extra websites the app reads itself (optional), same JSON-LD reading as the feed.
 *
 * If nothing returns raves, the app shows made-up sample raves.
 */
export const FEED_URL = 'https://raw.githubusercontent.com/planetsem/ravedar/data/raves.json';

export const TICKETMASTER_KEY = process.env.EXPO_PUBLIC_TICKETMASTER_KEY ?? '';

export const WEBSITES: { name: string; url: string }[] = [
  // { name: 'Club X', url: 'https://clubx.nl/agenda' },
];
