import { createClient } from 'npm:@supabase/supabase-js@2';

export const admin = () =>
  createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });

export const USER_AGENT = 'RAVEDAR-bot/1.0 (+https://student4tech.nl)';

/** Only callable with the service-role key (cron or you). */
export function requireServiceRole(req: Request): Response | null {
  const auth = req.headers.get('Authorization') ?? '';
  return auth === `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`
    ? null
    : new Response('unauthorized', { status: 401 });
}

/** Keywords → genre. Order matters: specific before general. */
const RULES: [RegExp, string][] = [
  [/hard\s?bounce/i, 'Hardbounce'],
  [/uptempo|terror(core)?|speedcore/i, 'Uptempo'],
  [/hardcore|gabber|frenchcore/i, 'Hardcore'],
  [/hardstyle|raw\s?style|euphoric/i, 'Hardstyle'],
  [/hard\s?techno|industrial techno|schranz/i, 'Hardtechno'],
  [/tech[\s-]?house/i, 'Tech House'],
  [/psy|goa|forest/i, 'Psytrance'],
  [/trance/i, 'Trance'],
  [/drum\s?(&|and|n)\s?bass|dnb|d&b|jungle|neuro/i, 'Drum & Bass'],
  [/dubstep|riddim|\bbass music\b|140/i, 'Bass / Dubstep'],
  [/\btechno\b/i, 'Techno'],
  [/\bhouse\b|disco|afro house/i, 'House'],
];

export function detectGenres(...texts: (string | undefined | null)[]): string[] {
  const hay = texts.filter(Boolean).join(' ');
  const found = new Set<string>();
  for (const [re, g] of RULES) if (re.test(hay)) found.add(g);
  return found.size ? [...found].slice(0, 3) : ['Other'];
}

/** Words that suggest a rave/club night; used to filter out regular concerts. */
export const RAVE_HINT = /rave|techno|hardstyle|hardcore|house|trance|bass|dnb|drum|club|night|nacht|festival|bounce|uptempo|gabber|warehouse|loods|all\s?night/i;

export const nlDate = (s?: string | null) => (s ? new Date(s).toISOString() : null);

export async function upsertEvents(rows: Record<string, unknown>[]) {
  if (!rows.length) return 0;
  const { error } = await admin().from('events').upsert(rows, { onConflict: 'source,external_id' });
  if (error) throw error;
  return rows.length;
}
