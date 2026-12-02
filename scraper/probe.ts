/**
 * Checks candidate agenda pages before adding them to sources.json:
 * HTTP status, JSON-LD events on the page, and which links look like event pages.
 * Run: npx tsx scraper/probe.ts <url> [url...]   (or via Actions → Probe rave sites)
 */
import { extractJsonLdEvents } from '../src/lib/sources/websites';

const UA = 'RAVEDAR-scraper/1.0 (+https://github.com/planetsem/ravedar)';

async function main() {
for (const url of process.argv.slice(2)) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html' }, signal: AbortSignal.timeout(20_000) });
    const html = await res.text();
    const ld = extractJsonLdEvents(html);
    const host = new URL(res.url).host;
    const paths = new Map<string, number>();
    for (const m of html.matchAll(/href=["']([^"'#]+)["']/gi)) {
      try {
        const u = new URL(m[1], res.url);
        if (u.host !== host) continue;
        const seg = u.pathname.split('/').filter(Boolean);
        if (seg.length < 2) continue;
        const k = `/${seg[0]}/…`;
        paths.set(k, (paths.get(k) ?? 0) + 1);
      } catch {}
    }
    const top = [...paths].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `${k}×${n}`).join(' ');
    const ldTypes = [...html.matchAll(/"@type"\s*:\s*"([A-Za-z]+)"/g)].map((m) => m[1]);
    const nextData = /__NEXT_DATA__|__NUXT__|window\.__INITIAL_STATE__/.test(html);
    console.log(`PROBE ${url} → ${res.status} ${res.url !== url ? `(→ ${res.url}) ` : ''}${html.length}b | ld-events=${ld.length} | types=${[...new Set(ldTypes)].slice(0, 8).join(',')} | js-data=${nextData} | links ${top}`);
    if (ld[0]) console.log(`PROBE   first: ${ld[0].name} @ ${ld[0].startDate}`);
  } catch (e) {
    console.log(`PROBE ${url} → FAIL ${e instanceof Error ? e.message : e}`);
  }
}
}

main();
