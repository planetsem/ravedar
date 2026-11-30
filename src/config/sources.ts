/**
 * Where RAVEDAR gets its raves from. The app fetches these itself, there is no server.
 *
 * 1. Ticketmaster (official API, free key)
 *    Get a key at https://developer.ticketmaster.com and put it in:
 *    - locally: `.env` → EXPO_PUBLIC_TICKETMASTER_KEY=...
 *    - GitHub build: Settings → Secrets and variables → Actions → EXPO_PUBLIC_TICKETMASTER_KEY
 *
 * 2. Club / organiser websites
 *    Add agenda pages below. The app reads the schema.org "Event" data (JSON-LD)
 *    that these sites publish for Google. Only add sites you have permission for,
 *    because their flyers are shown in the app.
 *
 * With neither configured, the app shows made-up sample raves.
 */
export const TICKETMASTER_KEY = process.env.EXPO_PUBLIC_TICKETMASTER_KEY ?? '';

export const WEBSITES: { name: string; url: string }[] = [
  // { name: 'Club X', url: 'https://clubx.nl/agenda' },
];
