import { FEED_URL, TICKETMASTER_KEY, WEBSITES } from '../config/sources';
import { demoEvents } from './demo';
import { distanceKm, type UserLocation } from './location';
import { fetchTicketmaster } from './sources/ticketmaster';
import { fetchWebsites } from './sources/websites';
import type { Filters, RaveEvent } from './types';

/** True when the list only holds made-up sample raves. */
export const isDemoList = (events: RaveEvent[]) => events.length > 0 && events.every((e) => e.source === 'demo');

/** The scraped feed published by the GitHub Action (see scraper/). */
async function fetchFeed(): Promise<RaveEvent[]> {
  const res = await fetch(`${FEED_URL}?t=${Math.floor(Date.now() / 300_000)}`);
  if (!res.ok) throw new Error(`Feed error ${res.status}`);
  const json = (await res.json()) as { events?: RaveEvent[] };
  return json.events ?? [];
}

/** Fetches raves from all sources straight from the internet. */
export async function fetchEvents(): Promise<RaveEvent[]> {
  const results = await Promise.allSettled([
    fetchFeed(),
    TICKETMASTER_KEY ? fetchTicketmaster(TICKETMASTER_KEY) : Promise.resolve([]),
    WEBSITES.length ? fetchWebsites(WEBSITES) : Promise.resolve([]),
  ]);
  const all = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  if (all.length === 0) {
    // Feed unreachable (offline) → show the error; feed empty (not run yet) → sample raves
    if (results[0].status === 'rejected') throw results[0].reason;
    return [...demoEvents];
  }

  // Same party from two sources → keep one (same title, same day)
  const seen = new Set<string>();
  return all.filter((e) => {
    const key = `${e.title.toLowerCase().replace(/[^a-z0-9]/g, '')}|${e.starts_at.slice(0, 10)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** All images of a rave, main flyer first, without duplicates. */
export const galleryOf = (e: RaveEvent): string[] =>
  [...new Set([e.image_url, ...(e.images ?? [])].filter((u): u is string => !!u))];

export type Listed = RaveEvent & { distance: number | null };

export function applyFilters(events: RaveEvent[], f: Filters, loc: UserLocation | null): Listed[] {
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const endOf = (days: number) => new Date(startOfToday.getTime() + days * 86_400_000);

  // Weekend = coming Friday 12:00 until Monday 08:00
  const dow = now.getDay(); // 0 = Sunday
  const toFri = dow === 0 ? -2 : dow === 6 ? -1 : 5 - dow;
  const fri = new Date(startOfToday.getTime() + toFri * 86_400_000 + 12 * 3_600_000);
  const mon = new Date(fri.getTime() + 3 * 86_400_000 - 4 * 3_600_000);

  const list = events
    .map((e) => ({
      ...e,
      distance: loc && e.lat != null && e.lng != null ? distanceKm(loc, { lat: e.lat, lng: e.lng }) : null,
    }))
    .filter((e) => {
      const t = new Date(e.starts_at);
      if (t.getTime() < now.getTime() - 12 * 3_600_000) return false; // already over
      if (f.when === 'tonight' && t >= endOf(1)) return false;
      if (f.when === 'weekend' && !(t >= fri && t < mon)) return false;
      if (f.when === 'month' && t >= endOf(31)) return false;
      if (f.genres.length && !e.genres.some((g) => f.genres.includes(g))) return false;
      if (loc && f.radiusKm != null && (e.distance == null || e.distance > f.radiusKm)) return false;
      return true;
    });

  return list.sort((a, b) =>
    f.sort === 'distance' && loc
      ? (a.distance ?? 9999) - (b.distance ?? 9999) || a.starts_at.localeCompare(b.starts_at)
      : a.starts_at.localeCompare(b.starts_at),
  );
}

const dateFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
const longFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

export const fmtDate = (iso: string) => dateFmt.format(new Date(iso));
export const fmtTime = (iso: string) => timeFmt.format(new Date(iso));
export const fmtLong = (iso: string) => longFmt.format(new Date(iso));
export const fmtPrice = (n?: number | null) => (n == null ? null : `from €${n % 1 === 0 ? n.toFixed(0) : n.toFixed(2)}`);

/** "Tonight", "Tomorrow", or the date. */
export function relativeDay(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.floor((new Date(d).setHours(0, 0, 0, 0) - today.getTime()) / 86_400_000);
  if (diff <= 0) return 'Tonight';
  if (diff === 1) return 'Tomorrow';
  return fmtDate(iso);
}
