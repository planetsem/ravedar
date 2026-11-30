export const GENRES = [
  'Techno',
  'Hardtechno',
  'Hardstyle',
  'Hardcore',
  'Uptempo',
  'Hardbounce',
  'House',
  'Tech House',
  'Drum & Bass',
  'Trance',
  'Psytrance',
  'Bass / Dubstep',
] as const;

export type Genre = (typeof GENRES)[number] | 'Other';

export const CITIES = [
  'Amsterdam',
  'Rotterdam',
  'Utrecht',
  'The Hague',
  'Eindhoven',
  'Nijmegen',
  'Groningen',
  'Tilburg',
  'Arnhem',
  'Hilversum',
] as const;

export type Source = 'ticketmaster' | 'website' | 'organizer' | 'admin' | 'demo';

export interface RaveEvent {
  id: string;
  title: string;
  starts_at: string; // ISO
  ends_at?: string | null;
  venue: string;
  city: string;
  lat?: number | null;
  lng?: number | null;
  genres: Genre[];
  lineup: string[];
  image_url?: string | null; // main flyer
  images?: string[] | null; // extra photos/flyers
  ticket_url?: string | null;
  presale_at?: string | null; // ISO: when the presale opens
  presale_url?: string | null;
  price_from?: number | null;
  min_age?: number | null;
  organizer?: string | null;
  description?: string | null;
  source: Source;
  source_url?: string | null;
}

export interface Filters {
  genres: Genre[];
  city: string | null;
  when: 'all' | 'tonight' | 'weekend' | 'month';
  query: string;
}
