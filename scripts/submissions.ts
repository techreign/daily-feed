// Review daily suggestions: npm run submissions [-- --added <id> | --rejected <id> | --local]
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const base = args.includes('--local') ? 'http://localhost:5202' : 'https://daily-feed.fly.dev';
const token = (process.env.ADMIN_TOKEN ?? (() => { try { return readFileSync('.admin-token', 'utf8'); } catch { return ''; } })()).trim();
if (!token) throw new Error('No admin token: set ADMIN_TOKEN or create .admin-token');
const headers = { 'x-admin-token': token, 'content-type': 'application/json' };

for (const status of ['added', 'rejected', 'new']) {
  const i = args.indexOf('--' + status);
  if (i >= 0) {
    const r = await fetch(`${base}/api/submissions/${args[i + 1]}/status`, { method: 'POST', headers, body: JSON.stringify({ status }) });
    console.log(r.ok ? `#${args[i + 1]} marked ${status}` : await r.text());
    process.exit(r.ok ? 0 : 1);
  }
}
const r = await fetch(`${base}/api/submissions`, { headers });
if (!r.ok) throw new Error(await r.text());
const { submissions } = (await r.json()) as { submissions: { id: number; name: string; url: string; note: string; count: number; status: string }[] };
const open = submissions.filter((s) => s.status === 'new').sort((a, b) => b.count - a.count);
console.log(`${open.length} waiting (${submissions.length} total)\n`);
for (const s of open) console.log(`#${s.id}  ${s.name}  ${s.url}  ×${s.count}${s.note ? `\n      "${s.note}"` : ''}`);
