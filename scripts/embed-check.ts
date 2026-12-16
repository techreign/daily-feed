// Re-checks every catalog game: can it still be shown inside our feed?
// Usage: npm run embed-check [-- --write]   (--write updates src/shared/embed-status.json)
import { writeFileSync } from 'node:fs';
import { CATALOG } from '../src/shared/catalog.ts';
import { frameVerdict, type Verdict } from './embed-verdict.ts';

async function check(url: string): Promise<{ verdict: Verdict; note: string }> {
  try {
    const res = await fetch(url, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 DailyFeedEmbedCheck' }, signal: AbortSignal.timeout(15000) });
    const headers: Record<string, string> = {};
    res.headers.forEach((v, k) => (headers[k] = v));
    if (!res.ok) return { verdict: 'blocked', note: `HTTP ${res.status}` };
    const verdict = frameVerdict(headers);
    return { verdict, note: verdict === 'ok' ? '' : 'framing header' };
  } catch (e) {
    return { verdict: 'blocked', note: `fetch failed: ${(e as Error).message}` };
  }
}

const results: Record<string, Verdict> = {};
for (const g of CATALOG) {
  const { verdict, note } = await check(g.url);
  results[g.id] = verdict;
  console.log(`${verdict === 'ok' ? 'ok     ' : 'BLOCKED'}  ${g.id.padEnd(24)} ${note}`);
}
if (process.argv.includes('--write')) {
  writeFileSync(new URL('../src/shared/embed-status.json', import.meta.url), JSON.stringify(results, null, 2) + '\n');
  console.log('wrote src/shared/embed-status.json');
}
