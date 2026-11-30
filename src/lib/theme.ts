export const colors = {
  bg: '#07060B',
  surface: '#110F18',
  surface2: '#1A1724',
  border: '#2A2538',
  text: '#F4F1FF',
  muted: '#9A93B3',
  dim: '#5E5875',
  pink: '#FF2BD6',
  cyan: '#22F0FF',
  lime: '#B6FF3B',
  violet: '#8B5CFF',
  danger: '#FF4D6D',
};

export const fonts = {
  regular: 'SpaceGrotesk_400Regular',
  medium: 'SpaceGrotesk_500Medium',
  bold: 'SpaceGrotesk_700Bold',
};

export const radius = { sm: 10, md: 16, lg: 24, pill: 999 };

/** One neon colour pair per genre, used for chips and generated flyers. */
export const genreColors: Record<string, [string, string]> = {
  Techno: ['#22F0FF', '#8B5CFF'],
  Hardtechno: ['#FF2BD6', '#22F0FF'],
  Hardstyle: ['#FF4D6D', '#FFB13B'],
  Hardcore: ['#FF3B3B', '#8B0000'],
  Uptempo: ['#FF2BD6', '#FF4D6D'],
  Hardbounce: ['#B6FF3B', '#FF2BD6'],
  House: ['#FFB13B', '#FF2BD6'],
  'Tech House': ['#22F0FF', '#B6FF3B'],
  'Drum & Bass': ['#B6FF3B', '#22F0FF'],
  Trance: ['#8B5CFF', '#22F0FF'],
  Psytrance: ['#B6FF3B', '#8B5CFF'],
  'Bass / Dubstep': ['#8B5CFF', '#FF2BD6'],
  Other: ['#9A93B3', '#5E5875'],
};

export const pairFor = (genre?: string): [string, string] =>
  genreColors[genre ?? ''] ?? [colors.pink, colors.cyan];

/** Full colour theme per type of rave: accent colours + tinted background. */
export type Accent = { a: string; b: string; bg: string; label: string };

const tint: Record<string, string> = {
  Techno: '#060A10',
  Hardtechno: '#0B0610',
  Hardstyle: '#100707',
  Hardcore: '#0E0404',
  Uptempo: '#10050C',
  Hardbounce: '#080B04',
  House: '#0F0905',
  'Tech House': '#050C0C',
  'Drum & Bass': '#060C06',
  Trance: '#08060F',
  Psytrance: '#070C05',
  'Bass / Dubstep': '#0A050F',
};

export const defaultAccent: Accent = { a: colors.pink, b: colors.violet, bg: colors.bg, label: 'RAVEDAR' };

export function accentFor(genre?: string | null): Accent {
  if (!genre || !genreColors[genre] || genre === 'Other') return defaultAccent;
  const [a, b] = genreColors[genre];
  return { a, b, bg: tint[genre] ?? colors.bg, label: genre };
}

/** Readable text colour on an accent (dark on light neon, light on dark). */
export function onAccent(hex: string): string {
  const n = parseInt(hex.slice(1, 7), 16);
  const l = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return l > 0.55 ? colors.bg : '#FFFFFF';
}
