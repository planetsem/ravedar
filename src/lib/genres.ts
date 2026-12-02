import type { Genre } from './types';

/** Keywords → genre. Order matters: specific before general. */
const RULES: [RegExp, Genre][] = [
  [/hard\s?bounce/i, 'Hardbounce'],
  [/uptempo|terror(core)?|speedcore/i, 'Uptempo'],
  [/hardcore(?!\s*punk)|gabber|frenchcore/i, 'Hardcore'],
  [/hardstyle|raw\s?style|euphoric/i, 'Hardstyle'],
  [/hard\s?techno|industrial techno|schranz/i, 'Hardtechno'],
  [/tech[\s-]?house/i, 'Tech House'],
  [/psy[\s-]?trance|psytrance|\bgoa\b|forest psy|\bpsy\b/i, 'Psytrance'],
  [/trance/i, 'Trance'],
  [/drum\s?(&|and|n)\s?bass|dnb|d&b|jungle|neuro/i, 'Drum & Bass'],
  [/dubstep|riddim|\bbass music\b/i, 'Bass / Dubstep'],
  [/\btechno\b/i, 'Techno'],
  [/\bhouse\b|disco/i, 'House'],
];

export function detectGenres(...texts: (string | undefined | null)[]): Genre[] {
  const hay = texts.filter(Boolean).join(' ');
  const found = new Set<Genre>();
  for (const [re, g] of RULES) if (re.test(hay)) found.add(g);
  return found.size ? [...found].slice(0, 3) : ['Other'];
}

/** Words that suggest a rave/club night; used to drop regular concerts. */
export const RAVE_HINT =
  /rave|techno|hardstyle|hardcore|house|trance|bass|dnb|drum|club|night|nacht|festival|bounce|uptempo|gabber|warehouse|loods|all\s?night|dance|electronic|edm|dj/i;
