// Reads schema.org Event data (JSON-LD) from club and organiser sites in the `sources` table.
// This is the structured data sites publish themselves so Google shows their events.
// Only sites with permission = true are visited, and robots.txt is respected.
import { admin, detectGenres, nlDate, requireServiceRole, upsertEvents, USER_AGENT } from '../_shared/common.ts';

type Source = { id: string; name: string; url: string };
type Json = Record<string, any>;

async function allowedByRobots(pageUrl: string): Promise<boolean> {
  try {
    const u = new URL(pageUrl);
    const res = await fetch(`${u.origin}/robots.txt`, { headers: { 'User-Agent': USER_AGENT } });
    if (!res.ok) return true;
    const lines = (await res.text()).split('\n').map((l) => l.trim());
    let applies = false;
    const disallow: string[] = [];
    for (const l of lines) {
      const [k, ...v] = l.split(':');
      const val = v.join(':').trim();
      if (/^user-agent$/i.test(k)) applies = val === '*' || /ravedar/i.test(val);
      else if (applies && /^disallow$/i.test(k) && val) disallow.push(val);
    }
    return !disallow.some((p) => u.pathname.startsWith(p));
  } catch {
    return true;
  }
}

function extractEvents(html: string): Json[] {
  const out: Json[] = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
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
  while ((m = re.exec(html))) {
    try { walk(JSON.parse(m[1].trim())); } catch { /* skip broken JSON-LD */ }
  }
  return out;
}

const first = <T,>(v: T | T[] | undefined): T | undefined => (Array.isArray(v) ? v[0] : v);
const names = (v: unknown): string[] =>
  ([] as unknown[]).concat(v ?? []).map((x) => (typeof x === 'string' ? x : (x as Json)?.name)).filter(Boolean) as string[];

function toRow(e: Json, src: Source) {
  const loc = first(e.location) as Json | undefined;
  const addr = (loc?.address ?? {}) as Json;
  const country = String(addr.addressCountry?.name ?? addr.addressCountry ?? '').toUpperCase();
  if (country && !/^(NL|NLD|NETHERLANDS|NEDERLAND|THE NETHERLANDS)$/.test(country)) return null;
  if (!e.startDate || new Date(e.startDate) < new Date(Date.now() - 86_400_000)) return null;

  const offer = first(e.offers) as Json | undefined;
  const lineup = names(e.performer);
  const allImgs = ([] as unknown[]).concat(e.image ?? []).map((i) => (typeof i === 'string' ? i : (i as Json)?.url)).filter((x): x is string => typeof x === 'string');
  const img = allImgs[0];
  const url = e.url ?? src.url;

  return {
    source: 'website',
    external_id: `${src.id}:${e['@id'] ?? url}:${e.startDate}`,
    title: String(e.name ?? 'Rave').slice(0, 120),
    starts_at: nlDate(e.startDate),
    ends_at: nlDate(e.endDate),
    venue: loc?.name ?? src.name,
    city: addr.addressLocality ?? 'Unknown',
    lat: loc?.geo?.latitude ? Number(loc.geo.latitude) : null,
    lng: loc?.geo?.longitude ? Number(loc.geo.longitude) : null,
    genres: detectGenres(e.name, e.description, lineup.join(' '), src.name),
    lineup,
    image_url: img ?? null,
    images: allImgs.slice(1, 8),
    ticket_url: offer?.url ?? url,
    presale_at: offer?.validFrom && new Date(offer.validFrom) > new Date() ? nlDate(offer.validFrom) : null,
    price_from: offer?.price != null ? Number(offer.lowPrice ?? offer.price) || null : null,
    organizer: names(e.organizer)[0] ?? src.name,
    description: typeof e.description === 'string' ? e.description.slice(0, 2000) : null,
    source_url: url,
    updated_at: new Date().toISOString(),
  };
}

Deno.serve(async (req) => {
  const denied = requireServiceRole(req);
  if (denied) return denied;

  const db = admin();
  const { data: sources, error } = await db.from('sources').select('id,name,url').eq('enabled', true).eq('permission', true);
  if (error) return new Response(error.message, { status: 500 });

  const report: Record<string, number | string> = {};
  for (const src of (sources ?? []) as Source[]) {
    try {
      if (!(await allowedByRobots(src.url))) throw new Error('blocked by robots.txt');
      const res = await fetch(src.url, { headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rows = extractEvents(await res.text()).map((e) => toRow(e, src)).filter(Boolean) as Record<string, unknown>[];
      const n = await upsertEvents(rows);
      report[src.name] = n;
      await db.from('sources').update({ last_run: new Date().toISOString(), last_count: n, last_error: null }).eq('id', src.id);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      report[src.name] = `error: ${msg}`;
      await db.from('sources').update({ last_run: new Date().toISOString(), last_error: msg }).eq('id', src.id);
    }
    await new Promise((r) => setTimeout(r, 1000)); // 1 request per second per site
  }
  return Response.json(report);
});
