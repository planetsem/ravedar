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
    const bareHost = host.replace(/^www\./, '');
    const paths = new Map<string, number>();
    for (const m of html.matchAll(/href=["']([^"'#]+)["']/gi)) {
      try {
        const u = new URL(m[1], res.url);
        if (u.host.replace(/^www\./, '') !== bareHost) continue;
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
    if (ld[0] && process.env.DUMP) console.log(`PROBE   json: ${JSON.stringify(ld[0]).slice(0, 1500)}`);
    // Try two links under the most common path to see if event pages carry JSON-LD
    const bare = (h: string) => h.replace(/^www\./, '');
    for (const [prefix] of [...paths].sort((a, b) => b[1] - a[1]).filter(([k]) => !/assets|_nuxt|dist|wp-|build|css|img|favicon|storage|core/.test(k)).slice(0, 2)) {
      const links = [...new Set([...html.matchAll(/href=["']([^"'#]+)["']/gi)].map((m) => { try { return new URL(m[1], res.url); } catch { return null; } })
        .filter((u): u is URL => !!u && bare(u.host) === bare(host) && u.pathname.startsWith(prefix.slice(0, -1)) && u.pathname.split('/').filter(Boolean).length >= 2)
        .map((u) => u.origin + u.pathname))].slice(1, 3);
      for (const l of links) {
        try {
          const h = await (await fetch(l, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20_000) })).text();
          const ev = extractJsonLdEvents(h);
          console.log(`PROBE   ↳ ${l} ld-events=${ev.length}${ev[0] ? ` (${ev[0].name} @ ${ev[0].startDate})` : ''}`);
        } catch (e) { console.log(`PROBE   ↳ ${l} FAIL`); }
      }
    }
  } catch (e) {
    console.log(`PROBE ${url} → FAIL ${e instanceof Error ? e.message : e}`);
  }
}
}

main();
