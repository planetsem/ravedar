import { detectGenres } from '../genres';
import type { RaveEvent } from '../types';

type Json = Record<string, any>;

/** Finds every schema.org Event in the page's JSON-LD blocks. */
export function extractJsonLdEvents(html: string): Json[] {
  const out: Json[] = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  const walk = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== 'object') return;
    const n = node as Json;
    const types = ([] as string[]).concat(n['@type'] ?? []);
    if (types.some((t) => /Event$/.test(t))) out.push(n);
    if (n['@graph']) walk(n['@graph']);
    if (n.itemListElement) walk(n.itemListElement);
    if (n.item) walk(n.item);
  };
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    try {
      walk(JSON.parse(m[1].trim()));
    } catch {
      /* skip broken JSON-LD */
    }
  }
  return out;
}

const first = <T,>(v: T | T[] | undefined): T | undefined => (Array.isArray(v) ? v[0] : v);
const names = (v: unknown): string[] =>
  ([] as unknown[]).concat(v ?? []).map((x) => (typeof x === 'string' ? x : (x as Json)?.name)).filter(Boolean) as string[];

export function mapJsonLdEvent(e: Json, site: { name: string; url: string }): RaveEvent | null {
  const loc = first(e.location) as Json | undefined;
  const addr = (loc?.address ?? {}) as Json;
  const country = String(addr.addressCountry?.name ?? addr.addressCountry ?? '').toUpperCase();
  if (country && !/^(NL|NLD|NETHERLANDS|NEDERLAND|THE NETHERLANDS)$/.test(country)) return null;
  if (!e.startDate || new Date(e.startDate).getTime() < Date.now() - 12 * 3_600_000) return null;

  const offer = first(e.offers) as Json | undefined;
  const lineup = names(e.performer);
  const imgs = ([] as unknown[])
    .concat(e.image ?? [])
    .map((i) => (typeof i === 'string' ? i : (i as Json)?.url))
    .filter((x): x is string => typeof x === 'string');
  const url = e.url ?? site.url;

  return {
    id: `web-${site.name}-${e['@id'] ?? url}-${e.startDate}`,
    title: String(e.name ?? 'Rave').slice(0, 120),
    starts_at: new Date(e.startDate).toISOString(),
    ends_at: e.endDate ? new Date(e.endDate).toISOString() : null,
    doors_at: e.doorTime ? new Date(e.doorTime).toISOString() : null,
    venue: loc?.name ?? site.name,
    address: [addr.streetAddress, addr.postalCode].filter(Boolean).join(', ') || null,
    city: addr.addressLocality ?? 'Unknown',
    lat: loc?.geo?.latitude ? Number(loc.geo.latitude) : null,
    lng: loc?.geo?.longitude ? Number(loc.geo.longitude) : null,
    genres: detectGenres(e.name, e.description, lineup.join(' '), site.name),
    lineup,
    image_url: imgs[0] ?? null,
    images: imgs.slice(1, 8),
    ticket_url: offer?.url ?? url,
    presale_at: offer?.validFrom && new Date(offer.validFrom).getTime() > Date.now() ? new Date(offer.validFrom).toISOString() : null,
    price_from: offer ? Number(offer.lowPrice ?? offer.price) || null : null,
    organizer: names(e.organizer)[0] ?? site.name,
    description: typeof e.description === 'string' ? e.description.slice(0, 2000) : null,
    source: 'website',
    source_url: url,
  };
}

export async function fetchWebsites(sites: { name: string; url: string }[]): Promise<RaveEvent[]> {
  const results = await Promise.allSettled(
    sites.map(async (site) => {
      const res = await fetch(site.url, { headers: { Accept: 'text/html' } });
      if (!res.ok) throw new Error(`${site.name}: HTTP ${res.status}`);
      return extractJsonLdEvents(await res.text())
        .map((e) => mapJsonLdEvent(e, site))
        .filter((e): e is RaveEvent => e !== null);
    }),
  );
  return results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
}
