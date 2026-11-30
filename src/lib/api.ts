import { demoEvents } from './demo';
import { supabase } from './supabase';
import type { Filters, RaveEvent } from './types';

const COLUMNS =
  'id,title,starts_at,ends_at,venue,city,lat,lng,genres,lineup,image_url,images,ticket_url,presale_at,presale_url,price_from,min_age,organizer,description,source,source_url';

export async function fetchEvents(): Promise<RaveEvent[]> {
  if (!supabase) return [...demoEvents].sort(byDate);
  const since = new Date(Date.now() - 12 * 3_600_000).toISOString();
  const { data, error } = await supabase
    .from('events')
    .select(COLUMNS)
    .eq('status', 'published')
    .gte('starts_at', since)
    .order('starts_at', { ascending: true })
    .limit(500);
  if (error) throw error;
  return (data ?? []) as RaveEvent[];
}

export async function fetchEvent(id: string): Promise<RaveEvent | null> {
  if (!supabase) return demoEvents.find((e) => e.id === id) ?? null;
  const { data, error } = await supabase.from('events').select(COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data as RaveEvent | null;
}

export type Submission = {
  title: string;
  starts_at: string;
  venue: string;
  city: string;
  genres: string[];
  lineup: string[];
  ticket_url?: string;
  presale_at?: string;
  image_url?: string;
  images?: string[];
  organizer?: string;
  contact_email: string;
  description?: string;
};

/** Organisers submit a rave; it only goes live after approval. */
export async function submitEvent(s: Submission): Promise<void> {
  if (!supabase) {
    await new Promise((r) => setTimeout(r, 600));
    return;
  }
  const { error } = await supabase.from('event_submissions').insert(s);
  if (error) throw error;
}

/** All images of a rave, main flyer first, without duplicates. */
export const galleryOf = (e: RaveEvent): string[] =>
  [...new Set([e.image_url, ...(e.images ?? [])].filter((u): u is string => !!u))];

const byDate = (a: RaveEvent, b: RaveEvent) => a.starts_at.localeCompare(b.starts_at);

export function applyFilters(events: RaveEvent[], f: Filters): RaveEvent[] {
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const endOf = (days: number) => new Date(startOfToday.getTime() + days * 86_400_000);

  // Weekend = coming Friday 12:00 until Monday 08:00
  const dow = now.getDay(); // 0 = Sunday
  const toFri = dow === 0 ? -2 : dow === 6 ? -1 : 5 - dow;
  const fri = new Date(startOfToday.getTime() + toFri * 86_400_000 + 12 * 3_600_000);
  const mon = new Date(fri.getTime() + 3 * 86_400_000 - 4 * 3_600_000);

  const q = f.query.trim().toLowerCase();

  return events.filter((e) => {
    const t = new Date(e.starts_at);
    if (f.when === 'tonight' && !(t < endOf(1) && t >= new Date(now.getTime() - 12 * 3_600_000))) return false;
    if (f.when === 'weekend' && !(t >= fri && t < mon)) return false;
    if (f.when === 'month' && t >= endOf(31)) return false;
    if (f.city && e.city !== f.city) return false;
    if (f.genres.length && !e.genres.some((g) => f.genres.includes(g))) return false;
    if (q) {
      const hay = [e.title, e.venue, e.city, e.organizer ?? '', ...e.lineup].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

const dateFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
const longFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

export const fmtDate = (iso: string) => dateFmt.format(new Date(iso));
export const fmtTime = (iso: string) => timeFmt.format(new Date(iso));
export const fmtLong = (iso: string) => longFmt.format(new Date(iso));
export const fmtPrice = (n?: number | null) =>
  n == null ? null : `from €${n % 1 === 0 ? n.toFixed(0) : n.toFixed(2)}`;

export function presaleState(e: RaveEvent): 'none' | 'soon' | 'open' {
  if (!e.presale_at) return 'none';
  return new Date(e.presale_at).getTime() > Date.now() ? 'soon' : 'open';
}

export function countdown(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return 'now';
  const h = Math.floor(ms / 3_600_000);
  if (h < 1) return `${Math.max(1, Math.floor(ms / 60_000))} min`;
  if (h < 48) return `${h} ${h === 1 ? 'hour' : 'hours'}`;
  return `${Math.floor(h / 24)} days`;
}
