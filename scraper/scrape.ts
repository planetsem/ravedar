/**
 * RAVEDAR scraper. Runs on GitHub Actions (see .github/workflows/scrape-raves.yml).
 *
 * Reads the agenda pages in scraper/sources.json, takes the schema.org Event data
 * (JSON-LD) they publish, adds coordinates where missing (OpenStreetMap Nominatim),
 * and writes out/raves.json. The workflow publishes that file on the `data` branch,
 * where the app downloads it.
 *
 * Run locally: npx tsx scraper/scrape.ts
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';

import { extractJsonLdEvents, mapJsonLdEvent } from '../src/lib/sources/websites';
import type { RaveEvent } from '../src/lib/types';

type Source = {
  name: string;
  url: string;
  /** strict = venue that also hosts concerts: keep only clear raves/club nights.
   *  light = dance agenda: only drop obvious concerts/shows. */
  filter?: 'strict' | 'light';
  /** Genre to use when none can be detected (e.g. a techno-only site) */
  defaultGenre?: string;
  /** The site writes Dutch local time but labels it UTC ("+00:00"); treat it as local time */
  localTime?: boolean;
  follow?: boolean;
  /** Also open every same-site link whose path matches this regex (e.g. club pages with their own agenda) */
  followPattern?: string;
  maxPages?: number;
  /** Used when the site's event data has no (full) address */
  venue?: string;
  address?: string;
  city?: string;
};
type SourceReport = { name: string; url: string; events: number; pages: number; error?: string };

const OUT_DIR = 'out';
const GEOCACHE = `${OUT_DIR}/geocache.json`;
const UA = 'RAVEDAR-scraper/1.0 (+https://github.com/planetsem/ravedar)';
/** Clear rave / club-night words in a title. */
const DANCE_TITLE =
  /rave|techno|hardstyle|hardcore(?!\s*punk)|hard\s?bounce|house|trance|dnb|drum\s?(&|and|n)\s?bass|uptempo|gabber|club\s?night|clubnacht|dj[\s-]?set|b2b|all\s?night(er)?|warehouse|afterparty|dubstep/i;
/** Signs of a concert, comedy or theatre show rather than a rave. */
const NOT_RAVE =
  /\b(band|album|tour|singer|songwriter|concert|in concert|rock|punk|metal|indie|jazz|folk|acoustic|akoestisch|orkest|orchestra|cabaret|comedy|theater|theatre|hip[\s-]?hop|rap|pop|musical|tribute|koor|choir|blues|soul|reggae|country)\b/i;

/** "Muziekcaf&#xE9;" → "Muziekcafé" */
const decode = (t: string) =>
  t
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');

function clean(e: RaveEvent) {
  e.title = decode(e.title);
  e.venue = decode(e.venue);
  e.city = decode(e.city);
  if (e.address) e.address = decode(e.address);
  if (e.description)
    e.description = decode(decode(e.description).replace(/<a [^>]*class="read-more"[\s\S]*?<\/a>/g, '').replace(/<[^>]+>/g, ' '))
      .replace(/\\n/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/\s*\n\s*/g, '\n')
      .trim();
  if (e.organizer) e.organizer = decode(e.organizer);
  e.lineup = e.lineup.map(decode);
}

/** For venues that also host concerts: is this a rave / club night? */
function isRave(e: RaveEvent): boolean {
  if (DANCE_TITLE.test(e.title)) return true;
  return !e.genres.includes('Other') && !NOT_RAVE.test(`${e.title} ${e.description ?? ''}`);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get(url: string): Promise<{ html: string; url: string }> {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'nl,en;q=0.8' },
    signal: AbortSignal.timeout(20_000),
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return { html: await res.text(), url: res.url || url };
}

/** "2026-12-02T20:30:00" without a time zone means Dutch local time. */
function withNlZone(d: unknown, forceLocal = false): unknown {
  if (forceLocal && typeof d === 'string') d = d.replace(/(Z|[+-]\d{2}:?\d{2})$/, '');
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(d) || /(Z|[+-]\d{2}:?\d{2})$/.test(d)) return d;
  const base = d.slice(0, 19);
  const asUtc = new Date(`${base}Z`);
  const nlHour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', hour: '2-digit', hourCycle: 'h23' }).format(asUtc));
  const offset = (nlHour - asUtc.getUTCHours() + 24) % 24; // 1 in winter, 2 in summer
  return `${base}+0${offset}:00`;
}

