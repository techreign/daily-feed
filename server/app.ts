import { createHash, randomBytes } from 'node:crypto';
import express, { type Request, type Response } from 'express';
import { gameById } from '../src/shared/catalog.ts';
import type { Db } from './db.ts';
import { HIDE_AT_REPORTS, IP_POST_LIMIT, POST_LIMIT, POST_WINDOW_MS, maskProfanity } from './moderation.ts';

type Options = { db: Db; now?: () => number; adminToken?: string; ipSalt?: string };

const GUEST = /^[a-z0-9-]{16,64}$/i;
const KEY = /^(p\d{1,7}|\d{4}-\d{2}-\d{2})$/;

type Result = { won: boolean; tries: number | null; maxTries: number | null; grid: string | null };

function cleanResult(r: unknown): Result | null | 'bad' {
  if (r == null) return null;
  if (typeof r !== 'object') return 'bad';
  const o = r as Record<string, unknown>;
  const int = (v: unknown) => v === null || v === undefined || (Number.isInteger(v) && (v as number) >= 0 && (v as number) < 10000);
  if (typeof o.won !== 'boolean' || !int(o.tries) || !int(o.maxTries)) return 'bad';
  if (o.grid != null && (typeof o.grid !== 'string' || o.grid.length > 400)) return 'bad';
  return { won: o.won, tries: (o.tries as number) ?? null, maxTries: (o.maxTries as number) ?? null, grid: (o.grid as string) ?? null };
}

export function createApp({ db, now = Date.now, adminToken, ipSalt = randomBytes(16).toString('hex') }: Options) {
  const app = express();
  // Network addresses are only kept as salted hashes, for rate limits and report counting.
  const ipHash = (req: Request) => createHash('sha256').update(ipSalt + (req.get('fly-client-ip') ?? req.ip ?? '')).digest('hex').slice(0, 24);
  app.use(express.json({ limit: '16kb' }));
  app.use((req, res, next) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Headers', 'content-type');
    res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    if (req.method === 'OPTIONS') return void res.sendStatus(204);
    next();
  });

  const bad = (res: Response, error: string, status = 400) => void res.status(status).json({ error });

  app.get('/api/health', (_req, res) => void res.json({ ok: true }));

  app.get('/api/threads/:gameId/:key', (req, res) => {
    const viewer = String(req.query.viewer ?? '');
    const rows = db
      .prepare(
        `SELECT p.id, p.parent_id, p.name, p.body, p.result, p.created_at, p.guest_id,
                (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes,
                (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id AND l.guest_id = ?) AS liked
         FROM posts p WHERE p.game_id = ? AND p.thread_key = ? AND p.hidden = 0
         ORDER BY p.created_at DESC, p.id DESC LIMIT 500`,
      )
      .all(viewer, req.params.gameId, req.params.key) as any[];
    res.json({
      posts: rows.map((r) => ({
        id: r.id,
        parentId: r.parent_id,
        name: r.name,
        body: r.body,
        result: r.result ? JSON.parse(r.result) : null,
        likes: Number(r.likes),
        liked: Number(r.liked) > 0,
        mine: viewer !== '' && r.guest_id === viewer,
        createdAt: r.created_at,
      })),
    });
  });

  app.post('/api/threads/:gameId/:key/posts', (req: Request, res: Response) => {
    const { gameId, key } = req.params as { gameId: string; key: string };
    if (!gameById(gameId)) return bad(res, 'Unknown game.', 404);
    if (!KEY.test(key)) return bad(res, 'Bad thread.');
    const b = req.body ?? {};
    if (typeof b.guestId !== 'string' || !GUEST.test(b.guestId)) return bad(res, 'Bad guest id.');
    const name = typeof b.name === 'string' ? b.name.trim() : '';
    if (name.length < 1 || name.length > 24) return bad(res, 'Pick a name (1–24 characters).');
    const body = typeof b.body === 'string' ? b.body.trim() : '';
    if (body.length > 1000) return bad(res, 'Keep it under 1000 characters.');
    const result = cleanResult(b.result);
    if (result === 'bad') return bad(res, 'Bad result.');
    if (!body && !result) return bad(res, 'Write something or share your result.');
    let parentId: number | null = null;
    if (b.parentId != null) {
      const parent = db.prepare('SELECT game_id, thread_key FROM posts WHERE id = ?').get(Number(b.parentId)) as any;
      if (!parent || parent.game_id !== gameId || parent.thread_key !== key) return bad(res, 'Reply target not found.');
      parentId = Number(b.parentId);
    }
    const t = now();
    const recent = db.prepare('SELECT COUNT(*) AS n FROM posts WHERE guest_id = ? AND created_at > ?').get(b.guestId, t - POST_WINDOW_MS) as any;
    const ip = ipHash(req);
    const fromIp = db.prepare('SELECT COUNT(*) AS n FROM posts WHERE ip_hash = ? AND created_at > ?').get(ip, t - POST_WINDOW_MS) as any;
    if (Number(recent.n) >= POST_LIMIT || Number(fromIp.n) >= IP_POST_LIMIT) return bad(res, 'Slow down a little — try again in a few minutes.', 429);
    const info = db
      .prepare('INSERT INTO posts (game_id, thread_key, parent_id, guest_id, ip_hash, name, body, result, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(gameId, key, parentId, b.guestId, ip, maskProfanity(name), maskProfanity(body), result ? JSON.stringify(result) : null, t);
    res.status(201).json({ id: Number(info.lastInsertRowid) });
  });

  const guestFrom = (req: Request) => (typeof req.body?.guestId === 'string' && GUEST.test(req.body.guestId) ? req.body.guestId : null);

  app.post('/api/posts/:id/like', (req, res) => {
    const guest = guestFrom(req);
    if (!guest) return bad(res, 'Bad guest id.');
    const id = Number(req.params.id);
    const had = db.prepare('DELETE FROM likes WHERE post_id = ? AND guest_id = ?').run(id, guest).changes;
    if (!had) db.prepare('INSERT OR IGNORE INTO likes (post_id, guest_id) SELECT id, ? FROM posts WHERE id = ?').run(guest, id);
    res.json({ liked: !had });
  });

  app.post('/api/posts/:id/report', (req, res) => {
    const guest = guestFrom(req);
    if (!guest) return bad(res, 'Bad guest id.');
    const id = Number(req.params.id);
    db.prepare('INSERT OR IGNORE INTO reports (post_id, guest_id, ip_hash) SELECT id, ?, ? FROM posts WHERE id = ?').run(guest, ipHash(req), id);
    const n = Number((db.prepare('SELECT COUNT(DISTINCT ip_hash) AS n FROM reports WHERE post_id = ?').get(id) as any).n);
    if (n >= HIDE_AT_REPORTS) db.prepare('UPDATE posts SET hidden = 1 WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  app.delete('/api/posts/:id', (req, res) => {
    if (!adminToken || req.get('x-admin-token') !== adminToken) return bad(res, 'Not allowed.', 401);
    db.prepare('UPDATE posts SET hidden = 1 WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  app.get('/api/counts', (req, res) => {
    const keys = String(req.query.keys ?? '').split(',').filter(Boolean).slice(0, 100);
    const stmt = db.prepare('SELECT COUNT(*) AS n FROM posts WHERE game_id = ? AND thread_key = ? AND hidden = 0');
    const out: Record<string, number> = {};
    for (const k of keys) {
      const [g, t] = k.split(':');
      out[k] = Number((stmt.get(g ?? '', t ?? '') as any).n);
    }
    res.json(out);
  });

  return app;
}
