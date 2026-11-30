// Fetches dance/electronic events in the Netherlands via the official Ticketmaster Discovery API.
// Free API key: https://developer.ticketmaster.com → set as secret TICKETMASTER_API_KEY.
import { detectGenres, RAVE_HINT, requireServiceRole, upsertEvents } from '../_shared/common.ts';

const MUSIC_SEGMENT = 'KZFzniwnSyZfZ7v7nJ';

type TmImage = { url: string; ratio?: string; width: number };
type TmEvent = {
  id: string; name: string; url: string; info?: string;
  dates: { start: { dateTime?: string; localDate?: string }; end?: { dateTime?: string } };
  images?: TmImage[];
  classifications?: { genre?: { name: string }; subGenre?: { name: string } }[];
  priceRanges?: { min: number }[];
  ageRestrictions?: { legalAgeEnforced?: boolean };
  sales?: { presales?: { startDateTime: string; url?: string }[]; public?: { startDateTime?: string } };
  promoter?: { name: string };
  _embedded?: {
    venues?: { name: string; city?: { name: string }; location?: { latitude: string; longitude: string } }[];
    attractions?: { name: string }[];
  };
};

Deno.serve(async (req) => {
  const denied = requireServiceRole(req);
  if (denied) return denied;

  const key = Deno.env.get('TICKETMASTER_API_KEY');
  if (!key) return new Response('TICKETMASTER_API_KEY is missing', { status: 500 });

  const rows: Record<string, unknown>[] = [];
  const now = new Date().toISOString().slice(0, 19) + 'Z';

  for (let page = 0; page < 5; page++) {
    const url = new URL('https://app.ticketmaster.com/discovery/v2/events.json');
    url.search = new URLSearchParams({
      apikey: key, countryCode: 'NL', segmentId: MUSIC_SEGMENT,
      startDateTime: now, size: '199', page: String(page), sort: 'date,asc', locale: '*',
    }).toString();

    const res = await fetch(url);
    if (!res.ok) return new Response(`Ticketmaster ${res.status}: ${await res.text()}`, { status: 502 });
    const json = await res.json();
    const events: TmEvent[] = json._embedded?.events ?? [];

    for (const e of events) {
      const cls = e.classifications?.[0];
      const genreText = `${cls?.genre?.name ?? ''} ${cls?.subGenre?.name ?? ''}`;
      const isDance = /dance|electronic|techno|house|hard/i.test(genreText) || RAVE_HINT.test(e.name);
      if (!isDance) continue;

      const venue = e._embedded?.venues?.[0];
      const img = (e.images ?? []).filter((i) => i.ratio === '16_9').sort((a, b) => b.width - a.width)[0] ?? e.images?.[0];
      const futurePresale = (e.sales?.presales ?? [])
        .map((p) => p)
        .filter((p) => new Date(p.startDateTime) > new Date())
        .sort((a, b) => a.startDateTime.localeCompare(b.startDateTime))[0];
      const publicSale = e.sales?.public?.startDateTime;
      const presaleAt = futurePresale?.startDateTime ?? (publicSale && new Date(publicSale) > new Date() ? publicSale : null);
      const lineup = (e._embedded?.attractions ?? []).map((a) => a.name);
      // All large images (one per aspect ratio), main flyer not duplicated
      const extra = [...new Map((e.images ?? []).filter((i) => i.width >= 640).sort((x, y) => y.width - x.width).map((i) => [i.ratio, i.url])).values()]
        .filter((url) => url !== img?.url);

      rows.push({
        source: 'ticketmaster',
        external_id: e.id,
        title: e.name,
        starts_at: e.dates.start.dateTime ?? `${e.dates.start.localDate}T22:00:00+01:00`,
        ends_at: e.dates.end?.dateTime ?? null,
        venue: venue?.name ?? 'Unknown',
        city: venue?.city?.name ?? 'Unknown',
        lat: venue?.location ? Number(venue.location.latitude) : null,
        lng: venue?.location ? Number(venue.location.longitude) : null,
        genres: detectGenres(e.name, genreText, lineup.join(' ')),
        lineup,
        image_url: img?.url ?? null,
        images: extra,
        ticket_url: e.url,
        source_url: e.url,
        presale_at: presaleAt,
        presale_url: futurePresale?.url ?? null,
        price_from: e.priceRanges?.[0]?.min ?? null,
        min_age: e.ageRestrictions?.legalAgeEnforced ? 18 : null,
        organizer: e.promoter?.name ?? null,
        description: e.info ?? null,
        updated_at: new Date().toISOString(),
      });
    }
    if (page + 1 >= (json.page?.totalPages ?? 0)) break;
    await new Promise((r) => setTimeout(r, 250)); // stay well within the rate limit
  }

  const n = await upsertEvents(rows);
  return Response.json({ imported: n });
});