/** Links on an agenda page that look like event pages on the same site. */
function eventLinks(html: string, base: string, max: number): string[] {
  const bare = (h: string) => h.replace(/^www\./, '');
  const host = bare(new URL(base).host);
  const out = new Set<string>();
  for (const m of html.matchAll(/href=["']([^"'#]+)["']/gi)) {
    let u: URL;
    try {
      u = new URL(m[1], base);
    } catch {
      continue;
    }
    if (bare(u.host) !== host || u.href === base) continue;
    const path = u.pathname.toLowerCase();
    if (!/\/(agenda|event|events|evenement|evenementen|clubnacht|programma|program|programme|party|parties|tickets?)\/[^/]+/.test(path)) continue;
    if (/\.(jpe?g|png|gif|webp|svg|pdf|css|js)$/.test(path)) continue;
    out.add(u.origin + u.pathname);
    if (out.size >= max) break;
  }
  return [...out];
}

/** Pages already read in this run (club pages show up under several cities) */
const visited = new Set<string>();

async function scrapeSource(src: Source): Promise<{ events: RaveEvent[]; report: SourceReport }> {
  const report: SourceReport = { name: src.name, url: src.url, events: 0, pages: 1 };
  const site = { name: src.name, url: src.url };
  const events: RaveEvent[] = [];
  const take = (html: string, pageUrl: string) => {
    for (const raw of extractJsonLdEvents(html)) {
      const lt = !!src.localTime;
      const fixed = { url: pageUrl, ...raw, startDate: withNlZone(raw.startDate, lt), endDate: withNlZone(raw.endDate, lt), doorTime: withNlZone(raw.doorTime, lt) };
      const e = mapJsonLdEvent(fixed, site);
      if (!e) continue;
      clean(e);
      if (src.venue && (!e.address || e.city === 'Unknown')) {
        const room = (e.venue ?? '').replace(new RegExp(`^${src.venue}\\s*[-–]?\\s*`, 'i'), '').trim();
        e.venue = room && room !== src.name && room.toLowerCase() !== src.venue.toLowerCase() ? `${src.venue} – ${room}` : src.venue;
        e.address = src.address ?? e.address;
        e.city = src.city ?? e.city;
        e.lat = e.lng = null;
      }
      e.organizer = e.organizer === src.name ? src.venue ?? src.name : e.organizer;
      if (e.genres.includes('Other') && src.defaultGenre) e.genres = [src.defaultGenre as RaveEvent['genres'][number]];
      if (src.filter === 'strict' && !isRave(e)) continue;
      if (src.filter === 'light' && NOT_RAVE.test(e.title)) continue;
      events.push(e);
    }
  };

  try {
    const page = await get(src.url);
    take(page.html, page.url);
    if (src.followPattern) {
      const re = new RegExp(src.followPattern);
      const host = new URL(page.url).host;
      const links = [...new Set([...page.html.matchAll(/href=["']([^"'#?]+)["']/gi)]
        .map((m) => { try { return new URL(m[1], page.url); } catch { return null; } })
        .filter((u): u is URL => !!u && u.host === host && re.test(u.pathname))
        .map((u) => u.origin + u.pathname))].slice(0, src.maxPages ?? 40);
      for (const link of links) {
        if (visited.has(link)) continue;
        visited.add(link);
        await sleep(400);
        try {
          take((await get(link)).html, link);
          report.pages++;
        } catch {
          /* skip */
        }
      }
    }
    if (src.follow && events.length === 0) {
      for (const link of eventLinks(page.html, page.url, src.maxPages ?? 80)) {
        await sleep(400); // be gentle with the site
        try {
          take((await get(link)).html, link);
          report.pages++;
        } catch {
          /* skip a broken event page */
        }
      }
    }
  } catch (err) {
    report.error = err instanceof Error ? err.message : String(err);
  }
  report.events = events.length;
  return { events, report };
}

