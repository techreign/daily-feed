import request from 'supertest';
import { createApp } from '../server/app';
import { openDb } from '../server/db';

const G1 = 'guest-aaaaaaaaaaaaaaaa';
const S = '/api/submissions';

function setup() {
  let clock = 1_000_000;
  const app = createApp({ db: openDb(':memory:'), now: () => clock, adminToken: 'secret' });
  return { app, tick: (ms: number) => (clock += ms) };
}
const submit = (app: any, body: object, ip = '1.1.1.1') => request(app).post(S).set('fly-client-ip', ip).send({ guestId: G1, ...body });

describe('daily submissions', () => {
  it('takes a suggestion and lists it for the admin, newest first', async () => {
    const { app, tick } = setup();
    const r = await submit(app, { name: 'Tunetrail', url: 'https://tunetrail.example/', note: 'music one, guess the song' });
    expect(r.status).toBe(201);
    expect(r.body).toEqual({ ok: true, duplicate: false });
    tick(1000);
    await submit(app, { name: 'Hoopguess', url: 'https://hoopguess.example/' });
    const list = await request(app).get(S).set('x-admin-token', 'secret');
    expect(list.status).toBe(200);
    expect(list.body.submissions.map((s: any) => s.name)).toEqual(['Hoopguess', 'Tunetrail']);
    expect(list.body.submissions[1]).toMatchObject({ url: 'https://tunetrail.example/', note: 'music one, guess the song', status: 'new', count: 1 });
  });

  it('only the admin can read or update submissions', async () => {
    const { app } = setup();
    expect((await request(app).get(S)).status).toBe(401);
    expect((await request(app).get(S).set('x-admin-token', 'nope')).status).toBe(401);
    expect((await request(app).post(S + '/1/status').send({ status: 'added' })).status).toBe(401);
  });

  it('rejects bad names and urls', async () => {
    const { app } = setup();
    expect((await submit(app, { name: '', url: 'https://x.com/' })).status).toBe(400);
    expect((await submit(app, { name: 'x'.repeat(61), url: 'https://x.com/' })).status).toBe(400);
    expect((await submit(app, { name: 'Thing', url: 'not a url' })).status).toBe(400);
    expect((await submit(app, { name: 'Thing', url: 'javascript:alert(1)' })).status).toBe(400);
    expect((await submit(app, { name: 'Thing', url: 'https://x.com/', note: 'n'.repeat(501) })).status).toBe(400);
    expect((await request(app).post(S).send({ guestId: 'bad', name: 'Thing', url: 'https://x.com/' })).status).toBe(400);
  });

  it('says when the daily is already in the library', async () => {
    const { app } = setup();
    const r = await submit(app, { name: 'framed', url: 'https://www.framed.wtf/' });
    expect(r.status).toBe(409);
    expect(r.body.error).toMatch(/already in the library/i);
  });

  it('counts repeat suggestions of the same site instead of adding rows', async () => {
    const { app } = setup();
    await submit(app, { name: 'Tunetrail', url: 'https://tunetrail.example/' }, '1.1.1.1');
    const again = await submit(app, { name: 'tunetrail', url: 'http://www.tunetrail.example' }, '2.2.2.2');
    expect(again.status).toBe(201);
    expect(again.body.duplicate).toBe(true);
    const { submissions } = (await request(app).get(S).set('x-admin-token', 'secret')).body;
    expect(submissions).toHaveLength(1);
    expect(submissions[0].count).toBe(2);
  });

  it('limits each network to 5 suggestions an hour', async () => {
    const { app, tick } = setup();
    for (let i = 0; i < 5; i++) expect((await submit(app, { name: 'G' + i, url: `https://g${i}.com/` })).status).toBe(201);
    expect((await submit(app, { name: 'G6', url: 'https://g6.com/' })).status).toBe(429);
    tick(60 * 60 * 1000 + 1);
    expect((await submit(app, { name: 'G7', url: 'https://g7.com/' })).status).toBe(201);
  });

  it('the admin marks a submission added or rejected', async () => {
    const { app } = setup();
    await submit(app, { name: 'Tunetrail', url: 'https://tunetrail.example/' });
    const r = await request(app).post(S + '/1/status').set('x-admin-token', 'secret').send({ status: 'added' });
    expect(r.status).toBe(200);
    expect((await request(app).post(S + '/1/status').set('x-admin-token', 'secret').send({ status: 'maybe' })).status).toBe(400);
    const { submissions } = (await request(app).get(S).set('x-admin-token', 'secret')).body;
    expect(submissions[0].status).toBe('added');
  });
});
