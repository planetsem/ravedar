import { detectGenres, RAVE_HINT } from '../genres';
import type { RaveEvent } from '../types';

// Official Ticketmaster Discovery API: https://developer.ticketmaster.com
const MUSIC_SEGMENT = 'KZFzniwnSyZfZ7v7nJ';

type TmImage = { url: string; ratio?: string; width: number };
export type TmEvent = {
  id: string;
  name: string;
  url: string;
  info?: string;
  pleaseNote?: string;
  dates: { start: { dateTime?: string; localDate?: string }; end?: { dateTime?: string } };
  doorsTimes?: { dateTime?: string };
  images?: TmImage[];
  classifications?: { genre?: { name: string }; subGenre?: { name: string } }[];
  priceRanges?: { min: number }[];
  ageRestrictions?: { legalAgeEnforced?: boolean };
  sales?: { presales?: { startDateTime: string }[]; public?: { startDateTime?: string } };
  promoter?: { name: string };
  _embedded?: {
    venues?: {
      name: string;
      city?: { name: string };
      address?: { line1?: string };
      postalCode?: string;
      location?: { latitude: string; longitude: string };
    }[];
    attractions?: { name: string }[];
  };
};

/** Turns one Ticketmaster event into a RAVEDAR event, or null if it isn't a rave/club night. */
export function mapTicketmaster(e: TmEvent): RaveEvent | null {
  const cls = e.classifications?.[0];
  const genreText = `${cls?.genre?.name ?? ''} ${cls?.subGenre?.name ?? ''}`;
  const lineup = (e._embedded?.attractions ?? []).map((a) => a.name);
  const isDance = /dance|electronic|techno|house|hard/i.test(genreText) || RAVE_HINT.test(e.name);
  if (!isDance) return null;

  const venue = e._embedded?.venues?.[0];
  const imgs = [...(e.images ?? [])].sort((a, b) => b.width - a.width);
  const main = imgs.find((i) => i.ratio === '16_9') ?? imgs[0];
  const extra = [...new Map(imgs.filter((i) => i.width >= 640).map((i) => [i.ratio, i.url])).values()].filter((u) => u !== main?.url);

  const now = Date.now();
  const upcomingSale = [
    ...(e.sales?.presales ?? []).map((p) => p.startDateTime),
    e.sales?.public?.startDateTime,
  ]
    .filter((d): d is string => !!d && new Date(d).getTime() > now)
    .sort()[0];

  const lat = venue?.location ? Number(venue.location.latitude) : null;
  const lng = venue?.location ? Number(venue.location.longitude) : null;

  return {
    id: `tm-${e.id}`,
    title: e.name,
    starts_at: e.dates.start.dateTime ?? `${e.dates.start.localDate}T22:00:00+01:00`,
    ends_at: e.dates.end?.dateTime ?? null,
    doors_at: e.doorsTimes?.dateTime ?? null,
    venue: venue?.name ?? 'Unknown venue',
    address: [venue?.address?.line1, venue?.postalCode].filter(Boolean).join(', ') || null,
    city: venue?.city?.name ?? 'Unknown',
    lat: Number.isFinite(lat) ? lat : null,
    lng: Number.isFinite(lng) ? lng : null,
    genres: detectGenres(e.name, genreText, lineup.join(' ')),
    lineup,
    image_url: main?.url ?? null,
    images: extra,
    ticket_url: e.url,
    presale_at: upcomingSale ?? null,
    price_from: e.priceRanges?.[0]?.min ?? null,
    min_age: e.ageRestrictions?.legalAgeEnforced ? 18 : null,
    organizer: e.promoter?.name ?? null,
    description: [e.info, e.pleaseNote].filter(Boolean).join('\n\n') || null,
    source: 'ticketmaster',
    source_url: e.url,
  };
}

export async function fetchTicketmaster(apiKey: string, pages = 3): Promise<RaveEvent[]> {
  const out: RaveEvent[] = [];
  const start = new Date().toISOString().slice(0, 19) + 'Z';
  for (let page = 0; page < pages; page++) {
    const params = new URLSearchParams({
      apikey: apiKey,
      countryCode: 'NL',
      segmentId: MUSIC_SEGMENT,
      startDateTime: start,
      size: '199',
      page: String(page),
      sort: 'date,asc',
      locale: '*',
    });
    const res = await fetch(`https://app.ticketmaster.com/discovery/v2/events.json?${params}`);
    if (res.status === 401) throw new Error('Ticketmaster key is invalid');
    if (!res.ok) throw new Error(`Ticketmaster error ${res.status}`);
    const json = await res.json();
    for (const e of (json._embedded?.events ?? []) as TmEvent[]) {
      const r = mapTicketmaster(e);
      if (r) out.push(r);
    }
    if (page + 1 >= (json.page?.totalPages ?? 0)) break;
    await new Promise((r) => setTimeout(r, 250)); // stay within the rate limit
  }
  return out;
}
