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

export type Source = 'ticketmaster' | 'website' | 'demo';

export interface RaveEvent {
  id: string;
  title: string;
  starts_at: string; // ISO
  ends_at?: string | null;
  doors_at?: string | null;
  venue: string;
  address?: string | null;
  city: string;
  lat?: number | null;
  lng?: number | null;
  genres: Genre[];
  lineup: string[];
  image_url?: string | null; // main flyer
  images?: string[] | null; // extra photos/flyers
  ticket_url?: string | null;
  presale_at?: string | null; // when ticket sales open (if in the future)
  price_from?: number | null;
  min_age?: number | null;
  organizer?: string | null;
  description?: string | null;
  source: Source;
  source_url?: string | null;
}

export type Coords = { lat: number; lng: number };

export interface Filters {
  genres: Genre[];
  /** Max distance in km; null = all of the Netherlands */
  radiusKm: number | null;
  sort: 'distance' | 'date';
  when: 'all' | 'tonight' | 'weekend' | 'month';
}
