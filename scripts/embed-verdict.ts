export type Verdict = 'ok' | 'blocked';

/** Decide from response headers (lower-case keys) whether a page can be shown in our iframe. */
export function frameVerdict(headers: Record<string, string>): Verdict {
  const xfo = (headers['x-frame-options'] ?? '').trim().toLowerCase();
  if (xfo === 'deny' || xfo === 'sameorigin') return 'blocked';
  const csp = headers['content-security-policy'] ?? '';
  const fa = csp.split(';').map((s) => s.trim()).find((s) => s.toLowerCase().startsWith('frame-ancestors'));
  if (fa) {
    const sources = fa.split(/\s+/).slice(1);
    if (!sources.includes('*')) return 'blocked';
  }
  return 'ok';
}
