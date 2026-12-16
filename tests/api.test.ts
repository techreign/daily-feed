import request from 'supertest';
import { createApp } from '../server/app';
import { openDb } from '../server/db';

const G1 = 'guest-aaaaaaaaaaaaaaaa';
const G2 = 'guest-bbbbbbbbbbbbbbbb';
const G3 = 'guest-cccccccccccccccc';
const T = '/api/threads/framed/p1741';

function setup() {
  let clock = 1_000_000;
  const app = createApp({ db: openDb(':memory:'), now: () => clock, adminToken: 'secret' });
  return { app, tick: (ms: number) => (clock += ms) };
}
const post = (app: any, body: object, path = T) => request(app).post(path + '/posts').send(body);

describe('API', () => {
  it('health', async () => {
    const { app } = setup();
    expect((await request(app).get('/api/health')).body).toEqual({ ok: true });
  });

  it('posts and lists a thread, newest first, with result cards', async () => {
    const { app, tick } = setup();
    const result = { won: true, tries: 3, maxTries: 6, grid: '🎥 🟥 🟥 🟩' };
    expect((await post(app, { guestId: G1, name: 'pat', body: 'easy one', result })).status).toBe(201);
    tick(1000);
    await post(app, { guestId: G2, name: 'sam', body: 'took me 5' });
    const res = await request(app).get(T).query({ viewer: G1 });
    expect(res.status).toBe(200);
    expect(res.body.posts.map((p: any) => p.name)).toEqual(['sam', 'pat']);
    expect(res.body.posts[1]).toMatchObject({ body: 'easy one', result, likes: 0, mine: true, parentId: null });
    expect(res.body.posts[0].mine).toBe(false);
  });

  it('replies point at their parent', async () => {
    const { app } = setup();
    const parent = (await post(app, { guestId: G1, name: 'pat', body: 'hi' })).body.id;
    await post(app, { guestId: G2, name: 'sam', body: 'yo', parentId: parent });
    const { posts } = (await request(app).get(T)).body;
    expect(posts.find((p: any) => p.body === 'yo').parentId).toBe(parent);
  });

  it('rejects a reply to a post in another thread', async () => {
    const { app } = setup();
    const parent = (await post(app, { guestId: G1, name: 'pat', body: 'hi' })).body.id;
    expect((await post(app, { guestId: G1, name: 'pat', body: 'x', parentId: parent }, '/api/threads/framed/p1')).status).toBe(400);
  });

  it('validates input', async () => {
    const { app } = setup();
    expect((await post(app, { guestId: 'short', name: 'pat', body: 'hi' })).status).toBe(400);
    expect((await post(app, { guestId: G1, name: '', body: 'hi' })).status).toBe(400);
    expect((await post(app, { guestId: G1, name: 'pat', body: '' })).status).toBe(400);
    expect((await post(app, { guestId: G1, name: 'pat', body: 'x'.repeat(1001) })).status).toBe(400);
    expect((await post(app, { guestId: G1, name: 'pat', body: 'hi' }, '/api/threads/notagame/p1')).status).toBe(404);
    expect((await post(app, { guestId: G1, name: 'pat', body: 'hi' }, '/api/threads/framed/bad-key')).status).toBe(400);
  });

  it('a result with no text is fine', async () => {
    const { app } = setup();
    expect((await post(app, { guestId: G1, name: 'pat', body: '', result: { won: false, tries: 6, maxTries: 6, grid: null } })).status).toBe(201);
  });

  it('rate limits a guest to 5 posts per 10 minutes', async () => {
    const { app, tick } = setup();
    for (let i = 0; i < 5; i++) expect((await post(app, { guestId: G1, name: 'pat', body: `m${i}` })).status).toBe(201);
    const sixth = await post(app, { guestId: G1, name: 'pat', body: 'm5' });
    expect(sixth.status).toBe(429);
    expect(sixth.body.error).toMatch(/slow down/i);
    tick(10 * 60 * 1000 + 1);
    expect((await post(app, { guestId: G1, name: 'pat', body: 'm6' })).status).toBe(201);
  });

  it('masks profanity', async () => {
    const { app } = setup();
    await post(app, { guestId: G1, name: 'pat', body: 'what the fuck' });
    expect((await request(app).get(T)).body.posts[0].body).toBe('what the f***');
  });

  it('likes toggle once per guest', async () => {
    const { app } = setup();
    const id = (await post(app, { guestId: G1, name: 'pat', body: 'hi' })).body.id;
    await request(app).post(`/api/posts/${id}/like`).send({ guestId: G2 });
    await request(app).post(`/api/posts/${id}/like`).send({ guestId: G3 });
    expect((await request(app).get(T).query({ viewer: G2 })).body.posts[0]).toMatchObject({ likes: 2, liked: true });
    await request(app).post(`/api/posts/${id}/like`).send({ guestId: G2 });
    expect((await request(app).get(T)).body.posts[0].likes).toBe(1);
  });

  it('hides a post after 3 different reporters', async () => {
    const { app } = setup();
    const id = (await post(app, { guestId: G1, name: 'pat', body: 'spam' })).body.id;
    const report = (g: string, ip: string) => request(app).post(`/api/posts/${id}/report`).set('fly-client-ip', ip).send({ guestId: g });
    await report(G2, '10.0.0.2');
    await report(G2, '10.0.0.2');
    await report(G3, '10.0.0.3');
    expect((await request(app).get(T)).body.posts).toHaveLength(1);
    await report('guest-dddddddddddddddd', '10.0.0.4');
    expect((await request(app).get(T)).body.posts).toHaveLength(0);
  });

  it('admin can delete with the token, others cannot', async () => {
    const { app } = setup();
    const id = (await post(app, { guestId: G1, name: 'pat', body: 'bad' })).body.id;
    expect((await request(app).delete(`/api/posts/${id}`)).status).toBe(401);
    expect((await request(app).delete(`/api/posts/${id}`).set('x-admin-token', 'secret')).status).toBe(200);
    expect((await request(app).get(T)).body.posts).toHaveLength(0);
  });

  it('counts visible posts for many threads at once', async () => {
    const { app } = setup();
    await post(app, { guestId: G1, name: 'pat', body: 'a' });
    await post(app, { guestId: G2, name: 'sam', body: 'b' });
    const res = await request(app).get('/api/counts').query({ keys: 'framed:p1741,globle:2026-12-16' });
    expect(res.body).toEqual({ 'framed:p1741': 2, 'globle:2026-12-16': 0 });
  });

  it('allows cross-origin requests from the web app', async () => {
    const { app } = setup();
    const res = await request(app).get('/api/health').set('Origin', 'https://techreign.github.io');
    expect(res.headers['access-control-allow-origin']).toBe('*');
  });

  it('rate limits by network address too, so new guest ids do not help', async () => {
    const { app } = setup();
    for (let i = 0; i < 20; i++) {
      const g = 'guest-' + String(i).padStart(16, 'x');
      expect((await post(app, { guestId: g, name: 'pat', body: `m${i}` }).set('fly-client-ip', '1.2.3.4')).status).toBe(201);
    }
    const r = await post(app, { guestId: 'guest-yyyyyyyyyyyyyyyy', name: 'pat', body: 'again' }).set('fly-client-ip', '1.2.3.4');
    expect(r.status).toBe(429);
    expect((await post(app, { guestId: 'guest-yyyyyyyyyyyyyyyy', name: 'pat', body: 'other ip' }).set('fly-client-ip', '5.6.7.8')).status).toBe(201);
  });

  it('reports from one network address count once', async () => {
    const { app } = setup();
    const id = (await post(app, { guestId: G1, name: 'pat', body: 'fine post' })).body.id;
    for (const g of [G2, G3, 'guest-dddddddddddddddd']) {
      await request(app).post(`/api/posts/${id}/report`).set('fly-client-ip', '9.9.9.9').send({ guestId: g });
    }
    expect((await request(app).get(T)).body.posts).toHaveLength(1);
  });
});