// ---------- coordinates (OpenStreetMap Nominatim, max 1 request/second, cached) ----------
const geocache: Record<string, [number, number] | null> = existsSync(GEOCACHE)
  ? JSON.parse(readFileSync(GEOCACHE, 'utf8'))
  : {};
let geoCalls = 0;

async function geocode(q: string): Promise<[number, number] | null> {
  const key = q.toLowerCase().trim();
  if (key in geocache) return geocache[key];
  if (geoCalls >= 300) return null; // keep each run short; the rest gets done next run
  geoCalls++;
  await sleep(1100);
  try {
    const params = new URLSearchParams({ q, format: 'json', limit: '1', countrycodes: 'nl' });
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, { headers: { 'User-Agent': UA } });
    const hit = res.ok ? ((await res.json()) as { lat: string; lon: string }[])[0] : undefined;
    geocache[key] = hit ? [Number(hit.lat), Number(hit.lon)] : null;
  } catch {
    return null; // network hiccup: don't cache, try again next run
  }
  return geocache[key];
}

/** Roughly the Netherlands; coordinates outside it are a bad lookup on the source site. */
const inNl = (lat?: number | null, lng?: number | null) =>
  lat != null && lng != null && lat > 50.7 && lat < 53.7 && lng > 3.2 && lng < 7.3;

async function addCoordinates(events: RaveEvent[]) {
  for (const e of events) {
    if (inNl(e.lat, e.lng)) continue;
    e.lat = e.lng = null;
    const city = e.city && e.city !== 'Unknown' ? e.city : '';
    const tries = [
      [e.venue, e.address, city].filter(Boolean).join(', '),
      e.address && city ? `${e.address}, ${city}` : '',
      city,
    ].filter(Boolean);
    for (const q of tries) {
      const hit = await geocode(q);
      if (hit) {
        [e.lat, e.lng] = hit;
        break;
      }
    }
  }
}

// ---------- main ----------
async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const { sources } = JSON.parse(readFileSync('scraper/sources.json', 'utf8')) as { sources: Source[] };

  const all: RaveEvent[] = [];
  const reports: SourceReport[] = [];
  for (const src of sources) {
    const { events, report } = await scrapeSource(src);
    console.log(`${report.error ? '✗' : '✓'} ${src.name}: ${report.events} events (${report.pages} pages)${report.error ? ` – ${report.error}` : ''}`);
    all.push(...events);
    reports.push(report);
  }

  // Same party from two sources → keep the one with the most info
  const score = (e: RaveEvent) => [e.image_url, e.lat, e.address, e.price_from, e.lineup.length].filter(Boolean).length;
  const byKey = new Map<string, RaveEvent>();
  for (const e of all) {
    const key = `${e.title.toLowerCase().replace(/[^a-z0-9]/g, '')}|${e.starts_at.slice(0, 10)}`;
    const prev = byKey.get(key);
    if (!prev || score(e) > score(prev)) byKey.set(key, e);
  }
  // Some agendas also list parties just across the border
  const ABROAD = /^(antwerpen|antwerp|gent|ghent|brussel|brussels|bruxelles|hasselt|genk|leuven|brugge|kortrijk|mechelen|lommel|d(ü|ue)sseldorf|k(ö|oe)ln|cologne|aachen|essen|dortmund|kleve|emmerich|gronau|m(ü|ue)nster)$/i;
  const events = [...byKey.values()].filter((e) => !ABROAD.test(e.city.trim())).sort((a, b) => a.starts_at.localeCompare(b.starts_at));

  await addCoordinates(events);

  writeFileSync(GEOCACHE, JSON.stringify(geocache));
  writeFileSync(
    `${OUT_DIR}/raves.json`,
    JSON.stringify({ updated_at: new Date().toISOString(), count: events.length, sources: reports, events }),
  );
  const located = events.filter((e) => e.lat != null).length;
  console.log(`\n${events.length} raves (${located} with location) from ${reports.filter((r) => r.events).length} sources`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
